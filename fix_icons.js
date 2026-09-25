const fs = require('fs');
let code = fs.readFileSync('src/components/app-shell.tsx', 'utf8');

code = code.replace(
  /<div className=\{cn\(\"space-y-0\.5\", collapsed && \"flex flex-col items-center gap-1\"\)\}>/g, 
  '<div className={cn(\"space-y-0.5\", collapsed && \"flex flex-col items-center gap-2\")}>'
);

code = code.replace(
  /collapsed && \"justify-center px-0\",/g, 
  'collapsed && \"size-10 justify-center p-0\",'
);

// also let's make the aside w-20 again or keep w-24? w-20 is 80px which is good if the icon is 40px (size-10).
code = code.replace(
  /collapsed \? \"w-24\" : \"w-64\"/g, 
  'collapsed ? \"w-[88px]\" : \"w-64\"'
);

fs.writeFileSync('src/components/app-shell.tsx', code, 'utf8');
console.log('Fixed icon squishing');
