const fs = require('fs');
let code = fs.readFileSync('src/components/auth-shell.tsx', 'utf8');

code = code.replace(
  'import { cn } from "@/lib/utils";',
  'import { cn } from "@/lib/utils";\nimport { BrainMark } from "@/components/logo";'
);

const logoRegex = /<div className="grid size-9 place-items-center rounded-xl bg-brain-gradient text-white shadow-\[0_6px_18px_-6px_rgba\(217,70,239,0\.8\)\]">\s*<BrainCircuit className="size-5" \/>\s*<\/div>/;

code = code.replace(logoRegex, '<BrainMark />');

fs.writeFileSync('src/components/auth-shell.tsx', code, 'utf8');
console.log('Fixed AuthLogo');
