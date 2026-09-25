const fs = require('fs');
let code = fs.readFileSync('src/components/app-shell.tsx', 'utf8');

code = code.replace(
  'import { cn } from "@/lib/utils";',
  'import { cn } from "@/lib/utils";\nimport { BrainMark } from "@/components/logo";'
);

const logoRegex = /function Logo\(\{ href = "\/", collapsed = false \}: \{ href\?: string; collapsed\?: boolean \}\) \{\s*return \(\s*<Link href=\{href\} className=\{cn\("flex items-center gap-2\.5", collapsed && "justify-center"\)\}>\s*<div className="grid size-9 shrink-0 place-items-center rounded-xl bg-brain-gradient text-white shadow-\[0_6px_18px_-6px_rgba\(217,70,239,0\.8\)\]">\s*<BrainCircuit className="size-5" \/>\s*<\/div>/;

const replacement = `function Logo({ href = "/", collapsed = false }: { href?: string; collapsed?: boolean }) {
  return (
    <Link href={href} className={cn("flex items-center gap-2.5", collapsed && "justify-center")}>
      <BrainMark />`;

code = code.replace(logoRegex, replacement);
fs.writeFileSync('src/components/app-shell.tsx', code, 'utf8');
