const fs = require('fs');
const path = 'src/components/app-shell.tsx';
let content = fs.readFileSync(path, 'utf8');

// 1. Fix bottom nav
const navTarget = `<nav className="fixed inset-x-0 bottom-0 z-40 border-t border-white/5 bg-[#0d0d12]/85 backdrop-blur-xl lg:hidden">
            <div className="flex overflow-x-auto no-scrollbar">
              {MOBILE_PRIMARY.filter(i => isEnabled(i.href) || i.href === '/app' || i.href === '/profile').map((item) => {
const active = isAppRoot(item.href)
          ? pathname.startsWith(item.href)
          : pathname.startsWith(item.href);
        const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "flex min-w-16 flex-1 flex-col items-center gap-1 px-2 py-2 text-[0.6rem] font-bold transition",
                      active ? "text-fuchsia-300" : "text-zinc-500"
                    )}
                  >
                    <span
                      className={cn(
                        "grid size-8 place-items-center rounded-lg transition",
                        active && "bg-brain-gradient/25 ring-1 ring-fuchsia-400/30"
                      )}
                    >
                      <Icon className="size-4" />
                    </span>
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </nav>`;

const navReplacement = `<nav className="fixed inset-x-0 bottom-0 z-40 border-t border-white/5 bg-[#0d0d12]/85 backdrop-blur-xl lg:hidden">
            <div className="flex overflow-x-auto no-scrollbar">
              {(() => {
                let items = MOBILE_PRIMARY.filter(i => isEnabled(i.href) || i.href === '/app' || i.href === '/profile');
                let currentItem = null;
                for (const g of NAV_GROUPS) {
                  for (const i of g.items) {
                    const isActive = isAppRoot(i.href) ? pathname === i.href : pathname.startsWith(i.href);
                    if (isActive) {
                      currentItem = i;
                      break;
                    }
                  }
                  if (currentItem) break;
                }
                if (currentItem && !items.some(i => i.href === currentItem.href)) {
                  if (items.length >= 5) items.pop();
                  let shortLabel = currentItem.label;
                  if (shortLabel.includes("(")) shortLabel = shortLabel.split("(")[0].trim();
                  else if (shortLabel.split(" ").length > 1) shortLabel = shortLabel.split(" ")[0];
                  
                  items.push({
                    href: currentItem.href,
                    label: shortLabel,
                    icon: currentItem.icon,
                  });
                }
                return items;
              })().map((item) => {
                const active = isAppRoot(item.href) ? pathname === item.href : pathname.startsWith(item.href);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "flex min-w-16 flex-1 flex-col items-center gap-1 px-2 py-2 text-[0.6rem] font-bold transition",
                      active ? "text-fuchsia-300" : "text-zinc-500"
                    )}
                  >
                    <span
                      className={cn(
                        "grid size-8 place-items-center rounded-lg transition",
                        active && "bg-brain-gradient/25 ring-1 ring-fuchsia-400/30"
                      )}
                    >
                      <Icon className="size-4" />
                    </span>
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </nav>`;

// 2. Fix dialog scroll
const dialogTarget = `<DialogContent className="top-4 max-w-sm translate-y-0" showCloseButton={false}>
              <DialogTitle className="sr-only">قائمة التنقل</DialogTitle>
              <div className="flex items-center justify-between">
                <Logo />
                <button
                  onClick={() => setMenuOpen(false)}
                  aria-label="إغلاق"
                  className="grid size-8 place-items-center rounded-lg text-zinc-400 hover:bg-white/5"
                >
                  <X className="size-4" />
                </button>
              </div>
              <div className="mt-4 overflow-y-auto">
                <NavLinks onNavigate={() => setMenuOpen(false)} />
              </div>
              <div className="mt-5">
                <ClarityMeter />
              </div>
              <div className="mt-3">
                <UserMenu />
              </div>
            </DialogContent>`;

const dialogReplacement = `<DialogContent className="top-4 bottom-4 flex max-h-[90dvh] max-w-sm translate-y-0 flex-col p-4" showCloseButton={false}>
              <DialogTitle className="sr-only">قائمة التنقل</DialogTitle>
              <div className="flex shrink-0 items-center justify-between pb-2">
                <Logo />
                <button
                  onClick={() => setMenuOpen(false)}
                  aria-label="إغلاق"
                  className="grid size-8 place-items-center rounded-lg text-zinc-400 hover:bg-white/5"
                >
                  <X className="size-4" />
                </button>
              </div>
              <div className="mt-2 flex-1 overflow-y-auto pr-1 thin-scrollbar">
                <NavLinks onNavigate={() => setMenuOpen(false)} />
              </div>
              <div className="mt-4 shrink-0 space-y-3 border-t border-white/5 pt-4">
                <ClarityMeter />
                <UserMenu />
              </div>
            </DialogContent>`;

const normalize = s => s.replace(/\r\n/g, '\n').trim();
content = normalize(content);

let c = content;
if (c.includes(normalize(navTarget))) {
  c = c.replace(normalize(navTarget), normalize(navReplacement));
} else {
  console.log("Nav target not found.");
}

if (c.includes(normalize(dialogTarget))) {
  c = c.replace(normalize(dialogTarget), normalize(dialogReplacement));
} else {
  console.log("Dialog target not found.");
}

fs.writeFileSync(path, c, 'utf8');
console.log("Done");
