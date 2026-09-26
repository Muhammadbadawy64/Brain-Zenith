const fs = require('fs');

let code = fs.readFileSync('src/app/profile/page.tsx', 'utf8');

// Add "sections" tab
const tTabs = `    { key: "account" as const, label: "الحساب", icon: ShieldCheck },
    { key: "data" as const, label: "البيانات", icon: Download },
  ];`;
const rTabs = `    { key: "account" as const, label: "الحساب", icon: ShieldCheck },
    { key: "features" as const, label: "الأقسام", icon: LayoutDashboard },
    { key: "data" as const, label: "البيانات", icon: Download },
  ];`;
code = code.replace(tTabs, rTabs);

// Add "features" type to tab state
const tState = `const [tab, setTab] = useState<"profile" | "account" | "data">("profile");`;
const rState = `const [tab, setTab] = useState<"profile" | "account" | "features" | "data">("profile");`;
code = code.replace(tState, rState);

// Add Features Tab Content before Data Tab
const tData = `      {/* Data Tab */}`;

const featuresContent = `      {/* Features Tab */}
      {tab === "features" && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col gap-4"
        >
          <GlassCard className="flex flex-col gap-4">
            <div className="flex items-center gap-2">
              <span className="grid size-8 place-items-center rounded-lg bg-sky-500/15 text-sky-300">
                <LayoutDashboard className="size-4" />
              </span>
              <div>
                <div className="font-black">الأقسام والميزات</div>
                <div className="text-[0.65rem] text-zinc-400">عطل أي قسم مش محتاجه حالياً عشان تقلل التشتت وتركز، وتقدر تفعله تاني في أي وقت.</div>
              </div>
            </div>
            <div className="h-px bg-white/5" />
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                { id: "compass", name: "البوصلة", desc: "خطة تركيزك", icon: Compass },
                { id: "passion", name: "محرك الشغف", desc: "اكتشاف اهتماماتك", icon: Flame },
                { id: "incubator", name: "الحضانة", desc: "تنمية أفكارك", icon: Flower2 },
                { id: "experiments", name: "المعمل", desc: "تجارب ومشاريع", icon: FlaskConical },
                { id: "message", name: "الرسالة", desc: "جدار الأدلة والرسالة", icon: Wand2 },
                { id: "problems", name: "بنك المشاكل", desc: "مشاكل وحلول", icon: Puzzle },
                { id: "goals", name: "الأهداف", desc: "أهدافك وتتبعها", icon: Target },
                { id: "skills", name: "المهارات", desc: "تطور مهاراتك", icon: TrendingUp },
                { id: "persona", name: "البيرسونا", desc: "نسختك الحالية والمستهدفة", icon: Sparkles },
                { id: "values", name: "القيم", desc: "مبادئك وقيمك", icon: Gem },
                { id: "wheel", name: "عجلة الحياة", desc: "تقييم أدوارك", icon: CircleDot },
                { id: "review", name: "المراجعة الأسبوعية", desc: "تصفية ذهنك أسبوعياً", icon: Radar },
                { id: "journal", name: "اليومية", desc: "تأملاتك اليومية", icon: BookText },
                { id: "studio", name: "استوديو البراند", desc: "هويتك البصرية", icon: Clapperboard },
                { id: "library", name: "المكتبة", desc: "محتواك ومصادرك", icon: BookOpen },
                { id: "books", name: "قائمة القراءة", desc: "الكتب اللي قرأتها", icon: BookMarked },
              ].map((sec) => {
                const isEnabled = state.settings?.sections?.[sec.id] !== false;
                return (
                  <div key={sec.id} className="flex items-center justify-between gap-3 rounded-xl border border-white/5 bg-white/[0.02] p-3 transition-colors hover:bg-white/[0.04]">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className={cn("grid size-8 shrink-0 place-items-center rounded-lg bg-white/5 transition-colors", isEnabled ? "text-violet-300" : "text-zinc-500")}>
                        <sec.icon className="size-3.5" />
                      </span>
                      <div className="min-w-0">
                        <div className={cn("text-sm font-bold transition-colors", isEnabled ? "text-zinc-200" : "text-zinc-500")}>{sec.name}</div>
                        <div className="text-xs text-zinc-500">{sec.desc}</div>
                      </div>
                    </div>
                    <Switch
                      checked={isEnabled}
                      onCheckedChange={(v) => {
                        const current = state.settings?.sections || {};
                        actions.setSettings({ sections: { ...current, [sec.id]: !!v } });
                      }}
                    />
                  </div>
                );
              })}
            </div>
          </GlassCard>
        </motion.div>
      )}

      {/* Data Tab */}`;

code = code.replace(tData, featuresContent);

// Need to import missing icons from lucide-react
const tIcons = `  type LucideIcon,
} from "lucide-react";`;
const rIcons = `  type LucideIcon,
  LayoutDashboard,
  Compass,
  Flower2,
  FlaskConical,
  Wand2,
  TrendingUp,
  Gem,
  CircleDot,
  Radar,
  BookText,
  Clapperboard,
  BookMarked,
} from "lucide-react";`;
code = code.replace(tIcons, rIcons);

fs.writeFileSync('src/app/profile/page.tsx', code, 'utf8');
console.log('SUCCESS');
