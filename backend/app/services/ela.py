import io
from typing import Dict, Any, Tuple
from PIL import Image, ImageChops, ImageEnhance, ImageStat
from app.core.config import settings

class ELAService:
    SUPPORTED_MIME_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp", "image/bmp", "image/tiff", "image/avif", "image/heic", "image/heif", "image/gif"]

    def generate_ela(self, image_bytes: bytes) -> Tuple[bytes, Dict[str, Any]]:
        # 1. Load image in memory
        original = Image.open(io.BytesIO(image_bytes)).convert("RGB")
        width, height = original.size
        
        # 2. Recompress image at JPEG quality
        quality = settings.ela_jpeg_quality
        temp_buffer = io.BytesIO()
        original.save(temp_buffer, format="JPEG", quality=quality)
        
        # 3. Compare original against recompressed
        temp_buffer.seek(0)
        recompressed = Image.open(temp_buffer).convert("RGB")
        
        # 4. Compute pixel-wise differences
        ela_image = ImageChops.difference(original, recompressed)
        
        # 5. Extract statistics
        stat = ImageStat.Stat(ela_image)
        # stat.extrema gives min/max per channel: [(rmin, rmax), (gmin, gmax), (bmin, bmax)]
        max_diff = max([max_val for min_val, max_val in stat.extrema])
        # stat.mean gives average per channel: [rmean, gmean, bmean]
        avg_diff = sum(stat.mean) / len(stat.mean) if stat.mean else 0
        
        # 6. Amplify differences (For the heatmap only)
        if max_diff == 0:
            max_diff = 1 # avoid div by zero
        scale = 255.0 / max_diff
        amplified = ImageEnhance.Brightness(ela_image).enhance(scale)
        
        # Apply contrast normalization and convert to grayscale for clear forensic visualization
        from PIL import ImageOps
        heatmap_image = ImageOps.autocontrast(amplified.convert("L"))

        # Calculate percentage of pixels above threshold
        # Use max of RGB channels for the un-amplified ELA image
        pixels = list(ela_image.getdata())
        threshold = 10
        suspicious_pixels = sum(1 for p in pixels if max(p) > threshold)
        total_pixels = width * height
        percentage_of_pixels_above_threshold = suspicious_pixels / total_pixels

        # Calculate connected regions (downscale for speed)
        # We'll downscale to max dimension 100
        scale_factor = 100.0 / max(width, height)
        new_w, new_h = int(width * scale_factor), int(height * scale_factor)
        new_w, new_h = max(1, new_w), max(1, new_h)
        small_ela = ela_image.resize((new_w, new_h), Image.Resampling.NEAREST)
        small_pixels = list(small_ela.getdata())
        
        visited = set()
        connected_regions = 0
        for y in range(new_h):
            for x in range(new_w):
                idx = y * new_w + x
                if max(small_pixels[idx]) > threshold and idx not in visited:
                    connected_regions += 1
                    # BFS
                    queue = [idx]
                    visited.add(idx)
                    while queue:
                        curr = queue.pop(0)
                        cy, cx = divmod(curr, new_w)
                        for dy, dx in [(-1,0), (1,0), (0,-1), (0,1)]:
                            ny, nx = cy + dy, cx + dx
                            if 0 <= ny < new_h and 0 <= nx < new_w:
                                n_idx = ny * new_w + nx
                                if max(small_pixels[n_idx]) > threshold and n_idx not in visited:
                                    visited.add(n_idx)
                                    queue.append(n_idx)

        # Normalize metrics for scoring
        normalized_max_difference = min(1.0, max_diff / 50.0)
        suspicious_pixel_percentage = min(1.0, percentage_of_pixels_above_threshold * 10.0) # Multiply by 10 since 10% is very high
        normalized_region_count = min(1.0, connected_regions / 5.0) # Cap at 5 regions

        score = (
            normalized_max_difference * 0.35 +
            suspicious_pixel_percentage * 0.35 +
            normalized_region_count * 0.30
        ) * 100
        
        score = int(min(100, max(0, score)))

        if score <= 15:
            if avg_diff < 0.9 and max_diff <= 15:
                interpretation = "Uniform Low Variance (Direct Render / Non-JPEG Source)"
            else:
                interpretation = "Likely Authentic JPEG Grid"
        elif score <= 35:
            interpretation = "Minor Compression Inconsistencies Detected"
        elif score <= 60:
            interpretation = "Possible Manipulation Detected"
        elif score <= 80:
            interpretation = "High Probability of Manipulation"
        else:
            interpretation = "Severe Manipulation Detected"

        # Save ELA to bytes (Using the amplified heatmap!)
        output_buffer = io.BytesIO()
        heatmap_image.save(output_buffer, format="JPEG", quality=90)
        ela_bytes = output_buffer.getvalue()

        result_data = {
            "compression_quality": quality,
            "max_difference": max_diff,
            "average_difference": round(avg_diff, 2),
            "percentage_of_pixels_above_threshold": round(percentage_of_pixels_above_threshold, 4),
            "number_of_connected_high_difference_regions": connected_regions,
            "ela_anomaly_score": score,
            "interpretation": interpretation,
            "dimensions": f"{width}x{height}",
            "compression_profile": "Lossless / Direct Render" if avg_diff < 0.9 and max_diff <= 15 else "Standard JPEG Quantization",
        }

        return ela_bytes, result_data

ela_service = ELAService()
