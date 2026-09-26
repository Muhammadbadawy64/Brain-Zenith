const fs = require('fs');

let code = fs.readFileSync('src/components/app-shell.tsx', 'utf8');

const regex = /export function AppShell\(\{ children \}: \{ children: React\.ReactNode \}\) \{\s*const \[menuOpen, setMenuOpen\] = useState\(false\);\s*const pathname = usePathname\(\);/;

const r = `export function AppShell({ children }: { children: React.ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();
  const { state } = useBrain();

  const isEnabled = (href: string) => {
    const key = href.slice(1);
    if (!state.settings?.sections) return true;
    if (state.settings.sections[key] === false) return false;
    return true;
  };`;

if (regex.test(code)) {
  code = code.replace(regex, r);
  fs.writeFileSync('src/components/app-shell.tsx', code, 'utf8');
  console.log('AppShell fixed');
} else {
  console.log('Regex did not match');
}
