const fs = require('fs');
let code = fs.readFileSync('src/components/landing/footer.tsx', 'utf8');

code = code.replace(
  'import { BrainMark } from "@/components/landing/navbar";',
  'import { BrainMark } from "@/components/logo";'
);

fs.writeFileSync('src/components/landing/footer.tsx', code, 'utf8');
console.log('Fixed footer');
