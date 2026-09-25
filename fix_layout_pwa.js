const fs = require('fs');
let code = fs.readFileSync('src/app/layout.tsx', 'utf8');

code = code.replace(
  'import { ShellRouter } from "@/components/app-shell";', 
  'import { ShellRouter } from "@/components/app-shell";\nimport { PWARegister } from "@/components/pwa-register";'
);

code = code.replace(
  '<ShellRouter>{children}</ShellRouter>', 
  '<PWARegister />\n            <ShellRouter>{children}</ShellRouter>'
);

fs.writeFileSync('src/app/layout.tsx', code, 'utf8');
console.log('Added PWA register to layout');
