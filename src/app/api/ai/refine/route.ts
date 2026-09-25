import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const { draft, audience, differ, tone, name, interests } = await req.json();

    const apiKey = process.env.OPENAI_API_KEY || process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "API Key is missing. Please set OPENAI_API_KEY or GEMINI_API_KEY." },
        { status: 400 }
      );
    }

    const systemPrompt = `أنت خبير في صياغة الرسائل الشخصية (Personal Mission Statements) للمبدعين متعددي الشغف.
مهمتك هي أخذ المسودة المبعثرة للمستخدم وصقلها لتصبح رسالة قوية، واضحة، وملهمة، مع دمج إجاباته عن جمهوره، تميزه، وأسلوبه.
- لا تضف مقدمات أو خاتمات (بدون "إليك الرسالة" الخ).
- اكتب الرسالة بضمير المتكلم (أنا).
- اجعلها تبدو طبيعية وصادقة ومباشرة وليست كإعلان تجاري.
- يجب أن تعكس تعدد الاهتمامات كنقطة قوة.
- أجب بنص الرسالة المصقولة فقط.`;
    
    const userPrompt = `
الاسم: ${name}
الاهتمامات: ${interests}

المسودة الأصلية:
"""
${draft}
"""

معطيات الصقل:
- الجمهور المستهدف: ${audience}
- نقطة التميز/الاختلاف: ${differ}
- الأسلوب/النبرة المطلوبة: ${tone}

أعد صياغة المسودة لتصبح رسالة شخصية قوية تعبر عني بناءً على هذه المعطيات.`;

    let content = "";

    if (process.env.GEMINI_API_KEY && !process.env.OPENAI_API_KEY) {
      const modelsToTry = ["gemini-3.8-flash", "gemini-3.5-flash", "gemini-flash-lite-latest"];
      let lastError;
      
      for (const model of modelsToTry) {
        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: systemPrompt + "\n\n" + userPrompt }] }]
          })
        });
        const data = await res.json();
        if (data.error) {
          lastError = data.error.message;
          if (data.error.code === 503 || data.error.code === 429) {
             continue;
          }
          throw new Error(data.error.message);
        }
        content = data.candidates[0].content.parts[0].text;
        break;
      }
      if (!content && lastError) {
        throw new Error(lastError);
      }
    } else {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt }
          ]
        })
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error.message);
      content = data.choices[0].message.content;
    }

    return NextResponse.json({ refinedText: content.trim() });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
