import io
import datetime
from typing import Dict, Any

import exifread
from pypdf import PdfReader

from app.models.analysis import AnalysisResult
from app.models.evidence import EvidenceFile
from app.db.session import SessionLocal
from app.services.supabase_storage import storage_service


class AnalysisService:
    SUPPORTED_MIME_TYPES = [
        "image/jpeg", "image/jpg", "image/png", "image/webp", "image/bmp", "image/tiff",
        "image/avif", "image/heic", "image/heif", "image/gif",
        "application/pdf", 
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document", # DOCX
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", # XLSX
        "application/vnd.openxmlformats-officedocument.presentationml.presentation", # PPTX
        "text/plain", "text/csv", "application/json", "application/xml",
        "application/zip"
    ]

    def extract_image_metadata(self, file_bytes: bytes) -> Dict[str, Any]:
        from PIL import Image
        metadata = {}
        
        # 1. Use Pillow to extract embedded info and text chunks (PNG, IPTC, XMP)
        try:
            with Image.open(io.BytesIO(file_bytes)) as img:
                metadata["width"] = str(img.width)
                metadata["height"] = str(img.height)
                metadata["dimensions"] = f"{img.width}x{img.height}"
                metadata["color_space"] = img.mode
                
                # Extract all textual info (crucial for PNG text chunks and basic XMP)
                if img.info:
                    for k, v in img.info.items():
                        if isinstance(k, str) and isinstance(v, (str, bytes)):
                            val_str = v.decode('utf-8', errors='ignore') if isinstance(v, bytes) else str(v)
                            # Truncate very long XML/XMP strings if necessary, but keep them for search
                            metadata[f"PIL_{k}"] = val_str
                            if "software" in k.lower():
                                metadata["software"] = val_str
        except Exception:
            pass

        # 2. Use ExifRead for standard EXIF/TIFF tags
        try:
            tags = exifread.process_file(io.BytesIO(file_bytes), details=False)
        except Exception:
            tags = {}

        def get_val(tag_name: str) -> Any:
            if tag_name in tags:
                val = tags[tag_name].values
                if isinstance(val, list) and len(val) == 1:
                    return str(val[0])
                if isinstance(val, str):
                    return val
                return str(val)
            return None

        # Standard Mappings
        if not metadata.get("camera_make"): metadata["camera_make"] = get_val("Image Make")
        if not metadata.get("camera_model"): metadata["camera_model"] = get_val("Image Model")
        
        software_exif = get_val("Image Software")
        if software_exif:
            metadata["software"] = software_exif
            
        metadata["lens"] = get_val("EXIF LensModel") or get_val("EXIF LensMake")
        metadata["creation_timestamp"] = get_val("EXIF DateTimeOriginal")
        metadata["modification_timestamp"] = get_val("Image DateTime")
        
        # Exposure & Camera Params
        metadata["iso"] = get_val("EXIF ISOSpeedRatings")
        metadata["exposure_time"] = get_val("EXIF ExposureTime")
        metadata["f_number"] = get_val("EXIF FNumber")
        metadata["flash"] = get_val("EXIF Flash")
        metadata["white_balance"] = get_val("EXIF WhiteBalance")
        metadata["focal_length"] = get_val("EXIF FocalLength")
        metadata["orientation"] = get_val("Image Orientation")
        
        # GPS
        gps_lat = get_val("GPS GPSLatitude")
        gps_lat_ref = get_val("GPS GPSLatitudeRef")
        gps_lon = get_val("GPS GPSLongitude")
        gps_lon_ref = get_val("GPS GPSLongitudeRef")
        if gps_lat and gps_lon:
            metadata["gps_coordinates"] = {
                "latitude": gps_lat,
                "latitude_ref": gps_lat_ref,
                "longitude": gps_lon,
                "longitude_ref": gps_lon_ref
            }
        
        # Dimensions Fallback from EXIF
        exif_width = get_val("EXIF ExifImageWidth")
        exif_height = get_val("EXIF ExifImageLength")
        if exif_width and exif_height and "dimensions" not in metadata:
            metadata["dimensions"] = f"{exif_width}x{exif_height}"
            metadata["width"] = exif_width
            metadata["height"] = exif_height

        return metadata

    def extract_pdf_metadata(self, file_bytes: bytes) -> Dict[str, Any]:
        metadata = {}
        try:
            reader = PdfReader(io.BytesIO(file_bytes))
            info = reader.metadata
            if info:
                metadata["camera_make"] = None
                metadata["camera_model"] = None
                metadata["software"] = info.get("/Creator", info.get("/Producer"))
                metadata["creation_timestamp"] = info.get("/CreationDate")
                metadata["modification_timestamp"] = info.get("/ModDate")
        except Exception:
            pass
        return metadata

    def extract_generic_metadata(self, file_bytes: bytes, mime_type: str) -> Dict[str, Any]:
        return {
            "software": f"Generic Extractor ({mime_type})",
        }

    async def process_analysis(self, analysis_result_id: str):
        # Using a new database session for the background task
        db = SessionLocal()
        try:
            analysis = db.query(AnalysisResult).filter(AnalysisResult.id == analysis_result_id).first()
            if not analysis:
                return

            analysis.status = "PROCESSING"
            db.commit()

            evidence = db.query(EvidenceFile).filter(EvidenceFile.id == analysis.evidence_id).first()
            if not evidence:
                analysis.status = "FAILED"
                analysis.error_message = "Evidence file not found in database."
                db.commit()
                return

            # Check supported types based on analysis_type
            if analysis.analysis_type == "ELA":
                from app.services.ela import ela_service
                if evidence.mime_type not in ela_service.SUPPORTED_MIME_TYPES:
                    analysis.status = "FAILED"
                    analysis.error_message = f"Unsupported file format for ELA: {evidence.mime_type}"
                    db.commit()
                    return
            elif analysis.analysis_type == "COPY_MOVE":
                from app.services.copy_move import copy_move_service
                if evidence.mime_type not in copy_move_service.SUPPORTED_MIME_TYPES:
                    analysis.status = "FAILED"
                    analysis.error_message = f"Unsupported file format for Copy-Move: {evidence.mime_type}"
                    db.commit()
                    return
            elif analysis.analysis_type == "FUSION":
                # Fusion correlates existing analyses, operates on any supported evidence
                pass
            else:
                if evidence.mime_type not in self.SUPPORTED_MIME_TYPES:
                    analysis.status = "FAILED"
                    analysis.error_message = f"Unsupported file format: {evidence.mime_type}"
                    db.commit()
                    return

            # Download file (if not purely fusion)
            file_bytes = b""
            if analysis.analysis_type != "FUSION":
                try:
                    file_bytes = await storage_service.download_file(evidence.storage_path)
                except Exception as e:
                    analysis.status = "FAILED"
                    analysis.error_message = f"Failed to retrieve file from storage: {str(e)}"
                    db.commit()
                    return

            if analysis.analysis_type == "ELA":
                from app.services.ela import ela_service
                ela_bytes, metadata = ela_service.generate_ela(file_bytes)
                
                # Upload ELA image
                case_id = evidence.case_id
                storage_path = f"{case_id}/analysis/{evidence.id}_{analysis.id}_ela.jpg"
                try:
                    uploaded_path = await storage_service.upload_file(storage_path, ela_bytes, "image/jpeg")
                    analysis.output_file_path = uploaded_path
                except Exception as e:
                    analysis.status = "FAILED"
                    analysis.error_message = f"Failed to upload ELA image: {str(e)}"
                    db.commit()
                    return
            elif analysis.analysis_type == "COPY_MOVE":
                from app.services.copy_move import copy_move_service
                cm_bytes, metadata = copy_move_service.detect(file_bytes)
                
                # Upload annotated copy-move visualization image
                case_id = evidence.case_id
                storage_path = f"{case_id}/analysis/{evidence.id}_{analysis.id}_copymove.jpg"
                try:
                    uploaded_path = await storage_service.upload_file(storage_path, cm_bytes, "image/jpeg")
                    analysis.output_file_path = uploaded_path
                except Exception as e:
                    analysis.status = "FAILED"
                    analysis.error_message = f"Failed to upload Copy-Move image: {str(e)}"
                    db.commit()
                    return
            elif analysis.analysis_type == "FUSION":
                from app.services.fusion import fusion_service
                metadata = fusion_service.process(db, evidence.id)
            elif analysis.analysis_type == "AI_DETECTION":
                from app.services.ai_detection import ai_detection_service
                metadata = ai_detection_service.process(file_bytes, evidence.mime_type)
            else:
                metadata = {}
                if evidence.mime_type == "application/pdf":
                    metadata = self.extract_pdf_metadata(file_bytes)
                elif evidence.mime_type.startswith("image/"):
                    metadata = self.extract_image_metadata(file_bytes)
                else:
                    metadata = self.extract_generic_metadata(file_bytes, evidence.mime_type)
                    
                if "dimensions" in metadata:
                    metadata["resolution"] = metadata.pop("dimensions")

                # Technical and Common metadata
                metadata["mime_type"] = evidence.mime_type
                metadata["file_size"] = evidence.file_size
                metadata["sha256_hash"] = evidence.file_hash
                
                # Compute MD5
                import hashlib
                metadata["md5_hash"] = hashlib.md5(file_bytes).hexdigest()
                
                metadata["upload_timestamp"] = evidence.uploaded_at.isoformat() if evidence.uploaded_at else None
                metadata["filename"] = evidence.filename
                metadata["extension"] = evidence.filename.split('.')[-1].upper() if '.' in evidence.filename else "UNKNOWN"
                metadata["storage_path"] = evidence.storage_path
                
                # Generate Forensic Observations
                observations = []
                software_val = metadata.get("software")
                software_lower = str(software_val).lower() if software_val is not None else ""
                suspicious_software = ["photoshop", "canva", "gimp", "lightroom", "pixelmator", "snapseed"]
                
                if any(sw in software_lower for sw in suspicious_software):
                    observations.append(f"Editing software signature detected: {metadata.get('software')}")
                    
                if not metadata.get("creation_timestamp") or metadata.get("creation_timestamp") == "Not Available":
                    observations.append("Missing original capture timestamp (DateTimeOriginal).")
                    
                camera_make_val = metadata.get("camera_make")
                camera_make_lower = str(camera_make_val).lower() if camera_make_val is not None else ""
                if not metadata.get("gps_coordinates") and camera_make_lower in ["apple", "samsung", "google"]:
                    observations.append("Smartphone camera EXIF present, but GPS coordinates are stripped or missing.")
                    
                metadata["forensic_observations"] = observations

                # Ensure all required fields exist in the dictionary, then replace None with "Not Available"
                required_fields = [
                    "camera_make", "camera_model", "software", "lens",
                    "creation_timestamp", "modification_timestamp", 
                    "gps_coordinates", "resolution", "mime_type", 
                    "file_size", "sha256_hash", "md5_hash", "upload_timestamp",
                    "iso", "exposure_time", "f_number", "flash", "white_balance", "focal_length", "orientation"
                ]
                
                for field in required_fields:
                    if field not in metadata or metadata[field] is None:
                        metadata[field] = "Not Available"

            analysis.result_data = metadata
            analysis.status = "COMPLETED"
            analysis.error_message = None
            db.commit()

        except Exception as e:
            db.rollback()
            analysis = db.query(AnalysisResult).filter(AnalysisResult.id == analysis_result_id).first()
            if analysis:
                analysis.status = "FAILED"
                analysis.error_message = str(e)
                db.commit()
        finally:
            db.close()

analysis_service = AnalysisService()
