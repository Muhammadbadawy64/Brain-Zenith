import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const { state } = await req.json();

    const apiKey = process.env.OPENAI_API_KEY || process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "API Key is missing. Please set OPENAI_API_KEY or GEMINI_API_KEY in your environment." },
        { status: 400 }
      );
    }

    const systemPrompt = `أنت خبير في توجيه ذوي الاهتمامات المتعددة (Multi-passionate). 
مهمتك هي اكتشاف التقاطعات الإبداعية (Creative Intersections) بين اهتمامات المستخدم.
يجب أن تجد 3 تقاطعات مبتكرة تربط بين اثنين أو أكثر من اهتماماته بطريقة عملية ومميزة، وتصلح كرسالة أو مسار لمحتوى.
قدم النتائج كـ JSON يحتوي على مصفوفة intersections كالتالي:
{
  "intersections": [
    {
      "title": "عنوان التقاطع (مثال: الطب السردي للصحة النفسية)",
      "explanation": "شرح مبسط كيف تندمج هذه الاهتمامات معاً ولماذا هو تقاطع قوي",
      "relatedInterests": ["اسم الاهتمام 1", "اسم الاهتمام 2"]
    }
  ]
}
`;

    const interestsStr = state.interests?.map((i: any) => i.name).join("، ") || "لا يوجد";
    const skills = state.skills?.map((s: any) => s.name).join("، ") || "لا يوجد";
    
    const userPrompt = `
اهتماماتي الحالية: ${interestsStr}
مهاراتي: ${skills}

اكتشف 3 تقاطعات مبتكرة تربط بين اهتماماتي.
أجب بصيغة JSON فقط.
`;

    let content = "";

    if (process.env.GEMINI_API_KEY && !process.env.OPENAI_API_KEY) {
      const modelsToTry = ["gemini-3.8-flash", "gemini-3.5-flash", "gemini-flash-lite-latest"];
      let lastError;
      
      for (const model of modelsToTry) {
        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: systemPrompt + "\n\n" + userPrompt }] }],
            generationConfig: { responseMimeType: "application/json" }
          })
        });
        const data = await res.json();
        if (data.error) {
          lastError = data.error.message;
          if (data.error.code === 503 || data.error.code === 429) {
             continue; // try next model on load or quota issue
          }
          throw new Error(data.error.message);
        }
        content = data.candidates[0].content.parts[0].text;
        break; // success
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
          ],
          response_format: { type: "json_object" }
        })
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error.message);
      content = data.choices[0].message.content;
    }

    const parsed = JSON.parse(content);
    const intersections = parsed.intersections || [];

    return NextResponse.json({ intersections });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
