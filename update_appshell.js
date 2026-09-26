const fs = require('fs');

let code = fs.readFileSync('src/components/app-shell.tsx', 'utf8');

const targetAppShell = `export function AppShell({ children }: { children: React.ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();`;

const replacementAppShell = `export function AppShell({ children }: { children: React.ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();
  const { state } = useBrain();

  const isEnabled = (href: string) => {
    const key = href.slice(1);
    if (!state.settings?.sections) return true;
    if (state.settings.sections[key] === false) return false;
    return true;
  };`;

if (code.includes(targetAppShell)) {
  code = code.replace(targetAppShell, replacementAppShell);
  fs.writeFileSync('src/components/app-shell.tsx', code, 'utf8');
  console.log('SUCCESS appshell');
} else {
  console.log('NOT FOUND appshell');
}
