import io
import re
from typing import Dict, Any

class AiDetectionService:
    SUPPORTED_MIME_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"]
    
    # Known AI generator software/metadata signatures
    AI_SIGNATURES = [
        "Midjourney",
        "DALL-E",
        "Stable Diffusion",
        "invokeai",
        "NovelAI",
        "Leonardo",
        "Adobe Firefly",
    ]

    def process(self, file_bytes: bytes, mime_type: str) -> Dict[str, Any]:
        """
        Analyzes the file for AI origin signatures (C2PA, XMP, Software tags).
        Only reports what it can actually infer.
        Returns:
            {
                "verdict": "Generated" | "Inconclusive",
                "confidence": number,
                "evidence": ["string"],
                "generator": "Name" | None
            }
        """
        if mime_type not in self.SUPPORTED_MIME_TYPES:
            return {
                "verdict": "Inconclusive",
                "confidence": 0,
                "evidence": ["Unsupported mime type for AI detection."],
                "generator": None
            }
            
        evidence = []
        generator = None
        
        # We can extract strings from the binary to search for XMP / Software tags
        # since reading EXIF might not catch everything.
        try:
            # Look at first 100kb for metadata to avoid scanning whole file if large
            chunk = file_bytes[:100000]
            
            # Convert to string ignoring decoding errors to search for signatures
            text_chunk = chunk.decode('utf-8', errors='ignore') + chunk.decode('latin1', errors='ignore')
            
            # Check for standard C2PA manifest
            if "c2pa" in text_chunk.lower() or "jumb" in text_chunk.lower():
                evidence.append("C2PA / Content Credentials manifest detected.")
                
            # Check for AI generator signatures
            for sig in self.AI_SIGNATURES:
                if re.search(re.escape(sig), text_chunk, re.IGNORECASE):
                    generator = sig
                    evidence.append(f"Found known AI generator signature: {sig}")
                    break
            
            # Some other common XMP tags used by generators
            if "prompt=" in text_chunk.lower() or "negative_prompt=" in text_chunk.lower():
                evidence.append("Found embedded generation prompt metadata.")
                if not generator:
                    generator = "Unknown AI"
                    
        except Exception as e:
            evidence.append(f"Error parsing file bytes: {str(e)}")

        if generator:
            return {
                "verdict": "Generated",
                "confidence": 100,
                "evidence": evidence,
                "generator": generator
            }
        
        return {
            "verdict": "Inconclusive",
            "confidence": 0,
            "evidence": evidence or ["No known AI signatures or C2PA manifests found in file metadata."],
            "generator": None
        }

ai_detection_service = AiDetectionService()
