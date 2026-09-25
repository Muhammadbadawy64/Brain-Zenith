const fs = require('fs');
let code = fs.readFileSync('src/components/landing/navbar.tsx', 'utf8');

code = code.replace(
  'import { cn } from "@/lib/utils";',
  'import { cn } from "@/lib/utils";\nimport { BrainMark } from "@/components/logo";'
);

const logoRegex = /export function BrainMark\([\s\S]*?\}\n\}/;

code = code.replace(logoRegex, '');

fs.writeFileSync('src/components/landing/navbar.tsx', code, 'utf8');
console.log('Fixed navbar');
