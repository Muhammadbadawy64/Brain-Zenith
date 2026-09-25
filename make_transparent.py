import sys
try:
    from PIL import Image
    import numpy as np
except ImportError:
    import subprocess
    subprocess.check_call([sys.executable, "-m", "pip", "install", "pillow", "numpy"])
    from PIL import Image
    import numpy as np

def make_transparent(input_path, output_path):
    img = Image.open(input_path).convert('RGB')
    arr = np.array(img).astype(np.float32) / 255.0
    
    # Calculate Alpha based on luminance or max channel
    # Max channel preserves color saturation better for neon
    alpha = np.max(arr, axis=2)
    
    # Avoid division by zero
    alpha_safe = np.where(alpha == 0, 1.0, alpha)
    
    # Unmultiply the colors
    out_rgb = arr / alpha_safe[:, :, np.newaxis]
    
    # Clip just in case
    out_rgb = np.clip(out_rgb, 0, 1)
    
    # Optional: apply an easing curve to alpha to make the glow pop more
    # alpha = alpha ** 0.8
    
    # Create final RGBA array
    out_rgba = np.dstack((out_rgb, alpha))
    out_rgba = (out_rgba * 255).astype(np.uint8)
    
    out_img = Image.fromarray(out_rgba, 'RGBA')
    out_img.save(output_path)
    print("Successfully created transparent icon at", output_path)

make_transparent('src/app/icon.jpg', 'src/app/icon.png')
