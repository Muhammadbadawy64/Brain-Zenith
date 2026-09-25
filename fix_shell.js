const fs = require('fs');
let code = fs.readFileSync('src/components/app-shell.tsx', 'utf8');

// Fix 1: Add key to Link
code = code.replace(/<Link\s+href=\{item\.href\}\s+onClick=\{onNavigate\}/g, '<Link key={item.href} href={item.href} onClick={onNavigate}');

// Fix 2: Sidebar width (change w-20 to w-24)
code = code.replace(/collapsed \? \"w-20\" : \"w-64\"/g, 'collapsed ? \"w-24\" : \"w-64\"');

fs.writeFileSync('src/components/app-shell.tsx', code, 'utf8');
console.log('Fixed React key error and sidebar width');
