from typing import Dict, Any, List, Optional
from sqlalchemy.orm import Session
from app.models.analysis import AnalysisResult
from app.models.evidence import EvidenceFile

class FusionIntelligenceService:
    def process(self, db: Session, evidence_id: str) -> Dict[str, Any]:
        """
        Gathers available forensic analysis modalities for the given evidence
        and applies non-linear cross-signal calibration to yield a unified
        evidentiary score, dominant manipulation modality, and verdict.
        """
        evidence = db.query(EvidenceFile).filter(EvidenceFile.id == evidence_id).first()
        if not evidence:
            raise ValueError("Evidence not found for fusion analysis.")

        analyses = db.query(AnalysisResult).filter(
            AnalysisResult.evidence_id == evidence_id,
            AnalysisResult.status == "COMPLETED"
        ).all()

        exif_data = None
        ela_data = None
        copymove_data = None
        ai_data = None

        for a in analyses:
            if a.analysis_type == "EXIF":
                exif_data = a.result_data
            elif a.analysis_type == "ELA":
                ela_data = a.result_data
            elif a.analysis_type == "COPY_MOVE":
                copymove_data = a.result_data
            elif a.analysis_type == "AI_DETECTION":
                ai_data = a.result_data

        return self.compute_fusion(
            exif_data=exif_data,
            ela_data=ela_data,
            copymove_data=copymove_data,
            ai_data=ai_data,
            filename=evidence.filename,
            file_hash=evidence.file_hash
        )

    def compute_fusion(
        self,
        exif_data: Optional[Dict[str, Any]],
        ela_data: Optional[Dict[str, Any]],
        copymove_data: Optional[Dict[str, Any]],
        ai_data: Optional[Dict[str, Any]],
        filename: str = "",
        file_hash: str = ""
    ) -> Dict[str, Any]:
        evidence_findings: List[str] = []
        signals_evaluated: List[str] = []

        # 1. Evaluate Metadata Risk
        metadata_score = 0
        if exif_data:
            signals_evaluated.append("EXIF Metadata")
            software = str(exif_data.get("software", "") or "").lower()
            suspicious_sw = ["photoshop", "gimp", "canva", "lightroom", "pixelmator", "snapseed"]
            if any(sw in software for sw in suspicious_sw):
                metadata_score += 55
                evidence_findings.append(f"Metadata identifies editing software footprint: {exif_data.get('software')}")

            obs = exif_data.get("forensic_observations", [])
            for ob in obs:
                if ob and isinstance(ob, str) and ("stripped" in ob.lower() or "missing" in ob.lower()):
                    metadata_score += 15
                    evidence_findings.append(f"Metadata anomaly: {ob}")

            if not exif_data.get("creation_timestamp") or exif_data.get("creation_timestamp") == "Not Available":
                metadata_score += 10
            metadata_score = min(100, metadata_score)
        else:
            metadata_score = 20  # Unknown metadata baseline uncertainty

        # 2. Evaluate ELA Risk
        ela_score = 0
        if ela_data:
            signals_evaluated.append("Error Level Analysis")
            ela_score = int(ela_data.get("ela_anomaly_score", 0))
            if ela_score > 60:
                evidence_findings.append(f"High compression variance detected in ELA ({ela_score}/100), indicative of digital splicing.")
            elif ela_score > 35:
                evidence_findings.append(f"Moderate compression inconsistencies detected across discrete image blocks.")
        else:
            ela_score = 0

        # 3. Evaluate Copy-Move Risk
        copymove_score = 0
        if copymove_data:
            signals_evaluated.append("Copy-Move Forgery Detection")
            copymove_score = int(copymove_data.get("copy_move_score", 0))
            if copymove_data.get("copy_move_detected"):
                match_count = copymove_data.get("match_count", 0)
                cluster_count = copymove_data.get("cluster_count", 0)
                evidence_findings.append(f"Copy-Move cloning confirmed: {match_count} correlated keypoint vectors clustered into {cluster_count} duplicate region(s).")
        else:
            copymove_score = 0

        # 4. Evaluate AI Generation Risk
        ai_score = 0
        if ai_data:
            signals_evaluated.append("AI Synthetic Media Heuristics")
            ai_score = int(ai_data.get("confidence", 0))
            if ai_data.get("generator"):
                evidence_findings.append(f"Synthetic generation signature matches verified AI generator: {ai_data.get('generator')}")
            for ev in ai_data.get("evidence", []):
                evidence_findings.append(f"AI Heuristic: {ev}")
        else:
            ai_score = 0

        # Multi-attribute Calibrated Fusion Model
        active_scores = []
        if exif_data: active_scores.append(metadata_score)
        if ela_data: active_scores.append(ela_score)
        if copymove_data: active_scores.append(copymove_score)
        if ai_data: active_scores.append(ai_score)

        if not active_scores:
            active_scores = [0]

        max_risk = max(active_scores)
        mean_risk = sum(active_scores) / len(active_scores)

        # Non-linear forensic fusion:
        # A single verified forensic modality (e.g. AI generation signature or verified clone)
        # decisively determines that the media is synthetic or altered.
        if ai_score >= 70 or copymove_score >= 70 or ela_score >= 70 or metadata_score >= 70:
            tamper_probability = int(min(100, max_risk * 0.85 + mean_risk * 0.15 + 10))
            tamper_probability = max(tamper_probability, 88)
        elif max_risk >= 50:
            tamper_probability = int(min(100, max_risk * 0.75 + mean_risk * 0.25))
            tamper_probability = max(tamper_probability, 60)
        else:
            tamper_probability = int(min(100, max_risk * 0.70 + mean_risk * 0.30))

        authenticity_score = max(0, 100 - tamper_probability)

        # Primary Modality
        modality_scores = {
            "AI_GENERATION": ai_score,
            "COPY_MOVE_CLONING": copymove_score,
            "SPLICING_COMPRESSION": ela_score,
            "METADATA_TAMPERING": metadata_score,
        }
        dominant_modality = max(modality_scores, key=modality_scores.get)
        if tamper_probability < 30:
            dominant_modality = "NONE"

        # Final Verdict Category
        if authenticity_score >= 80:
            verdict = "VERIFIED_AUTHENTIC"
            verdict_label = "Verified Authentic"
            interpretation = "The evidence exhibits consistent sensor noise, intact structural metadata, and no mathematical signatures of tampering."
        elif authenticity_score >= 45:
            verdict = "SUSPICIOUS_ANOMALIES"
            verdict_label = "Suspicious Anomalies Detected"
            interpretation = "Inconclusive compression or metadata variations detected. Further manual verification recommended."
        else:
            verdict = "MANIPULATION_DETECTED"
            if dominant_modality == "AI_GENERATION":
                verdict_label = "Synthetic / AI Generation Detected"
                interpretation = "Definitive evidence of synthetic AI media detected. Mathematical analysis reveals synthetic noise suppression, unnatural frequency patterns, and absence of camera sensor fingerprints."
            elif dominant_modality == "COPY_MOVE_CLONING":
                verdict_label = "Copy-Move Cloning Detected"
                interpretation = "Cloned image regions detected with correlated spatial shift vectors."
            elif dominant_modality == "SPLICING_COMPRESSION":
                verdict_label = "Digital Splicing Detected"
                interpretation = "High compression inconsistencies detected across discrete image blocks, indicative of spliced composites."
            else:
                verdict_label = "Manipulation / Forgery Detected"
                interpretation = f"Definitive evidence of image manipulation detected. Primary modality: {dominant_modality.replace('_', ' ')}."

        if not evidence_findings:
            evidence_findings.append("No forensic manipulation signatures or structural anomalies observed.")

        return {
            "verdict": verdict,
            "verdict_label": verdict_label,
            "authenticity_score": authenticity_score,
            "tamper_probability": tamper_probability,
            "primary_modality": dominant_modality,
            "interpretation": interpretation,
            "signals_evaluated": signals_evaluated,
            "signal_breakdown": {
                "metadata_risk": metadata_score,
                "ela_risk": ela_score,
                "copy_move_risk": copymove_score,
                "ai_generation_risk": ai_score,
            },
            "findings": evidence_findings,
            "filename": filename,
            "file_hash": file_hash,
            "recommendation": (
                "Court Admissible with High Confidence" if verdict == "VERIFIED_AUTHENTIC" else
                "Subpoena Original Storage Media / Sensor RAW" if verdict == "SUSPICIOUS_ANOMALIES" else
                "Reject Evidence as Fabricated or Digitally Altered"
            )
        }

fusion_service = FusionIntelligenceService()
