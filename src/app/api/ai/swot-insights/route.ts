import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const { strengths = [], weaknesses = [], opportunities = [], threats = [] } = await req.json();

    if (
      strengths.length === 0 &&
      weaknesses.length === 0 &&
      opportunities.length === 0 &&
      threats.length === 0
    ) {
      return NextResponse.json(
        { error: "يرجى إضافة بعض النقاط في تحليل SWOT أولاً لتوليد الرؤى الاستراتيجية." },
        { status: 400 }
      );
    }

    const firstS = strengths[0] || "نقاط قوتك الشخصية";
    const firstW = weaknesses[0] || "النقاط التي تحتاج لتطوير";
    const firstO = opportunities[0] || "الفرص الواعدة المتاحة";
    const firstT = threats[0] || "التحديات المحتملة";

    const fallbackResponse = {
      goldenFocus: `استثمر قوتك في «${firstS}» لاقتناص فرصة «${firstO}» وحوّلها لمشروع أو عادة أسبوعية تركز عليها أولاً.`,
      blindspotAlert: `انتبه لنقطة الضعف «${firstW}» حتى لا تتفاقم مع تحدي «${firstT}» — خصص خطوة وقائية صغيرة لتحييدها.`,
      strategicActions: [
        {
          title: `استغلال: ${firstS}`,
          description: `وظّف هذه الميزة اليومية كرافعة رئيسية في مشاريعك الحالية.`,
          type: "goal" as const,
        },
        {
          title: `تطوير ومواجهة: ${firstW}`,
          description: `حوّل نقطة الضعف هذه إلى مهارة قيد التعلم المستمر أو مهمة يومية مصغرة.`,
          type: "skill" as const,
        },
        {
          title: `اقتناص: ${firstO}`,
          description: `ضع خطوة ملموسة هذا الأسبوع لاختبار هذه الفرصة في المعمل أو الحضانة.`,
          type: "goal" as const,
        },
      ],
      encouragement: "التوازن الذكي لا يعني خلو حياتك من نقاط الضعف، بل معرفتها بدقة واستغلال قوتك بذكاء!",
    };

    const apiKey = process.env.OPENAI_API_KEY || process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(fallbackResponse);
    }

    const systemPrompt = `أنت مستشار استراتيجي بارع في التخطيط الشخصي ونمو متعددي الشغف.
مهمتك تحليل مصفوفة SWOT للمستخدم (نقاط القوة، الضعف، الفرص، التهديدات) وتوليد رؤى استراتيجية عملية مركزة ومحفزة.

يجب أن ترجع JSON صالح فقط بالشكل التالي دون أي نصوص إضافية:
{
  "goldenFocus": "التركيز الذهبي لهذا الأسبوع (جملة قوية تجمع أفضل نقطة قوة مع أبرز فرصة)",
  "blindspotAlert": "منطقة الحذر الأساسية (جملة تنبيهية ذكية توضح كيف نحيّد أثر نقطة ضعف أمام تهديد محتمل)",
  "strategicActions": [
    {
      "title": "عنوان الإجراء العملي",
      "description": "شرح عملي وموجز لما يجب فعله",
      "type": "goal"
    },
    {
      "title": "عنوان مهارة مستهدفة للتعلم",
      "description": "شرح لمهارة تعالج نقطة ضعف أو تدعم فرصة",
      "type": "skill"
    },
    {
      "title": "عنوان فرصة للاقتناص",
      "description": "خطوة عملية لاختبار فرصة",
      "type": "goal"
    }
  ],
  "encouragement": "كلمة تشجيعية استراتيجية مخصصة ومحفزة من سطر واحد"
}`;

    const userPrompt = `تحليل SWOT الخاص بي:
- نقاط القوة (Strengths):
${strengths.map((s: string, i: number) => `  ${i + 1}. ${s}`).join("\n") || "  (لا توجد بعد)"}

- نقاط الضعف (Weaknesses):
${weaknesses.map((w: string, i: number) => `  ${i + 1}. ${w}`).join("\n") || "  (لا توجد بعد)"}

- الفرص (Opportunities):
${opportunities.map((o: string, i: number) => `  ${i + 1}. ${o}`).join("\n") || "  (لا توجد بعد)"}

- التهديدات (Threats):
${threats.map((t: string, i: number) => `  ${i + 1}. ${t}`).join("\n") || "  (لا توجد بعد)"}

قم بتحليل هذه البيانات واستخرج الرؤى في شكل JSON فقط.`;

    if (process.env.GEMINI_API_KEY) {
      const modelsToTry = ["gemini-2.5-flash", "gemini-2.0-flash", "gemini-1.5-flash", "gemini-flash-lite-latest"];
      for (const model of modelsToTry) {
        try {
          const res = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                contents: [{ parts: [{ text: systemPrompt + "\n\n" + userPrompt }] }],
                generationConfig: { responseMimeType: "application/json" },
              }),
            }
          );
          const data = await res.json();
          if (data.candidates?.[0]?.content?.parts?.[0]?.text) {
            const raw = data.candidates[0].content.parts[0].text;
            const parsed = JSON.parse(raw);
            return NextResponse.json(parsed);
          }
        } catch {
          /* try next model */
        }
      }
    } else if (process.env.OPENAI_API_KEY) {
      try {
        const res = await fetch("https://api.openai.com/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            model: "gpt-4o-mini",
            messages: [
              { role: "system", content: systemPrompt },
              { role: "user", content: userPrompt },
            ],
            response_format: { type: "json_object" },
          }),
        });
        const data = await res.json();
        const raw = data.choices?.[0]?.message?.content;
        if (raw) {
          const parsed = JSON.parse(raw);
          return NextResponse.json(parsed);
        }
      } catch {
        /* fallback */
      }
    }

    return NextResponse.json(fallbackResponse);
  } catch (err: unknown) {
    console.error("SWOT insights error:", err);
    return NextResponse.json(
      { error: "حدث خطأ أثناء معالجة تحليل SWOT" },
      { status: 500 }
    );
  }
}
