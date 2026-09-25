const fs = require('fs');
let code = fs.readFileSync('src/components/app-shell.tsx', 'utf8');

const regex = /className=\"fixed end-4 sm:end-6 lg:end-auto lg:start-\[280px\] top-16 z-\[100\] mt-2 w-\[min\(92vw,400px\)\] overflow-hidden rounded-2xl border border-white\/10 bg-\[#17171f\]\/95 shadow-2xl shadow-black\/60 backdrop-blur-xl\"/g;

const newClass = 'className="fixed end-4 sm:end-6 lg:end-auto lg:start-[280px] top-16 z-[999] mt-2 w-[min(92vw,400px)] overflow-hidden rounded-2xl border border-white/20 bg-[#0d0d12] shadow-[0_0_40px_rgba(0,0,0,0.8)]"';

if (code.match(regex)) {
  code = code.replace(regex, newClass);
  fs.writeFileSync('src/components/app-shell.tsx', code, 'utf8');
  console.log("Success");
} else {
  console.log("Not found");
}
