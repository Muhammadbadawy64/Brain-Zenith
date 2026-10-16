import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const { state, focusArea } = await req.json();

    const apiKey = process.env.OPENAI_API_KEY || process.env.GEMINI_API_KEY;

    const mission = state?.message?.draft || state?.message?.title || "غير محددة";
    const interests = (state?.interests || []).map((i: any) => i.name).join(" + ") || "عام";
    const values = (state?.values || []).filter((v: any) => v.weight >= 100).map((v: any) => v.name).join("، ") || "الإتقان، الوضوح";
    const existingProblems = (state?.problems || []).map((p: any) => p.title).slice(0, 10).join("، ");

    const systemPrompt = `أنت مستشار استراتيجي وخبير في صياغة المشاكل الحقيقية (Problem Formulation) لأصحاب الاهتمامات المتعددة.
مهمتك استخراج واقتراح 4 إلى 5 مشاكل أو عقبات عميقة ومثيرة للتحدي، ترتبط بتقاطع اهتمامات المستخدم وقيمه ورسالته، أو مشاكل يعاني منها جمهوره المستهدف ويستطيع حلها بنفسه.
يجب أن تكون المشاكل محددة وعملية، وليست عامة أو مبتذلة.
أجب بصيغة JSON فقط بهذا النمط:
{
  "problems": [
    {
      "title": "عنوان المشكلة المحدد والمختصر",
      "story": "سياق المشكلة ولماذا هي مهمة وكيف تتجلى في الواقع (سطرين أو ثلاثة)",
      "area": "المجال أو الاهتمام التابع لها",
      "priority": "high" // or "medium" or "low"
    }
  ]
}`;

    const userPrompt = `
رسالتي الجوهرية: ${mission}
اهتماماتي وشغفي: ${interests}
أهم قيمي: ${values}
مجال تركيز محدد (إن وجد): ${focusArea || "تقاطعات اهتماماتي ورسالتي"}
مشاكل مسجلة لدي بالفعل (تجنب تكرارها): ${existingProblems || "لا يوجد"}

اقترح لي 4 مشاكل وتحديات جوهرية ذات أثر مرتفع تستحق التركيز عليها وحلها.
أجب بصيغة JSON فقط.
`;

    if (process.env.GEMINI_API_KEY) {
      const modelsToTry = ["gemini-3.8-flash", "gemini-3.5-flash", "gemini-flash-lite-latest"];
      let lastError;

      for (const model of modelsToTry) {
        try {
          const res = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${process.env.GEMINI_API_KEY}`,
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
          if (data.error) {
            lastError = data.error.message;
            continue;
          }
          const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
          if (rawText) {
            const parsed = JSON.parse(rawText);
            return NextResponse.json(parsed);
          }
        } catch (e: any) {
          lastError = e.message;
          continue;
        }
      }
    }

    if (process.env.OPENAI_API_KEY) {
      try {
        const res = await fetch("https://api.openai.com/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
          },
          body: JSON.stringify({
            model: "gpt-4o-mini",
            response_format: { type: "json_object" },
            messages: [
              { role: "system", content: systemPrompt },
              { role: "user", content: userPrompt },
            ],
          }),
        });
        const data = await res.json();
        const content = data.choices?.[0]?.message?.content;
        if (content) {
          return NextResponse.json(JSON.parse(content));
        }
      } catch (err: any) {
        /* fallback below */
      }
    }

    // Graceful intelligent fallback if offline or no keys
    const fallbackList = [
      {
        title: `تشتت الطاقة بين ${interests.slice(0, 40)} وصعوبة بناء مسار موحد`,
        story: "وجود اهتمامات متعددة يسبب أحياناً البدء في مسارات متوازية دون إتمام، مما يتطلب نظاماً لربط هذه الشغفات في منتج أو رسالة واحدة.",
        area: "إدارة الشغف",
        priority: "high",
      },
      {
        title: "تحويل الخبرات والدروس الشخصية إلى محتوى منظم يستفيد منه الآخرون",
        story: "معظم الدروس تظل حبيسة الدفاتر أو التجربة الفردية دون توثيق منهجي يسهل مشاركته.",
        area: "صناعة الرسالة",
        priority: "high",
      },
      {
        title: "صعوبة قياس الأثر والتقدم العملي في المشاريع غير التقليدية",
        story: "المشاريع القائمة على التقاطع تحتاج مقاييس تقدم ملموسة بدلاً من المشاعر اللحظية.",
        area: "التطوير الذاتي",
        priority: "medium",
      },
    ];

    return NextResponse.json({ problems: fallbackList });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || "حدث خطأ أثناء استخراج المشاكل" },
      { status: 500 }
    );
  }
}
