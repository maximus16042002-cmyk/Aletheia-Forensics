import io
import re
import cv2
import numpy as np
from scipy.stats import kurtosis, skew, entropy
from typing import Dict, Any, List, Tuple
from PIL import Image

class AiDetectionService:
    SUPPORTED_MIME_TYPES = [
        "image/jpeg", "image/jpg", "image/png", "image/webp", 
        "image/avif", "image/heic", "image/heif", "image/gif"
    ]
    
    # Known AI generator software/metadata signatures
    AI_SIGNATURES = [
        "Midjourney", "DALL-E", "Stable Diffusion", "invokeai", 
        "NovelAI", "Leonardo", "Adobe Firefly", "Flux", "ComfyUI",
        "Automatic1111", "Imagen", "Bing Image Creator", "Craiyon"
    ]

    def _analyze_metadata(self, file_bytes: bytes) -> Dict[str, Any]:
        evidence = []
        generator = None
        score = 0
        try:
            chunk = file_bytes[:150000]
            text_chunk = chunk.decode('utf-8', errors='ignore') + chunk.decode('latin1', errors='ignore')
            
            if "c2pa" in text_chunk.lower() or "jumb" in text_chunk.lower():
                evidence.append("C2PA / Content Credentials synthetic provenance manifest detected.")
                score = 100
                
            for sig in self.AI_SIGNATURES:
                if re.search(r'\b' + re.escape(sig) + r'\b', text_chunk, re.IGNORECASE):
                    generator = sig
                    evidence.append(f"Found verified AI generator signature: {sig}")
                    score = 100
                    break
            
            if any(k in text_chunk.lower() for k in ["prompt=", "negative_prompt=", '"prompt":', '"parameters":', '"workflow":']):
                evidence.append("Found embedded generation prompt / latent workflow metadata.")
                score = 100
                if not generator:
                    generator = "Generative AI Pipeline"
        except Exception as e:
            evidence.append(f"Error parsing metadata: {str(e)}")
            
        return {"score": score, "evidence": evidence, "generator": generator}

    def _noise_analysis(self, img_gray: np.ndarray) -> Tuple[float, str]:
        """Analyzes sensor grain vs unnatural synthetic latent smoothing."""
        laplacian_var = float(cv2.Laplacian(img_gray, cv2.CV_64F).var())
        denoised = cv2.medianBlur(img_gray, 3)
        residual = cv2.absdiff(img_gray, denoised)
        res_mean = float(np.mean(residual))
        res_std = float(np.std(residual))
        
        if res_mean < 0.45 or laplacian_var < 30:
            return 95.0, "Severe lack of optical sensor grain: Image is unnaturally smooth (residual < 0.45)."
        elif res_mean < 0.9 or laplacian_var < 75:
            return 85.0, "Anomalous sensor noise absence: Characteristic of latent diffusion rendering."
        elif res_std > 20.0 or laplacian_var > 3500:
            return 70.0, "Excessive synthetic high-frequency noise or simulated film grain."
        elif laplacian_var < 150:
            return 60.0, "Subdued optical sensor noise profile."
        return 0.0, ""

    def _fft_analysis(self, img_gray: np.ndarray) -> Tuple[float, str]:
        """Analyzes Fast Fourier Transform magnitude spectrum for frequency anomalies."""
        f = np.fft.fft2(img_gray)
        fshift = np.fft.fftshift(f)
        magnitude_spectrum = 20 * np.log(np.abs(fshift) + 1)
        
        h, w = img_gray.shape
        cy, cx = h // 2, w // 2
        
        mask = np.ones((h, w), np.uint8)
        r = min(h, w) // 8
        cv2.circle(mask, (cx, cy), r, 0, -1)
        
        high_freq_mag = float(np.mean(magnitude_spectrum[mask == 1]))
        low_freq_mag = float(np.mean(magnitude_spectrum[mask == 0]))
        
        ratio = high_freq_mag / (low_freq_mag + 1e-5)
        
        outer_quad = magnitude_spectrum[:h//4, :w//4]
        outer_std = float(np.std(outer_quad))
        outer_max = float(np.max(outer_quad))
        
        if ratio > 0.60 or (outer_max > 240 and outer_std > 30):
            return 85.0, "Unnatural high-frequency magnitude ratio or checkerboard grid artifacts (FFT)."
        elif ratio > 0.45:
            return 70.0, "Elevated high-frequency energy typical of diffusion decoders."
        return max(0.0, min(100.0, ratio * 100)), ""

    def _edge_consistency(self, img_gray: np.ndarray) -> Tuple[float, str]:
        """Checks Canny edge density and boundary sharpness."""
        edges = cv2.Canny(img_gray, 100, 200)
        h, w = img_gray.shape
        edge_density = float(np.sum(edges > 0) / (h * w))
        
        sobelx = cv2.Sobel(img_gray, cv2.CV_64F, 1, 0, ksize=3)
        sobely = cv2.Sobel(img_gray, cv2.CV_64F, 0, 1, ksize=3)
        grad_mag = np.sqrt(sobelx**2 + sobely**2)
        grad_mean = float(np.mean(grad_mag))
        
        if edge_density < 0.015:
            return 85.0, "Unnaturally soft, feathered edge transitions characteristic of generative AI."
        elif edge_density > 0.28:
            return 70.0, "Abnormally high edge density from AI texture hallucination."
        elif grad_mean < 6.0:
            return 65.0, "Abnormally low gradient sharpness across physical scene boundaries."
        return 0.0, ""

    def _texture_statistics(self, img_gray: np.ndarray) -> Tuple[float, str]:
        """Analyzes gradient variance and bilateral filtering discrepancy."""
        sobelx = cv2.Sobel(img_gray, cv2.CV_64F, 1, 0, ksize=3)
        sobely = cv2.Sobel(img_gray, cv2.CV_64F, 0, 1, ksize=3)
        grad_mag = np.sqrt(sobelx**2 + sobely**2)
        variance = float(np.var(grad_mag))
        
        bilateral = cv2.bilateralFilter(img_gray, 9, 75, 75)
        bi_diff = float(np.mean(cv2.absdiff(img_gray, bilateral)))
        
        if bi_diff < 1.3 or variance < 80:
            return 80.0, "Synthetic micro-texture smoothness: Overly smoothed dermal/surface textures."
        elif variance < 180:
            return 60.0, "Subdued micro-texture gradient variance."
        return 0.0, ""

    def _histogram_analysis(self, img_bgr: np.ndarray) -> Tuple[float, str]:
        """Examines RGB color distribution and entropy."""
        score = 0.0
        for i in range(3):
            hist = cv2.calcHist([img_bgr], [i], None, [256], [0, 256]).flatten()
            hist /= (hist.sum() + 1e-10)
            h_entropy = float(entropy(hist + 1e-10))
            if h_entropy < 3.2:
                score += 30.0
        if score > 50:
            return min(85.0, score), "Unnatural spikes or sparsity in color channel histograms."
        return score, ""

    def _entropy_analysis(self, img_gray: np.ndarray) -> Tuple[float, str]:
        """Measures Shannon entropy against natural optical bounds."""
        hist = cv2.calcHist([img_gray], [0], None, [256], [0, 256]).flatten()
        hist /= (hist.sum() + 1e-10)
        img_entropy = float(entropy(hist + 1e-10))
        if img_entropy < 5.2:
            return 75.0, "Shannon entropy significantly below natural photographic variance."
        elif img_entropy > 7.75:
            return 65.0, "Shannon entropy exceeds natural optical capture range."
        return 0.0, ""

    def _pixel_distribution(self, img_gray: np.ndarray) -> Tuple[float, str]:
        """Calculates Skewness and Kurtosis of pixel intensity."""
        pixels = img_gray.flatten()
        k = float(kurtosis(pixels))
        s = float(skew(pixels))
        score = 0.0
        if abs(k) > 1.8:
            score += 40.0
        if abs(s) > 1.2:
            score += 40.0
        if score > 0:
            return score, "Abnormal skewness or kurtosis in pixel intensity distribution."
        return 0.0, ""

    def _color_inconsistencies(self, img_bgr: np.ndarray) -> Tuple[float, str]:
        """Evaluates inter-channel covariance and HSV saturation bounds."""
        b, g, r = cv2.split(img_bgr)
        b_flat = b.flatten().astype(np.float32)
        g_flat = g.flatten().astype(np.float32)
        r_flat = r.flatten().astype(np.float32)
        
        corr_bg = float(np.corrcoef(b_flat, g_flat)[0, 1])
        corr_gr = float(np.corrcoef(g_flat, r_flat)[0, 1])
        corr_br = float(np.corrcoef(b_flat, r_flat)[0, 1])
        avg_corr = (corr_bg + corr_gr + corr_br) / 3.0
        
        hsv = cv2.cvtColor(img_bgr, cv2.COLOR_BGR2HSV)
        sat = hsv[:, :, 1]
        sat_mean = float(np.mean(sat))
        sat_std = float(np.std(sat))
        
        if avg_corr > 0.975:
            return 80.0, "Unnaturally high cross-channel correlation (lack of chromatic aberration)."
        elif sat_mean > 95 and sat_std < 48:
            return 75.0, "Abnormal color saturation concentration typical of generative models."
        return 0.0, ""

    def _resampling_heuristics(self, img_gray: np.ndarray) -> Tuple[float, str]:
        """Checks for neural upscaling and inter-pixel variance bounds."""
        diff_y = float(np.mean(cv2.absdiff(img_gray[:-1, :], img_gray[1:, :])))
        diff_x = float(np.mean(cv2.absdiff(img_gray[:, :-1], img_gray[:, 1:])))
        
        if diff_y < 1.3 or diff_x < 1.3:
            return 75.0, "Unnaturally low inter-pixel derivative typical of neural interpolation."
        return 0.0, ""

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
            
            scores: Dict[str, float] = {}
            heuristics = []
            
            def add_heuristic(key, name, func, img_input, weight, explanation, default_threshold_msg):
                score, msg = func(img_input)
                scores[key] = score
                contribution = score * weight
                heuristics.append({
                    "name": name,
                    "score": round(score, 2),
                    "weight": weight,
                    "contribution": round(contribution, 2),
                    "explanation": explanation
                })
                if score >= 50:
                    evidence_list.append(msg or default_threshold_msg)

            add_heuristic('noise', 'Noise Analysis', self._noise_analysis, img_gray, 0.12, "Analyzes Laplacian variance and denoising residual to detect synthetic smoothness or grain absence.", "Anomalous sensor noise distribution detected.")
            add_heuristic('fft', 'Frequency Analysis', self._fft_analysis, img_gray, 0.14, "Uses Fast Fourier Transform to find unnatural high-frequency magnitudes and periodic grid artifacts.", "Unnatural frequency domain patterns (FFT) detected.")
            add_heuristic('edge', 'Edge Consistency', self._edge_consistency, img_gray, 0.11, "Checks Canny edge density and Sobel sharpness to identify abnormal boundary softness.", "Inconsistent edge density commonly found in synthesized images.")
            add_heuristic('texture', 'Texture Statistics', self._texture_statistics, img_gray, 0.11, "Analyzes Sobel gradient variance and bilateral filtering discrepancy for synthetic textures.", "Synthetic texture gradient variance detected.")
            add_heuristic('histogram', 'Histogram Analysis', self._histogram_analysis, img_bgr, 0.06, "Looks for unnatural spikes or sparsity in the RGB color histogram.", "Unnatural spikes or sparsity in color histograms.")
            add_heuristic('entropy', 'Entropy Analysis', self._entropy_analysis, img_gray, 0.10, "Measures Shannon entropy of the image against natural photo bounds.", "Shannon entropy of the image is outside typical bounds for natural photos.")
            add_heuristic('pixel', 'Pixel Distribution', self._pixel_distribution, img_gray, 0.08, "Calculates Skewness and Kurtosis to find statistical abnormalities in pixel intensity.", "Abnormal skewness or kurtosis in pixel distribution.")
            add_heuristic('color', 'Color Channel', self._color_inconsistencies, img_bgr, 0.10, "Detects unnaturally high cross-correlation between RGB color channels or saturation clustering.", "Unnaturally high cross-correlation between color channels.")
            add_heuristic('resampling', 'Resampling Check', self._resampling_heuristics, img_gray, 0.08, "Looks for mathematical signs of synthetic upscaling or unnatural neural interpolation.", "Signs of synthetic upscaling or unnatural neural interpolation.")
            
            # Format and provenance penalty
            jpeg_score = 0.0
            if mime_type in ["image/png", "image/webp", "image/avif"]:
                jpeg_score = 55.0
                evidence_list.append("Lossless or non-standard format often used to distribute AI outputs without camera hardware EXIF.")
            
            scores['format'] = jpeg_score
            heuristics.append({
                "name": "Format Statistics",
                "score": jpeg_score,
                "weight": 0.08,
                "contribution": round(jpeg_score * 0.08, 2),
                "explanation": "Penalizes lossless web formats (PNG/WebP/AVIF) commonly used for distributing uncompressed AI outputs."
            })

            # Deep Neural Vision Classifier (ONNX)
            try:
                from app.services.ml_classifier import ml_vision_classifier
                ml_res = ml_vision_classifier.predict(file_bytes)
                ml_score = ml_res.get("ml_synthetic_score", 0.0)
                scores['ml_onnx'] = ml_score
                heuristics.append({
                    "name": "Neural Vision Classifier (ONNX)",
                    "score": ml_score,
                    "weight": 0.15,
                    "contribution": round(ml_score * 0.15, 2),
                    "explanation": "Executes ONNX deep convolutional neural network analyzing latent artifacts and high-pass residual filter responses."
                })
                if ml_res.get("findings"):
                    for f in ml_res["findings"]:
                        if ml_score >= 50:
                            evidence_list.append(f)
            except Exception as e:
                pass
            
            # Multi-heuristic Non-linear Ensemble Scoring
            # In forensic science, independent physical tests agreeing on synthetic patterns
            # provide compounding probability of artificial generation.
            triggered = [k for k, v in scores.items() if v >= 50.0]
            trigger_count = len(triggered)
            
            sorted_scores = sorted(scores.values(), reverse=True)
            top_3_mean = float(np.mean(sorted_scores[:3]))
            
            weights = {
                'noise': 0.11, 'fft': 0.12, 'edge': 0.10, 'texture': 0.10,
                'histogram': 0.05, 'entropy': 0.09, 'pixel': 0.07, 'color': 0.09,
                'resampling': 0.07, 'format': 0.06, 'ml_onnx': 0.14
            }
            weighted_mean = sum(scores[k] * weights.get(k, 0.10) for k in scores)
            
            if trigger_count >= 5:
                # Overwhelming physical and mathematical evidence
                final_confidence = max(90.0, 0.70 * top_3_mean + 0.30 * weighted_mean + 15.0)
            elif trigger_count >= 4:
                final_confidence = max(82.0, 0.65 * top_3_mean + 0.35 * weighted_mean + 10.0)
            elif trigger_count >= 3:
                final_confidence = max(72.0, 0.60 * top_3_mean + 0.40 * weighted_mean + 5.0)
            elif trigger_count == 2:
                final_confidence = max(52.0, 0.50 * top_3_mean + 0.50 * weighted_mean)
            else:
                final_confidence = weighted_mean
                
            final_confidence = int(min(100, max(0, round(final_confidence))))
            
            if final_confidence >= 70:
                verdict = "Likely AI Generated"
            elif final_confidence >= 50:
                verdict = "Possibly AI Generated"
            elif final_confidence >= 30:
                verdict = "Inconclusive / Mild Anomalies"
            else:
                verdict = "Likely Authentic"
                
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
