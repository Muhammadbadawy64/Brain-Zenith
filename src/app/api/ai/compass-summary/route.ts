import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const { answers } = await req.json();

    const apiKey = process.env.OPENAI_API_KEY || process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "API Key is missing. Please set OPENAI_API_KEY or GEMINI_API_KEY in your environment." },
        { status: 400 }
      );
    }

    const entries = Object.entries(answers || {})
      .map(([id, text]) => `- ${id}: ${text}`)
      .join("\n");

    const systemPrompt = `أنت خبير في التحليل النفسي والتخطيط العملي. مهمتك تحليل إجابات جلسة استعادة المسار (9 أسئلة) لاستخلاص أهم الرؤى وأبرز المهام العملية القابلة للتطبيق.

    يجب أن ترجع JSON صالح فقط:
    {
      "actionItems": string[], // 3-5 خطوات عملية وواضحة (يمكن البدء بها اليوم)
      "keyInsights": string[]  // 1-3 رؤى جوهرية عميقة من إجابات المستخدم
    }

    القواعد:
    - استخدم كلمات واضحة ومباشرة بالعربية.
    - اجعل المهام عملية: "ابدأ بـ..." أو "حدد وقتاً لـ..." أو "اتصل بـ..." إلخ.
    - ركز على أفعال قابلة للقياس قدر الإمكان.
    - استخرج رؤى تعكس الواقع، غير مبالغ فيها.
    `;

    const userPrompt = `إجابات المستخدم على جلسة التركيز:
    ${entries || "لا توجد إجابات"}
    
    استخراج المهام والرؤى الآن في شكل JSON فقط.
    `;

    let content = "";

    if (process.env.GEMINI_API_KEY && !process.env.OPENAI_API_KEY) {
      const modelsToTry = ["gemini-1.5-flash", "gemini-1.5-flash", "gemini-flash-lite-latest"];
      let lastError: string | undefined;

      for (const model of modelsToTry) {
        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: systemPrompt + "\n\n" + userPrompt }] }],
            generationConfig: { responseMimeType: "application/json" },
          }),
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
      if (data.error) {
        throw new Error(data.error.message);
      }
      content = data.choices[0].message.content;
    }

    let parsed: any;
    try {
      parsed = JSON.parse(content);
    } catch {
      parsed = { actionItems: [], keyInsights: [] };
    }

    const actionItems = (parsed.actionItems || [])
      .slice(0, 5)
      .filter(Boolean)
      .map((text: string, i: number) => ({ id: `act_${Date.now()}_${i}`, text: String(text), done: false }));
    const keyInsights = (parsed.keyInsights || [])
      .slice(0, 3)
      .filter(Boolean)
      .map((text: string) => String(text));

    return NextResponse.json({ actionItems, keyInsights });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "حدث خطأ" }, { status: 500 });
  }
}
