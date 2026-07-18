import io
import urllib.request
from PIL import Image, ImageDraw, ImageFilter
from app.services.ela import ela_service

def create_test_images():
    # 1. Download a realistic base image (a standard public domain sample photo)
    # Using a Wikimedia commons image (small size)
    url = "https://picsum.photos/600/400"
    req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
    with urllib.request.urlopen(req) as response:
        base_bytes = response.read()
    
    base_img = Image.open(io.BytesIO(base_bytes)).convert("RGB")
    
    # Image 1: Untouched JPEG (saved at quality 95)
    untouched_buffer = io.BytesIO()
    base_img.save(untouched_buffer, format="JPEG", quality=95)
    untouched_bytes = untouched_buffer.getvalue()
    with open("untouched.jpg", "wb") as f:
        f.write(untouched_bytes)
        
    # Image 2: Edited JPEG
    # Open untouched, draw a solid block or apply a strong blur to a region, then save at quality 90
    edited_img = Image.open(io.BytesIO(untouched_bytes)).convert("RGB")
    draw = ImageDraw.Draw(edited_img)
    # Draw a visible artifact
    draw.rectangle([100, 100, 200, 200], fill=(255, 0, 0))
    # Apply a local blur (crop, blur, paste back)
    box = (300, 100, 400, 200)
    region = edited_img.crop(box)
    region = region.filter(ImageFilter.GaussianBlur(radius=5))
    edited_img.paste(region, box)
    
    edited_buffer = io.BytesIO()
    edited_img.save(edited_buffer, format="JPEG", quality=90) # Saving at different quality to simulate editing tool
    edited_bytes = edited_buffer.getvalue()
    with open("edited.jpg", "wb") as f:
        f.write(edited_bytes)
        
    # Image 3: Copy-pasted object (spliced)
    # Open untouched, copy a patch from one place, paste to another, save at quality 85
    spliced_img = Image.open(io.BytesIO(untouched_bytes)).convert("RGB")
    # Copy a cloud patch
    cloud_patch = spliced_img.crop((50, 50, 150, 150))
    # Paste it over the water
    spliced_img.paste(cloud_patch, (200, 300))
    
    spliced_buffer = io.BytesIO()
    spliced_img.save(spliced_buffer, format="JPEG", quality=85)
    spliced_bytes = spliced_buffer.getvalue()
    with open("spliced.jpg", "wb") as f:
        f.write(spliced_bytes)

    return untouched_bytes, edited_bytes, spliced_bytes

def main():
    print("Generating test images...")
    untouched, edited, spliced = create_test_images()
    
    images = {
        "Untouched": untouched,
        "Edited": edited,
        "Copy-Pasted": spliced
    }
    
    # Path to artifacts directory
    artifact_dir = "C:/Users/amrit/.gemini/antigravity/brain/dde6cd19-cc80-4d36-91f7-e0a246d195cd"
    
    for name, img_bytes in images.items():
        print(f"\n--- Analyzing: {name} ---")
        ela_bytes, metadata = ela_service.generate_ela(img_bytes)
        print(f"Max Difference: {metadata['max_difference']}")
        print(f"Avg Difference: {metadata['average_difference']}")
        print(f"Percentage above threshold: {metadata.get('percentage_of_pixels_above_threshold')}")
        print(f"Connected Regions: {metadata.get('number_of_connected_high_difference_regions')}")
        print(f"ELA Anomaly Score: {metadata['ela_anomaly_score']}")
        print(f"Interpretation: {metadata.get('interpretation')}")
        
        # Save ELA map to artifacts
        filename = f"{name.split('-')[0].split()[0].lower()}_ela.jpg"
        filepath = f"{artifact_dir}/{filename}"
        with open(filepath, "wb") as f:
            f.write(ela_bytes)
        print(f"Saved Heatmap: {filepath}")

if __name__ == "__main__":
    main()
