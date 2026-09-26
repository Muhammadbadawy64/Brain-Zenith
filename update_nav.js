const fs = require('fs');

let code = fs.readFileSync('src/components/app-shell.tsx', 'utf8');

const regex = /function NavLinks\(\{ collapsed = false, onNavigate \}: \{ collapsed\?: boolean; onNavigate\?: \(\) => void \}\) \{\s*const pathname = usePathname\(\);\s*return \(\s*<nav className="flex flex-col gap-5">\s*\{NAV_GROUPS\.map\(\(group\) => \(/;

const r = `function NavLinks({ collapsed = false, onNavigate }: { collapsed?: boolean; onNavigate?: () => void }) {
  const pathname = usePathname();
  const { state } = useBrain();

  const isEnabled = (href: string) => {
    const key = href.slice(1);
    if (!state.settings?.sections) return true;
    if (state.settings.sections[key] === false) return false;
    return true;
  };

  const visibleGroups = NAV_GROUPS.map(g => ({
    ...g,
    items: g.items.filter(i => isEnabled(i.href) || i.href === '/app' || i.href === '/profile')
  })).filter(g => g.items.length > 0);

  return (
    <nav className="flex flex-col gap-5">
      {visibleGroups.map((group) => (`

if (regex.test(code)) {
  code = code.replace(regex, r);
  
  const mRegex = /\{MOBILE_PRIMARY\.map\(\(item\) => \{/g;
  const mr = `{MOBILE_PRIMARY.filter(i => isEnabled(i.href) || i.href === '/app' || i.href === '/profile').map((item) => {`
  code = code.replace(mRegex, mr);
  
  fs.writeFileSync('src/components/app-shell.tsx', code, 'utf8');
  console.log('SUCCESS');
} else {
  console.log('NOT FOUND');
}
