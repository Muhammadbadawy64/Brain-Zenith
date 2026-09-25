const fs = require('fs');
let code = fs.readFileSync('src/components/landing/navbar.tsx', 'utf8');

const target = `export function BrainMark({ className }: { className?: string }) {
  const reduced = useReducedMotion();
  return (
    <span
      className={cn("grid size-9 place-items-center rounded-xl bg-brain-gradient text-white shadow-[0_6px_18px_-6px_rgba(217,70,239,0.8)]", className)}
      aria-hidden
    >
      <svg viewBox="0 0 24 24" className="size-5">
        <motion.path
          d="M3 12 C7 6, 10 18, 14 12 S21 12 21 12"
          fill="none"
          stroke="white"
          strokeWidth="1.8"
          strokeLinecap="round"
          initial={{ pathLength: reduced ? 1 : 0, opacity: reduced ? 1 : 0.4 }}
          animate={{ pathLength: [0, 1, 1, 0] }}
          transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
        />
        <circle cx="14" cy="12" r="2" fill="#fbbf24" />
      </svg>
    </span>
  );
}`;

code = code.replace(target, '');
fs.writeFileSync('src/components/landing/navbar.tsx', code, 'utf8');
console.log('Fixed navbar logo duplicate');
