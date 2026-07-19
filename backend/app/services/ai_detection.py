import io
import re
import cv2
import numpy as np
from scipy.stats import kurtosis, skew, entropy
from typing import Dict, Any
from PIL import Image

class AiDetectionService:
    SUPPORTED_MIME_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp", "image/avif", "image/heic", "image/heif", "image/gif"]
    
    # Known AI generator software/metadata signatures
    AI_SIGNATURES = [
        "Midjourney", "DALL-E", "Stable Diffusion", "invokeai", 
        "NovelAI", "Leonardo", "Adobe Firefly"
    ]

    def _analyze_metadata(self, file_bytes: bytes) -> Dict[str, Any]:
        evidence = []
        generator = None
        score = 0
        try:
            chunk = file_bytes[:100000]
            text_chunk = chunk.decode('utf-8', errors='ignore') + chunk.decode('latin1', errors='ignore')
            
            if "c2pa" in text_chunk.lower() or "jumb" in text_chunk.lower():
                evidence.append("C2PA / Content Credentials manifest detected.")
                score = 100
                
            for sig in self.AI_SIGNATURES:
                if re.search(re.escape(sig), text_chunk, re.IGNORECASE):
                    generator = sig
                    evidence.append(f"Found known AI generator signature: {sig}")
                    score = 100
                    break
            
            if "prompt=" in text_chunk.lower() or "negative_prompt=" in text_chunk.lower():
                evidence.append("Found embedded generation prompt metadata.")
                score = 100
                if not generator:
                    generator = "Unknown AI"
        except Exception as e:
            evidence.append(f"Error parsing metadata: {str(e)}")
            
        return {"score": score, "evidence": evidence, "generator": generator}

    def _noise_analysis(self, img_gray: np.ndarray) -> float:
        laplacian_var = cv2.Laplacian(img_gray, cv2.CV_64F).var()
        if laplacian_var < 50:
            return 80.0
        elif laplacian_var > 3000:
            return 60.0
        return max(0.0, 100 - (laplacian_var / 10))

    def _fft_analysis(self, img_gray: np.ndarray) -> float:
        f = np.fft.fft2(img_gray)
        fshift = np.fft.fftshift(f)
        magnitude_spectrum = 20 * np.log(np.abs(fshift) + 1)
        
        h, w = img_gray.shape
        cy, cx = h // 2, w // 2
        
        mask = np.ones((h, w), np.uint8)
        r = min(h, w) // 8
        cv2.circle(mask, (cx, cy), r, 0, -1)
        
        high_freq_mag = np.mean(magnitude_spectrum[mask == 1])
        low_freq_mag = np.mean(magnitude_spectrum[mask == 0])
        
        ratio = high_freq_mag / (low_freq_mag + 1e-5)
        score = min(100.0, ratio * 100)
        return score

    def _edge_consistency(self, img_gray: np.ndarray) -> float:
        edges = cv2.Canny(img_gray, 100, 200)
        edge_density = np.sum(edges > 0) / (img_gray.shape[0] * img_gray.shape[1])
        if edge_density < 0.01:
            return 70.0
        elif edge_density > 0.3:
            return 60.0
        return 0.0

    def _texture_statistics(self, img_gray: np.ndarray) -> float:
        sobelx = cv2.Sobel(img_gray, cv2.CV_64F, 1, 0, ksize=3)
        sobely = cv2.Sobel(img_gray, cv2.CV_64F, 0, 1, ksize=3)
        grad_mag = np.sqrt(sobelx**2 + sobely**2)
        variance = np.var(grad_mag)
        
        if variance < 100:
            return 60.0
        return 0.0

    def _histogram_analysis(self, img_bgr: np.ndarray) -> float:
        score = 0
        for i in range(3):
            hist = cv2.calcHist([img_bgr], [i], None, [256], [0, 256])
            hist = hist.flatten() / (hist.sum() + 1e-10)
            h_entropy = entropy(hist + 1e-10)
            if h_entropy < 3.0:
                score += 33.3
        return score

    def _entropy_analysis(self, img_gray: np.ndarray) -> float:
        hist = cv2.calcHist([img_gray], [0], None, [256], [0, 256]).flatten()
        hist /= (hist.sum() + 1e-10)
        img_entropy = entropy(hist + 1e-10)
        if img_entropy < 5.0:
            return 70.0
        elif img_entropy > 7.8:
            return 50.0
        return 0.0

    def _pixel_distribution(self, img_gray: np.ndarray) -> float:
        pixels = img_gray.flatten()
        k = kurtosis(pixels)
        s = skew(pixels)
        score = 0
        if abs(k) > 2.0:
            score += 50
        if abs(s) > 1.5:
            score += 50
        return score

    def _color_inconsistencies(self, img_bgr: np.ndarray) -> float:
        b, g, r = cv2.split(img_bgr)
        b_flat = b.flatten()
        g_flat = g.flatten()
        r_flat = r.flatten()
        
        # Add tiny noise to avoid division by zero in correlation
        if b_flat.std() == 0: b_flat = b_flat + np.random.normal(0, 1e-5, b_flat.shape)
        if g_flat.std() == 0: g_flat = g_flat + np.random.normal(0, 1e-5, g_flat.shape)
        if r_flat.std() == 0: r_flat = r_flat + np.random.normal(0, 1e-5, r_flat.shape)
        
        corr_bg = np.corrcoef(b_flat, g_flat)[0,1]
        corr_gr = np.corrcoef(g_flat, r_flat)[0,1]
        corr_br = np.corrcoef(b_flat, r_flat)[0,1]
        
        avg_corr = (corr_bg + corr_gr + corr_br) / 3
        if avg_corr > 0.98:
            return 80.0
        return 0.0

    def _resampling_heuristics(self, img_gray: np.ndarray) -> float:
        diff = cv2.absdiff(img_gray[:-1, :], img_gray[1:, :])
        mean_diff = np.mean(diff)
        if mean_diff < 1.0:
            return 70.0 
        return 0.0

    def process(self, file_bytes: bytes, mime_type: str) -> Dict[str, Any]:
        if mime_type not in self.SUPPORTED_MIME_TYPES:
            return {
                "verdict": "Inconclusive",
                "confidence": 0,
                "evidence": ["Unsupported mime type for AI detection."],
                "generator": None
            }
            
        evidence_list = []
        
        # 1. Metadata Analysis
        meta_result = self._analyze_metadata(file_bytes)
        generator = meta_result["generator"]
        if meta_result["evidence"]:
            evidence_list.extend(meta_result["evidence"])
            
        if meta_result["score"] == 100:
            return {
                "verdict": "Likely AI Generated",
                "confidence": 100,
                "evidence": evidence_list,
                "generator": generator,
                "heuristics": [{
                    "name": "Metadata Analysis",
                    "score": 100,
                    "weight": 1.0,
                    "contribution": 100,
                    "explanation": "Definitive metadata or signatures indicating AI generation were found."
                }]
            }
            
        try:
            img_pil = Image.open(io.BytesIO(file_bytes)).convert('RGB')
            if max(img_pil.size) > 1024:
                img_pil.thumbnail((1024, 1024), Image.Resampling.LANCZOS)
                
            img_np = np.array(img_pil)
            img_bgr = cv2.cvtColor(img_np, cv2.COLOR_RGB2BGR)
            img_gray = cv2.cvtColor(img_bgr, cv2.COLOR_BGR2GRAY)
            
            scores = {}
            heuristics = []
            
            def add_heuristic(key, name, func, img_input, weight, explanation, threshold_msg):
                score = func(img_input)
                scores[key] = score
                contribution = score * weight
                heuristics.append({
                    "name": name,
                    "score": round(score, 2),
                    "weight": weight,
                    "contribution": round(contribution, 2),
                    "explanation": explanation
                })
                if score > 50:
                    evidence_list.append(threshold_msg)

            add_heuristic('noise', 'Noise Analysis', self._noise_analysis, img_gray, 0.10, "Analyzes Laplacian variance to detect unnatural smoothness or synthetic noise patterns.", "Anomalous noise distribution detected.")
            add_heuristic('fft', 'Frequency Analysis', self._fft_analysis, img_gray, 0.15, "Uses Fast Fourier Transform to find unnatural high-frequency magnitudes common in diffusion models.", "Unnatural frequency domain patterns (FFT) detected.")
            add_heuristic('edge', 'Edge Consistency', self._edge_consistency, img_gray, 0.10, "Checks Canny edge density to identify abnormal sharpness or softness.", "Inconsistent edge density commonly found in synthesized images.")
            add_heuristic('texture', 'Texture Statistics', self._texture_statistics, img_gray, 0.10, "Analyzes Sobel gradient variance for synthetic textures.", "Synthetic texture gradient variance detected.")
            add_heuristic('histogram', 'Histogram Analysis', self._histogram_analysis, img_bgr, 0.05, "Looks for unnatural spikes or sparsity in the RGB color histogram.", "Unnatural spikes or sparsity in color histograms.")
            add_heuristic('entropy', 'Entropy Analysis', self._entropy_analysis, img_gray, 0.10, "Measures Shannon entropy of the image against natural photo bounds.", "Shannon entropy of the image is outside typical bounds for natural photos.")
            add_heuristic('pixel', 'Pixel Distribution', self._pixel_distribution, img_gray, 0.10, "Calculates Skewness and Kurtosis to find statistical abnormalities in pixel intensity.", "Abnormal skewness or kurtosis in pixel distribution.")
            add_heuristic('color', 'Color Channel', self._color_inconsistencies, img_bgr, 0.10, "Detects unnaturally high cross-correlation between RGB color channels.", "Unnaturally high cross-correlation between color channels.")
            add_heuristic('resampling', 'Resampling Check', self._resampling_heuristics, img_gray, 0.10, "Looks for mathematical signs of synthetic upscaling or unnatural bilinear interpolation.", "Signs of synthetic upscaling or unnatural bilinear interpolation.")
            
            jpeg_score = 0
            if mime_type in ["image/png", "image/webp"]:
                jpeg_score = 50
                evidence_list.append("Lossless or non-standard format often used to distribute AI outputs.")
            
            scores['jpeg'] = jpeg_score
            heuristics.append({
                "name": "Format Statistics",
                "score": jpeg_score,
                "weight": 0.10,
                "contribution": jpeg_score * 0.10,
                "explanation": "Penalizes lossless formats (PNG/WebP) which are commonly used to distribute uncompressed AI outputs."
            })
            
            final_confidence = sum(scores[k] * w for k, w in zip(
                ['noise', 'fft', 'edge', 'texture', 'histogram', 'entropy', 'pixel', 'color', 'resampling', 'jpeg'],
                [0.10, 0.15, 0.10, 0.10, 0.05, 0.10, 0.10, 0.10, 0.10, 0.10]
            ))
            final_confidence = int(min(100, max(0, final_confidence)))
            
            if final_confidence <= 25:
                verdict = "Likely Authentic"
            elif final_confidence <= 50:
                verdict = "Inconclusive"
            elif final_confidence <= 75:
                verdict = "Possibly AI Generated"
            else:
                verdict = "Likely AI Generated"
                
            if not evidence_list:
                evidence_list.append("No significant anomalies detected in pixel or frequency domains.")
                
            return {
                "verdict": verdict,
                "confidence": final_confidence,
                "evidence": evidence_list,
                "generator": generator,
                "heuristics": heuristics
            }

        except Exception as e:
            return {
                "verdict": "Inconclusive",
                "confidence": 0,
                "evidence": [f"Analysis error: {str(e)}"],
                "generator": None
            }

ai_detection_service = AiDetectionService()
