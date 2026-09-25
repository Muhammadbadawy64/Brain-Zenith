const fs = require('fs');
let code = fs.readFileSync('src/components/app-shell.tsx', 'utf8');

const regexAside = /\"sticky top-0 hidden h-dvh shrink-0 flex-col/g;
if (code.match(regexAside)) {
  code = code.replace(regexAside, '"sticky top-0 z-50 hidden h-dvh shrink-0 flex-col');
  fs.writeFileSync('src/components/app-shell.tsx', code, 'utf8');
  console.log('Fixed aside z-index');
} else {
  console.log('Not found');
}
