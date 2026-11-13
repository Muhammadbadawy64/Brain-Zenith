import { NextResponse } from "next/server";

interface OverdueTaskInput {
  title: string;
  reason: string;
  note?: string;
}

export async function POST(req: Request) {
  try {
    const {
      weekLabel = "هذا الأسبوع",
      completedScheduleTasks = [],
      scheduleCompletionRate = "",
      topPriorities = [],
      overdueTasks = [] as OverdueTaskInput[],
      journalSnippets = [],
      solvedProblems = [],
      activeProblems = [],
      completedGoals = [],
      publishedContent = [],
      readBooks = [],
    } = await req.json();

    // Generate intelligent default/fallback if offline or API key missing
    const defaultWins: string[] = [];
    if (completedScheduleTasks.length > 0) {
      defaultWins.push(`إنجاز مهام الجدول الأسبوعي (${completedScheduleTasks.slice(0, 3).join("، ")})`);
    }
    if (topPriorities.length > 0) {
      defaultWins.push(`ثبات متميز في الأولويات: ${topPriorities.slice(0, 2).join(" و ")}`);
    }
    if (solvedProblems.length > 0) {
      defaultWins.push(`حل المشاكل: ${solvedProblems.slice(0, 2).join(" و ")}`);
    }
    if (publishedContent.length > 0) {
      defaultWins.push(`نشر محتوى: ${publishedContent.slice(0, 2).join(" و ")}`);
    }
    if (defaultWins.length === 0) {
      defaultWins.push("المحافظة على وتيرة الاستمرار وتوثيق مراجعة الأسبوع");
    }

    const defaultStruggles: string[] = [];
    if (overdueTasks.length > 0) {
      const reasonsMap: Record<string, string> = {
        procrastination: "تسويف وتأجيل",
        low_energy: "انخفاض الطاقة والإرهاق",
        time_underestimated: "سوء تقدير الوقت المطلوب",
        emergency: "ظروف طارئة",
        other: "أسباب أخرى",
      };
      overdueTasks.slice(0, 3).forEach((t: OverdueTaskInput) => {
        const rName = reasonsMap[t.reason] || t.reason;
        defaultStruggles.push(`تعثر في (${t.title}) بسبب: ${rName}`);
      });
    } else if (activeProblems.length > 0) {
      defaultStruggles.push(`مشاكل قيد المعالجة: ${activeProblems.slice(0, 2).join(" و ")}`);
    } else {
      defaultStruggles.push("الموازنة بين ضغوط الدوام وساعات النمو الذاتي");
    }

    const fallbackResponse = {
      coachPerspective: `أسبوع أظهرت فيه التزاماً واضحاً بحصاد ${scheduleCompletionRate || "جيد"}. القوة الحقيقية كانت في استمرارية الأولويات، والنقطة الأهم للتطوير هي حماية طاقتك بعد ساعات العمل وتفادي المهام الكثيفة عند الإرهاق.`,
      suggestedWins: defaultWins,
      suggestedStruggles: defaultStruggles,
      suggestedLessons: [
        "المهام المسائية بعد الدوام تحتاج أن تكون خفيفة ومحددة بوضوح لتفادي التسويف أو الإجهاد.",
        "الاستمرار البسيط اليومي هو الذي يصنع الفارق الحقيقي وليس الحماس المؤقت.",
      ],
      suggestedSelfDiscovery: "طاقتي وتركيزي في أعلى مستوياتهما عندما تكون الخطوة الأولى محددة بدقة دون غموض.",
      suggestedFocus: overdueTasks.length > 0
        ? `تفكيك المهام المتعثرة وتحديد وقت راحة كافٍ بعد الدوام`
        : "البناء على زخم هذا الأسبوع والتركيز على الهدف الأهم",
      moodScore: 4,
    };

    const apiKey = process.env.OPENAI_API_KEY || process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(fallbackResponse);
    }

    const formattedOverdue = overdueTasks.length > 0
      ? overdueTasks.map((t: OverdueTaskInput) => `• ${t.title} (السبب المسجل: ${t.reason}${t.note ? ` - ملاحظة: ${t.note}` : ""})`).join("\n")
      : "لا توجد مهام متعثرة مسجلة";

    const activityContext = `
الأسبوع: ${weekLabel}
معدل إنجاز جدول الأسبوع: ${scheduleCompletionRate || "غير محدد"}
أبرز مهام ودروس الجدول المنجزة:
${completedScheduleTasks.length > 0 ? completedScheduleTasks.join("، ") : "لا توجد"}

أبرز الأولويات المستمرة هذا الأسبوع:
${topPriorities.length > 0 ? topPriorities.join("، ") : "لا توجد"}

المهام التي تعثرت أو سقطت وأسبابها الموثقة:
${formattedOverdue}

تدوينات اليوميات خلال الأسبوع:
${journalSnippets.length > 0 ? journalSnippets.join("\n---\n") : "لا توجد يوميات مسجلة هذا الأسبوع"}

مشاكل تم حلها هذا الأسبوع:
${solvedProblems.length > 0 ? solvedProblems.join(", ") : "لا توجد"}

مشاكل قيد المعالجة حالياً:
${activeProblems.length > 0 ? activeProblems.join(", ") : "لا توجد"}

أهداف تم إنجازها:
${completedGoals.length > 0 ? completedGoals.join(", ") : "لا توجد"}

كتب تم قراءتها أو إنهاؤها:
${readBooks.length > 0 ? readBooks.join(", ") : "لا توجد"}
`;

    const systemPrompt = `أنت مرشد ومستشار استراتيجي موثوق ومحايد مخصص للشخصيات متعددة الشغف (Multi-Passionates).
أمامك بيانات أداء أسبوع المستخدم الحقيقية، بما في ذلك إنجازات الجدول، الأولويات، والمهام التي تعثرت وأسباب تعثرها الموثقة.
مهمتك ليست أن تكتب المراجعة نيابة عنه أو تفرض عليه ما يشعر به، بل أن تقدم "تقييم المستشار الخارجي" الصادق والمباشر والداعم، وتستخلص له اقتراحات ذكية مبنية على الحقائق والأرقام.

المخرجات المطلوبة حصراً كـ JSON صالح بالصيغة التالية فقط:
{
  "coachPerspective": "فقرة دافئة وصادقة ومباشرة (في 3-4 أسطر) تقيم أداء الأسبوع كمرآة استشارية: تشيد بما أنجزه وتلفت انتباهه بذكاء لسبب تعثر المهام وكيفية التعامل معها",
  "suggestedWins": ["انتصار محدد 1", "انتصار 2"],
  "suggestedStruggles": ["عقبة واقعية مبنية على أسباب التعثر 1", "عقبة 2"],
  "suggestedLessons": ["درس استراتيجي عملي مستفاد من أخطاء أو نجاحات هذا الأسبوع 1", "درس 2"],
  "suggestedSelfDiscovery": "ملاحظة ذكية عن نمط طاقته، أسلوبه، أو سلوكه مستخلصة من واقع الأسبوع",
  "suggestedFocus": "البوصلة الذهبية المقترحة للأسبوع القادم بناءً على الثغرة الأهم التي ظهرت",
  "moodScore": 4
}

القواعد:
1. الرد باللغة العربية بأسلوب راقٍ، إنساني، عملي، ومباشر بدون إنشائيات مكررة.
2. استند حصراً على بيانات الأسبوع المرفقة خاصة المهام المنجزة وأسباب التعثر.
3. التقييم moodScore يكون رقماً صحيحاً من 1 إلى 5 حسب واقع الأداء والانتظام.`;

    const modelsToTry = [
      "gemini-3.8-flash",
      "gemini-3.5-flash",
      "gemini-flash-lite-latest",
    ];

    let responseText = "";

    for (const model of modelsToTry) {
      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [
                {
                  role: "user",
                  parts: [{ text: systemPrompt + "\n\n" + activityContext }],
                },
              ],
            }),
          }
        );

        if (!res.ok) {
          const errJson = await res.json().catch(() => ({}));
          throw new Error(errJson.error?.message || "Failed to generate content");
        }

        const data = await res.json();
        responseText = data.candidates?.[0]?.content?.parts?.[0]?.text || "";
        if (responseText) break;
      } catch (err: unknown) {
        console.warn(`Weekly review AI attempt failed with ${model}:`, err instanceof Error ? err.message : String(err));
      }
    }

    if (!responseText) {
      return NextResponse.json(fallbackResponse);
    }

    const cleanJson = responseText
      .replace(/```json\n?/g, "")
      .replace(/```\n?/g, "")
      .trim();

    const result = JSON.parse(cleanJson);
    return NextResponse.json(result);
  } catch (error: unknown) {
    console.error("Weekly Review AI error:", error);
    return NextResponse.json(
      {
        coachPerspective: "أسبوع حافل بالحركة والتجربة. ركّز على ما حققته واستخلص الدرس من المهام المؤجلة للأسبوع القادم.",
        suggestedWins: ["الاستمرار في المتابعة الأسبوعية وتوثيق المسار"],
        suggestedStruggles: ["الموازنة بين المهام اليومية وأوقات الراحة"],
        suggestedLessons: ["تحديد الخطوة الأولى بوضوح يقضي على التسويف فوراً."],
        suggestedSelfDiscovery: "طاقتي تحتاج فترات راحة حقيقية للحفاظ على صفاء الذهن.",
        suggestedFocus: "تحديد مهمة رئيسية واحدة في أيام العمل بدلاً من التشتت",
        moodScore: 4,
      },
      { status: 200 }
    );
  }
}
