# Brain Zenith — نظام تشغيل الدماغ

تطبيق ويب شخصي (RTL، عربي أولًا) لصاحب الشخصية التعددية المواهب: **محرك الشغف، بنك المشاكل، تطور الهوية، نظام الأهداف، مهارات مستدامة، الاستوديو، الرسالة، المكتبة، والمراجعة الأسبوعية** — كلها على نظام واحد بيحوّل التعدد من تشتيت إلى بوصلة.

تقنية: **Next.js 16 (App Router) + TypeScript + Tailwind v4 + shadcn/ui (base-ui) + Framer Motion**.

## Quick Start

```bash
npm install
npm run dev
```

افتح http://localhost:3000 — هتدخل مباشرة في Onboarding (٤ خطوات) يزرع لك أول بيانات.

```bash
npm run build    # build + typecheck
npm run lint     # eslint
npm run start    # تشغيل البناء
```

## بنية المشروع

```
src/
├─ app/
│  ├─ page.tsx                 # لوحة التحكم (المركز)
│  ├─ onboarding/              # إعداد الدخول
│  ├─ passion/ + passion/[id]  # محرك الشغف + صفحة اهتمام
│  ├─ problems/                # بنك المشاكل (Kanban + حلول)
│  ├─ persona/                 # تطور الهوية + خارطة التحول
│  ├─ goals/                   # الأهداف + العادات + Heatmap
│  ├─ skills/                  # المهارات المستدامة
│  ├─ studio/                  # الاستوديو (بيبلاين محتوى + تقويم)
│  ├─ message/                 # الرسالة (صياغة + ركايز + جدار الأدلة)
│  ├─ library/                 # الملاحظات المرتبطة
│  └─ review/                  # المراجعة الأسبوعية
├─ components/
│  ├─ store.tsx                # BrainProvider + useBrain()
│  ├─ app-shell.tsx            # القشرة (سايدبار + موبايل) + ShellRouter
│  ├─ ui-extras.tsx            # GlassCard, StatCard, Sparkline, ProgressRing, TagInput…
│  ├─ interest-map.tsx, heatmap.tsx, confirm.tsx
│  └─ ui/                      # مكونات shadcn
└─ lib/
   ├─ types.ts                 # نموذج البيانات (مصدر الحقيقة)
   ├─ db.ts                    # localStorage + مساعدة التواريخ + كتالوج الاهتمامات
   ├─ actions.ts               # كل الوظائف النقية (mutators)
   └─ derive.ts                # الحسابات: and-score، التقاطعات، فجوات الهوية، أفكار محتوى
```

## نموذج البيانات (حتى متين تكتب زرار جديد)

كل شيء بيتربط ببعضه — خريطة العلاقات:

```
الاهتمامات (Interest)
   ├─ relatedSkillIds   ⇄  المهارات (Skill: name/type/level/proof)
   └─ relatedProblemIds ⇄  المشاكل (Problem: active/solving/solved + حلول)
                              └─ (مشاكل محلولة) ⇢ تولّد أفكار محتوى + أدلة للرسالة

الرسالة (Message)
   ├─ draft + refinedDraft + history[]      (نسخ سبق)
   ├─ pillars[]                            (فصول الرسالة)
   └─ evidenceProblemIds/Content/Skill     (جدار الأدلة)

الأهداف (Goal) → milestones[] + checkins[] مع WeekHeatmap
الملاحظات (Note) → tags + interestIds + problemIds + skillIds
المراجعات (WeeklyReview) → wins/struggles/lessons/selfDiscovery/nextWeekFocus
الخط الزمني للهوية (identityTimeline) → أحداث auto/manual
```

القاعدة الفعلية: **كل شغف = اصطفاء، كل مشكلة محلولة = دليل، كل مهارة = أصل، كل ركيزة = فصل رسالة.** لو حابب تضيف كيان جديد: ابدأ بـ `types.ts`، ثم `db.ts` (فاضيbrain + الكتالوج)، ثم `actions.ts` (mutator نقي)، وجرّفه في `derive.ts` لو محتاج حساب، واعمله زرار في store تلقائيًا.

## ثابتات التصميم

- الوضع: `dir="rtl"` على `<html>` + خطا **Tajawal** (للعربي) و**Inter** (لللاتيني) عبر `next/font`.
- الثيم: خلفية `#0D0D12`، تدرج `#8B5CF6 → #D946EF` (violet→fuchsia)، لون مبذول amber `#FBBF24`، زجاج `glass card-hover`.
- كل أيقونة اتجاهية تحتاج `rtl:-scale-x-100` لتعمل بشكل صحيح.
- `BrainProvider` يرجع `null` حتى تنزّل localStorage — بمنع أي mismatch.
- الـ store يغلف actions تلقائيًا: `actions.<اسم>(...args)` **بتحذف معلمة state** وترجع `id` عند الـ create.

## بياناتك

تخزين محلي عبر `localStorage` تحت المفتاح `brainos.db.v1` (schema versioned عبر `STORAGE_VERSION`). في `lib/db.ts` في `migrate` — أي تغيير في الشكل بيزاد إصدار ويحول البيانات القديمة.

## Roadmap للتوسعة

- **Sync حقيقي**: استبدال `saveBrain` بكول أبسالي Supabase/Firebase data-layer بنفس الواجهة (انظر DECISIONS.md).
- **ذكاء**: فحص المعلومات غير المترابطة (Orphan detector) + اقتراح تجسير حقيقي (Cross-Context Engine).
- **محمد رضا** — بعد رسالة مضبوطة: توليد محتوى تلقائي من جدار الأدلة.