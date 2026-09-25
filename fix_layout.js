const fs = require('fs');
let code = fs.readFileSync('src/app/layout.tsx', 'utf8');

const replacement = `export const metadata: Metadata = {
  title: "Brain Zenith — نظام تشغيل شغفك",
  description:
    "نظام شخصي للمتعدد الشغف: يساعدك تكتشف تقاطع اهتماماتك، تحوّل مشاكلك لرسالة، وتبني شخصيتك خطوة بخطوة.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Brain Zenith",
  },
};`;

code = code.replace(/export const metadata: Metadata = \{[\s\S]*?\};/, replacement);
fs.writeFileSync('src/app/layout.tsx', code, 'utf8');
console.log('Fixed metadata');
