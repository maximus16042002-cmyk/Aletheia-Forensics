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
        try:
            tags = exifread.process_file(io.BytesIO(file_bytes), details=False)
        except Exception:
            tags = {}
        metadata = {}

        # Safe extraction helper
        def get_val(tag_name: str) -> Any:
            if tag_name in tags:
                val = tags[tag_name].values
                if isinstance(val, list) and len(val) == 1:
                    return str(val[0])
                if isinstance(val, str):
                    return val
                return str(val)
            return None

        metadata["camera_make"] = get_val("Image Make")
        metadata["camera_model"] = get_val("Image Model")
        metadata["software"] = get_val("Image Software")
        metadata["creation_timestamp"] = get_val("EXIF DateTimeOriginal")
        metadata["modification_timestamp"] = get_val("Image DateTime")
        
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
        
        # Dimensions
        width = get_val("EXIF ExifImageWidth")
        height = get_val("EXIF ExifImageLength")
        if width and height:
            metadata["dimensions"] = f"{width}x{height}"
            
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
            else:
                if evidence.mime_type not in self.SUPPORTED_MIME_TYPES:
                    analysis.status = "FAILED"
                    analysis.error_message = f"Unsupported file format: {evidence.mime_type}"
                    db.commit()
                    return

            # Download file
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

                # Guarantee all required fields are present
                required_fields = [
                    "camera_make", "camera_model", "software", 
                    "creation_timestamp", "modification_timestamp", 
                    "gps_coordinates", "resolution", "mime_type", 
                    "file_size", "sha256_hash", "upload_timestamp"
                ]

                # Common metadata for EXIF
                metadata["mime_type"] = evidence.mime_type
                metadata["file_size"] = evidence.file_size
                metadata["sha256_hash"] = evidence.file_hash
                metadata["upload_timestamp"] = evidence.uploaded_at.isoformat() if evidence.uploaded_at else None
                
                # Ensure all required fields exist in the dictionary, then replace None with "Not Available"
                for field in required_fields:
                    if field not in metadata or metadata[field] is None:
                        metadata[field] = "Not Available"

            analysis.result_data = metadata
            analysis.status = "COMPLETED"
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
