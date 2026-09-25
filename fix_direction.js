const fs = require('fs');
let code = fs.readFileSync('src/app/layout.tsx', 'utf8');

if (!code.includes('DirectionProvider')) {
  code = code.replace(
    'import "./globals.css";',
    'import { DirectionProvider } from "@base-ui/react/direction-provider";\nimport "./globals.css";'
  );
  code = code.replace(
    '<AuthProvider>',
    '<DirectionProvider dir="rtl">\n        <AuthProvider>'
  );
  code = code.replace(
    '</AuthProvider>',
    '</AuthProvider>\n        </DirectionProvider>'
  );
  fs.writeFileSync('src/app/layout.tsx', code, 'utf8');
  console.log('Added DirectionProvider');
}
