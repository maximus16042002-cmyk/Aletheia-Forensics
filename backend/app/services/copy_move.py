import io
import math
from typing import Dict, Any, Tuple, List
import cv2
import numpy as np
from PIL import Image

class CopyMoveService:
    SUPPORTED_MIME_TYPES = [
        "image/jpeg", "image/jpg", "image/png", "image/webp", 
        "image/bmp", "image/tiff", "image/avif", "image/heic", "image/heif"
    ]

    def detect(self, image_bytes: bytes) -> Tuple[bytes, Dict[str, Any]]:
        """
        Detects copy-move forgery using ORB keypoint extraction,
        constrained spatial neighbor matching, and shift-vector clustering.
        Returns: (annotated_image_bytes, result_metrics_dict)
        """
        # 1. Load image
        np_arr = np.frombuffer(image_bytes, np.uint8)
        img_bgr = cv2.imdecode(np_arr, cv2.IMREAD_COLOR)
        if img_bgr is None:
            # Fallback with PIL in case OpenCV fails to decode certain formats
            pil_img = Image.open(io.BytesIO(image_bytes)).convert("RGB")
            img_bgr = cv2.cvtColor(np.array(pil_img), cv2.COLOR_RGB2BGR)

        orig_h, orig_w = img_bgr.shape[:2]

        # Downscale for performance if image is very large
        max_dim = 1200
        scale = 1.0
        if max(orig_h, orig_w) > max_dim:
            scale = max_dim / float(max(orig_h, orig_w))
            work_img = cv2.resize(img_bgr, (int(orig_w * scale), int(orig_h * scale)), interpolation=cv2.INTER_AREA)
        else:
            work_img = img_bgr.copy()

        work_h, work_w = work_img.shape[:2]
        img_gray = cv2.cvtColor(work_img, cv2.COLOR_BGR2GRAY)

        # 2. Extract ORB keypoints and descriptors
        orb = cv2.ORB_create(
            nfeatures=2500,
            scaleFactor=1.2,
            nlevels=8,
            edgeThreshold=15,
            fastThreshold=12
        )
        keypoints, descriptors = orb.detectAndCompute(img_gray, None)

        if descriptors is None or len(keypoints) < 10:
            # Not enough keypoints to detect forgery
            return self._empty_result(work_img, orig_w, orig_h)

        # 3. Match descriptors against themselves using BFMatcher with Hamming norm
        matcher = cv2.BFMatcher(cv2.NORM_HAMMING, crossCheck=False)
        # k=3: query itself (0-distance self match), 1st neighbor, 2nd neighbor
        knn_matches = matcher.knnMatch(descriptors, descriptors, k=min(3, len(descriptors)))

        min_spatial_dist = max(35.0, min(work_w, work_h) * 0.06)
        candidate_pairs: List[Tuple[cv2.KeyPoint, cv2.KeyPoint, float, float]] = []

        for m_list in knn_matches:
            if len(m_list) < 2:
                continue

            # First match is almost always the keypoint itself (queryIdx == trainIdx)
            valid_candidates = [m for m in m_list if m.queryIdx != m.trainIdx]
            if len(valid_candidates) < 2:
                continue

            best_match = valid_candidates[0]
            second_match = valid_candidates[1]

            # Quality checks: Hamming distance must be small for authentic duplicate keypoints
            if best_match.distance > 48:
                continue

            ratio = best_match.distance / (second_match.distance + 1e-6)
            if ratio > 0.75:
                continue

            kp1 = keypoints[best_match.queryIdx]
            kp2 = keypoints[best_match.trainIdx]

            # Enforce minimum physical distance between keypoints in image
            dx = kp2.pt[0] - kp1.pt[0]
            dy = kp2.pt[1] - kp1.pt[1]
            spatial_dist = math.hypot(dx, dy)

            if spatial_dist < min_spatial_dist:
                continue

            # Canonical direction: ensure dx > 0 or (dx == 0 and dy > 0)
            if dx < 0 or (dx == 0 and dy < 0):
                dx, dy = -dx, -dy
                kp1, kp2 = kp2, kp1

            candidate_pairs.append((kp1, kp2, dx, dy))

        if not candidate_pairs:
            return self._empty_result(work_img, orig_w, orig_h)

        # 4. Cluster shift vectors based on magnitude and angle
        # In copy-move, cloned regions share consistent translation vectors
        clusters: Dict[Tuple[int, int], List[Tuple[cv2.KeyPoint, cv2.KeyPoint]]] = {}
        # Discretize: angle bins (e.g. 10 degrees) and distance bins (e.g. 15 pixels)
        bin_angle = 10.0 # degrees
        bin_dist = 15.0  # pixels

        for kp1, kp2, dx, dy in candidate_pairs:
            angle_deg = math.degrees(math.atan2(dy, dx)) % 360
            dist = math.hypot(dx, dy)

            b_a = int(angle_deg // bin_angle)
            b_d = int(dist // bin_dist)
            key = (b_a, b_d)
            if key not in clusters:
                clusters[key] = []
            clusters[key].append((kp1, kp2))

        # Filter clusters that have a statistically significant number of matches with spatial spread and non-overlapping regions
        significant_clusters = []
        for cluster in clusters.values():
            if len(cluster) >= 8:
                pts_src = np.array([p[0].pt for p in cluster], dtype=np.int32)
                pts_dst = np.array([p[1].pt for p in cluster], dtype=np.int32)
                x1, y1, w1, h1 = cv2.boundingRect(pts_src)
                x2, y2, w2, h2 = cv2.boundingRect(pts_dst)
                
                # Verify spatial spread (must be a 2D region, not a 1D collinear line)
                if min(w1, h1) < 12 or min(w2, h2) < 12:
                    continue

                # Intersection over Union (IoU) check: Cloned source & target must be spatially separated (disjoint)
                ix1, iy1 = max(x1, x2), max(y1, y2)
                ix2, iy2 = min(x1 + w1, x2 + w2), min(y1 + h1, y2 + h2)
                inter_w, inter_h = max(0, ix2 - ix1), max(0, iy2 - iy1)
                inter_area = inter_w * inter_h
                union_area = (w1 * h1) + (w2 * h2) - inter_area
                iou = inter_area / (union_area + 1e-6)

                if iou < 0.20:
                    significant_clusters.append(cluster)
        all_confirmed_pairs: List[Tuple[cv2.KeyPoint, cv2.KeyPoint]] = []
        for cluster in significant_clusters:
            all_confirmed_pairs.extend(cluster)

        # 5. Build visualization
        overlay = work_img.copy()
        duplicate_regions = []

        if all_confirmed_pairs:
            # Group points for bounding boxes
            for cluster in significant_clusters:
                pts_src = np.array([p[0].pt for p in cluster], dtype=np.int32)
                pts_dst = np.array([p[1].pt for p in cluster], dtype=np.int32)

                # Source bounding box
                x1, y1, w1, h1 = cv2.boundingRect(pts_src)
                # Target bounding box
                x2, y2, w2, h2 = cv2.boundingRect(pts_dst)

                # Add padding
                pad = 10
                x1 = max(0, x1 - pad)
                y1 = max(0, y1 - pad)
                w1 = min(work_w - x1, w1 + 2 * pad)
                h1 = min(work_h - y1, h1 + 2 * pad)

                x2 = max(0, x2 - pad)
                y2 = max(0, y2 - pad)
                w2 = min(work_w - x2, w2 + 2 * pad)
                h2 = min(work_h - y2, h2 + 2 * pad)

                # Scale back to original coordinates for metadata report
                duplicate_regions.append({
                    "source": {
                        "x": int(x1 / scale), "y": int(y1 / scale),
                        "width": int(w1 / scale), "height": int(h1 / scale)
                    },
                    "target": {
                        "x": int(x2 / scale), "y": int(y2 / scale),
                        "width": int(w2 / scale), "height": int(h2 / scale)
                    },
                    "matches_count": len(cluster)
                })

                # Draw rectangles on overlay
                # Source in Cyan (0, 219, 233)
                cv2.rectangle(overlay, (x1, y1), (x1 + w1, y1 + h1), (233, 219, 0), 2)
                # Clone/Target in Magenta (255, 0, 127)
                cv2.rectangle(overlay, (x2, y2), (x2 + w2, y2 + h2), (127, 0, 255), 2)

                # Label boxes
                cv2.putText(overlay, "SRC CLONE", (x1, max(15, y1 - 5)), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (233, 219, 0), 1)
                cv2.putText(overlay, "TARGET CLONE", (x2, max(15, y2 - 5)), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (127, 0, 255), 1)

            # Draw vectors and keypoints
            for kp1, kp2 in all_confirmed_pairs:
                pt1 = (int(kp1.pt[0]), int(kp1.pt[1]))
                pt2 = (int(kp2.pt[0]), int(kp2.pt[1]))
                # Draw line connecting clones
                cv2.line(overlay, pt1, pt2, (0, 255, 128), 1, cv2.LINE_AA)
                # Draw keypoints
                cv2.circle(overlay, pt1, 3, (233, 219, 0), -1)
                cv2.circle(overlay, pt2, 3, (127, 0, 255), -1)

        # Encode overlay to JPEG bytes
        encode_params = [int(cv2.IMWRITE_JPEG_QUALITY), 92]
        _, buffer = cv2.imencode(".jpg", overlay, encode_params)
        output_bytes = buffer.tobytes()

        # 6. Scoring & Interpretation
        match_count = len(all_confirmed_pairs)
        cluster_count = len(significant_clusters)

        if match_count >= 18:
            score = min(100, 75 + match_count)
            detected = True
            interpretation = f"High Confidence Copy-Move Forgery Detected: {match_count} correlated keypoint vectors across {cluster_count} duplicate region(s)."
        elif match_count >= 6:
            score = min(74, 45 + match_count * 2)
            detected = True
            interpretation = f"Suspicious Duplicate Clusters Detected: {match_count} paired keypoints with parallel displacement vectors."
        else:
            score = min(25, int(len(candidate_pairs) * 1.5))
            detected = False
            interpretation = "No Significant Copy-Move Duplication Detected: Keypoint distributions exhibit natural scene variation."

        result_data = {
            "copy_move_detected": detected,
            "copy_move_score": int(score),
            "match_count": match_count,
            "cluster_count": cluster_count,
            "duplicate_regions": duplicate_regions,
            "total_keypoints_analyzed": len(keypoints),
            "interpretation": interpretation,
            "dimensions": f"{orig_w}x{orig_h}",
        }

        return output_bytes, result_data

    def _empty_result(self, img_bgr: np.ndarray, orig_w: int, orig_h: int) -> Tuple[bytes, Dict[str, Any]]:
        encode_params = [int(cv2.IMWRITE_JPEG_QUALITY), 90]
        _, buffer = cv2.imencode(".jpg", img_bgr, encode_params)
        return buffer.tobytes(), {
            "copy_move_detected": False,
            "copy_move_score": 0,
            "match_count": 0,
            "cluster_count": 0,
            "duplicate_regions": [],
            "total_keypoints_analyzed": 0,
            "interpretation": "No Significant Copy-Move Duplication Detected: Insufficient keypoint clusters.",
            "dimensions": f"{orig_w}x{orig_h}",
        }

copy_move_service = CopyMoveService()
