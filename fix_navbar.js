const fs = require('fs');
let code = fs.readFileSync('src/components/landing/navbar.tsx', 'utf8');

const regex = /export function BrainMark\([\s\S]*?\}\n\}/;
const replacement = `export function BrainMark({ className }: { className?: string }) {
  return (
    <span
      className={cn("grid size-9 place-items-center rounded-xl bg-brain-gradient text-white shadow-[0_6px_18px_-6px_rgba(217,70,239,0.8)]", className)}
      aria-hidden
    >
      <BrainCircuit className="size-5" />
    </span>
  );
}`;

code = code.replace(regex, replacement);
code = code.replace(/import \{ Menu, X \} from "lucide-react";/, 'import { Menu, X, BrainCircuit } from "lucide-react";');

fs.writeFileSync('src/components/landing/navbar.tsx', code, 'utf8');
console.log('Fixed navbar logo');
