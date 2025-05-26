import qrcode
import os
from PIL import Image, ImageDraw, ImageFont

def generate_qr_code(item_id, po_id="default", base_url="https://yourserver.com"):
    """Generate a QR code for an inventory item with optional PO association"""
    
    # Create the URL that will be encoded in the QR code
    url = f"{base_url}/scan?item={item_id}&po={po_id}"
    
    # Generate QR code
    qr = qrcode.QRCode(
        version=1,
        error_correction=qrcode.constants.ERROR_CORRECT_L,
        box_size=10,
        border=4,
    )
    qr.add_data(url)
    qr.make(fit=True)
    
    # Create an image from the QR Code
    img = qr.make_image(fill_color="black", back_color="white")
    
    # Add item ID text below QR code
    canvas = Image.new('RGB', (img.pixel_size, img.pixel_size + 30), 'white')
    canvas.paste(img, (0, 0))
    
    # Add text
    draw = ImageDraw.Draw(canvas)
    try:
        font = ImageFont.truetype("arial.ttf", 20)
    except IOError:
        font = ImageFont.load_default()
        
    draw.text((img.pixel_size//2, img.pixel_size + 10), f"Item: {item_id}", fill="black", font=font, anchor="mm")
    
    # Save the image
    os.makedirs('qrcodes', exist_ok=True)
    file_path = f"qrcodes/{item_id}.png"
    canvas.save(file_path)
    print(f"QR code saved to {file_path}")
    
    return file_path

# Generate QR codes for a batch of items
def generate_batch(item_ids, po_id="PO12345"):
    for item_id in item_ids:
        generate_qr_code(item_id, po_id)

# Example usage
if __name__ == "__main__":
    items = [f"ITEM{i:03d}" for i in range(1, 11)]
    generate_batch(items)
    print(f"Generated {len(items)} QR codes for PO12345")
 