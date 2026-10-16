import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const {
      weekLabel = "هذا الأسبوع",
      journalSnippets = [],
      solvedProblems = [],
      activeProblems = [],
      completedGoals = [],
      publishedContent = [],
      readBooks = [],
    } = await req.json();

    // Generate intelligent default/fallback if offline or API key missing
    const defaultWins: string[] = [];
    if (solvedProblems.length > 0) defaultWins.push(`حل المشاكل: ${solvedProblems.slice(0, 2).join(" و ")}`);
    if (completedGoals.length > 0) defaultWins.push(`إنجاز أهداف أسبوعية: ${completedGoals.slice(0, 2).join(" و ")}`);
    if (publishedContent.length > 0) defaultWins.push(`نشر محتوى: ${publishedContent.slice(0, 2).join(" و ")}`);
    if (defaultWins.length === 0) defaultWins.push("الاستمرار في المحاولة وتدوين الملاحظات اليومية");

    const defaultStruggles: string[] = [];
    if (activeProblems.length > 0) defaultStruggles.push(`مشاكل لا تزال بحاجة لحل: ${activeProblems.slice(0, 2).join(" و ")}`);
    else defaultStruggles.push("إدارة الوقت بين الاهتمامات المتعددة");

    const fallbackResponse = {
      summary: `أسبوع حافل بالحركة والنمو في مسارات متعددة. واصلت التركيز وتقدمت في أهدافك رغم التحديات اليومية.`,
      wins: defaultWins,
      struggles: defaultStruggles,
      lessons: ["الاستمرار اليومي البسيط يتراكم ويصنع نتائج أكبر بكثير من الحماس المتقطع."],
      selfDiscovery: "طاقتي وإنتاجيتي ترتفع عندما أركز على مسألة واحدة محددة قبل الانتقال لغيرها.",
      suggestedFocus: solvedProblems.length > 0 ? "البناء على المشاكل التي حُلّت وتحويلها لمحتوى أو مهارة" : "إنهاء أهم مهمة معلقة في أهدافك الحالية",
      moodScore: 4,
    };

    const apiKey = process.env.OPENAI_API_KEY || process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(fallbackResponse);
    }

    const activityContext = `
الأسبوع: ${weekLabel}
تدوينات اليوميات خلال الأسبوع:
${journalSnippets.length > 0 ? journalSnippets.join("\n---\n") : "لا توجد يوميات مسجلة هذا الأسبوع"}

مشاكل تم حلها هذا الأسبوع:
${solvedProblems.length > 0 ? solvedProblems.join(", ") : "لا توجد"}

مشاكل قيد المعالجة حالياً:
${activeProblems.length > 0 ? activeProblems.join(", ") : "لا توجد"}

أهداف تم إنجازها:
${completedGoals.length > 0 ? completedGoals.join(", ") : "لا توجد"}

محتوى تم نشره:
${publishedContent.length > 0 ? publishedContent.join(", ") : "لا يوجد"}

كتب تم قراءتها:
${readBooks.length > 0 ? readBooks.join(", ") : "لا توجد"}
`;

    const systemPrompt = `أنت مرشد استراتيجي وموجه نفسي وإبداعي رفيع المستوى مخصص للشخصيات متعددة الشغف والاهتمامات (Multi-Passionates / Polymaths).
أمامك سجل الأنشطة واليوميات والإنجازات الخاصة بالمستخدم خلال الأسبوع.
مهمتك كتابة «مراجعة أسبوعية ذكية وملهمة» مبنية بدقة على ما فعله وكتبه.

المخرجات المطلوبة حصراً كـ JSON صالح بالصيغة التالية فقط:
{
  "summary": "فقرة دافئة وملهمة ومباشرة في سطرين تلخص طاقة وأداء الأسبوع بصدق",
  "wins": ["انتصار أو إنجاز 1", "انتصار 2", "انتصار 3"],
  "struggles": ["مطب أو تحدي ظهر في اليوميات 1", "تحدي 2"],
  "lessons": ["حكمة أو درس عميق متبلور من أحداث الأسبوع 1", "درس 2"],
  "selfDiscovery": "جملة ذكية تعكس اكتشاف عن طباعه، أوقات طاقته، أو أسلوب تفكيره هذا الأسبوع",
  "suggestedFocus": "التركيز الأوحد والبوصلة الذهبية المقترحة للأسبوع الجديد (The One Thing)",
  "moodScore": 4
}

القواعد:
1. الرد باللغة العربية بأسلوب راقٍ، إنساني، وداعم.
2. لا تضف أي نص أو شرح خارج الـ JSON.
3. التقييم moodScore يكون رقماً صحيحاً من 1 إلى 5 حسب نبرة اليوميات والإنتاج.`;

    const modelsToTry = [
      "gemini-3.8-flash",
      "gemini-3.5-flash",
      "gemini-flash-lite-latest",
    ];

    let responseText = "";
    let lastError = null;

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
      } catch (err: any) {
        lastError = err;
        console.warn(`Weekly review AI attempt failed with ${model}:`, err.message);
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
  } catch (error: any) {
    console.error("Weekly Review AI error:", error);
    return NextResponse.json(
      {
        summary: "أسبوع جديد من التعلم والنمو المستمر.",
        wins: ["الاستمرار في المتابعة الأسبوعية وتوثيق المسار"],
        struggles: ["الموازنة بين المهام اليومية والخطط الكبيرة"],
        lessons: ["التركيز الصغير المتقن أفضل من التشتت في عشرات الاتجاهات"],
        selfDiscovery: "الوضوح الذهني يبدأ بتفريغ الأفكار أولاً بأول.",
        suggestedFocus: "اختيار هدف رئيسي واحد وإتمامه بالكامل قبل البدء في غيره",
        moodScore: 4,
      },
      { status: 200 }
    );
  }
}
