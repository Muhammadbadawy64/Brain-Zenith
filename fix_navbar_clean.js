const fs = require('fs');
let code = fs.readFileSync('src/components/landing/navbar.tsx', 'utf8');

// Replace all occurrences of BrainMark until LandingNavbar
code = code.replace(/export function BrainMark\([\s\S]*?export function LandingNavbar/g, 'export function LandingNavbar');

fs.writeFileSync('src/components/landing/navbar.tsx', code, 'utf8');
console.log('Cleaned up navbar completely');
