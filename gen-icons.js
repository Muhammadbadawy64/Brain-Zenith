const { createCanvas } = require('canvas');
const fs = require('fs');
const path = require('path');

function drawIcon(size) {
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext('2d');
  const r = size * 0.15; // border radius factor

  // Background: very dark #0d0d12
  ctx.fillStyle = '#0d0d12';
  ctx.beginPath();
  ctx.roundRect(0, 0, size, size, r);
  ctx.fill();

  const margin = size * 0.18;
  const cx = size / 2;
  const cy = size / 2;

  // Draw the brain wave path - based on: M3 12 C7 6, 10 18, 14 12 S21 12 21 12 (24x24)
  // Scale to our canvas
  const scale = (size - margin * 2) / 21;
  const offsetX = margin - 3 * scale;
  const offsetY = cy - 12 * scale;

  const gradient = ctx.createLinearGradient(
    3 * scale + offsetX, 12 * scale + offsetY,
    21 * scale + offsetX, 12 * scale + offsetY
  );
  gradient.addColorStop(0, '#8b5cf6');
  gradient.addColorStop(1, '#d946ef');

  ctx.strokeStyle = gradient;
  ctx.lineWidth = size * 0.09;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  ctx.beginPath();
  // M3 12
  ctx.moveTo(3 * scale + offsetX, 12 * scale + offsetY);
  // C7 6, 10 18, 14 12
  ctx.bezierCurveTo(
    7 * scale + offsetX, 6 * scale + offsetY,
    10 * scale + offsetX, 18 * scale + offsetY,
    14 * scale + offsetX, 12 * scale + offsetY
  );
  // S21 12 21 12 (smooth bezier)
  ctx.bezierCurveTo(
    18 * scale + offsetX, 6 * scale + offsetY,
    21 * scale + offsetX, 12 * scale + offsetY,
    21 * scale + offsetX, 12 * scale + offsetY
  );
  ctx.stroke();

  // Amber dot at x=14
  ctx.fillStyle = '#fbbf24';
  ctx.beginPath();
  ctx.arc(
    14 * scale + offsetX,
    12 * scale + offsetY,
    size * 0.075,
    0, Math.PI * 2
  );
  ctx.fill();

  return canvas;
}

// Check if canvas module is available
try {
  const c192 = drawIcon(192);
  fs.writeFileSync(path.join('public', 'icon-192.png'), c192.toBuffer('image/png'));
  console.log('Generated icon-192.png');

  const c512 = drawIcon(512);
  fs.writeFileSync(path.join('public', 'icon-512.png'), c512.toBuffer('image/png'));
  console.log('Generated icon-512.png');
} catch(e) {
  console.error('canvas module not available:', e.message);
  console.log('Will use SVG-only approach');
}
