const fs = require('fs');

const path = 'src/components/app-shell.tsx';
let content = fs.readFileSync(path, 'utf8');

const target = `export function ShellRouter({ children }: { children: React.ReactNode }) {
  const { user, pending } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  const isPublic = PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(p + "/"));
  const isApp =
    !isPublic && APP_PATHS.some((p) => pathname === p || pathname.startsWith(p + "/"));
  const isOnboarding = pathname.startsWith("/onboarding");

  if (pending) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#0D0D12]">
        <div className="grid size-14 animate-pulse-glow place-items-center rounded-2xl bg-brain-gradient text-white shadow-[0_10px_30px_-8px_rgba(217,70,239,0.8)]">
          <BrainCircuit className="size-7" />
        </div>
      </div>
    );
  }

  if (isOnboarding) {
    if (!user) {
      router.replace("/login?next=%2Fonboarding");
      return null;
    }
    return <>{children}</>;
  }

  if (isApp) {
    if (!user) {
      router.replace(\`/login?next=\${encodeURIComponent(pathname)}\`);
      return null;
    }
    if (!user.onboardingCompleted) {
      router.replace("/onboarding");
      return null;
    }
    return <AppShell>{children}</AppShell>;
  }

  // Landing, auth pages, privacy/terms.
  return <>{children}</>;
}`;

const replacement = `export function ShellRouter({ children }: { children: React.ReactNode }) {
  const { user, pending } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  const isPublic = PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(p + "/"));
  const isApp =
    !isPublic && APP_PATHS.some((p) => pathname === p || pathname.startsWith(p + "/"));
  const isOnboarding = pathname.startsWith("/onboarding");

  useEffect(() => {
    if (pending) return;
    if (isOnboarding && !user) {
      router.replace("/login?next=%2Fonboarding");
    } else if (isApp && !user) {
      router.replace(\`/login?next=\${encodeURIComponent(pathname)}\`);
    } else if (isApp && user && !user.onboardingCompleted) {
      router.replace("/onboarding");
    }
  }, [pending, user, isApp, isOnboarding, pathname, router]);

  if (pending) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#0D0D12]">
        <div className="grid size-14 animate-pulse-glow place-items-center rounded-2xl bg-brain-gradient text-white shadow-[0_10px_30px_-8px_rgba(217,70,239,0.8)]">
          <BrainCircuit className="size-7" />
        </div>
      </div>
    );
  }

  if (isOnboarding) {
    if (!user) return null;
    return <>{children}</>;
  }

  if (isApp) {
    if (!user || !user.onboardingCompleted) return null;
    return <AppShell>{children}</AppShell>;
  }

  // Landing, auth pages, privacy/terms.
  return <>{children}</>;
}`;

// Normalize line endings to avoid \r\n vs \n issues
const normalize = s => s.replace(/\r\n/g, '\n').trim();

content = normalize(content);
const targetNorm = normalize(target);
const replNorm = normalize(replacement);

if (content.includes(targetNorm)) {
  content = content.replace(targetNorm, replNorm);
  fs.writeFileSync(path, content, 'utf8');
  console.log("Success");
} else {
  console.log("Could not find target string.");
}
