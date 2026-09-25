const { Jimp } = require('jimp');
const fs = require('fs');

async function makeTransparent() {
  try {
    const buffer = fs.readFileSync('src/app/icon.jpg');
    const image = await Jimp.read(buffer);
    
    // We want to map black pixels to transparent
    image.scan((x, y, idx) => {
      const red = image.bitmap.data[idx + 0];
      const green = image.bitmap.data[idx + 1];
      const blue = image.bitmap.data[idx + 2];
      
      const maxColor = Math.max(red, green, blue);
      
      if (maxColor < 10) {
        image.bitmap.data[idx + 0] = 0;
        image.bitmap.data[idx + 1] = 0;
        image.bitmap.data[idx + 2] = 0;
        image.bitmap.data[idx + 3] = 0;
      } else {
        const alpha = Math.max(maxColor, 20);
        image.bitmap.data[idx + 0] = Math.min(255, (red * 255) / alpha);
        image.bitmap.data[idx + 1] = Math.min(255, (green * 255) / alpha);
        image.bitmap.data[idx + 2] = Math.min(255, (blue * 255) / alpha);
        
        // Add a slight gamma curve to alpha to make the glow smoother
        image.bitmap.data[idx + 3] = Math.min(255, maxColor + 15);
      }
    });

    await image.write('src/app/icon.png');
    console.log('Successfully created transparent icon at src/app/icon.png');
  } catch (err) {
    console.error('Error:', err);
  }
}

makeTransparent();
