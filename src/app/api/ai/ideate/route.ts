import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const { state, customIdea } = await req.json();

    const apiKey = process.env.OPENAI_API_KEY || process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "API Key is missing. Please set OPENAI_API_KEY or GEMINI_API_KEY in your environment." },
        { status: 400 }
      );
    }

    const systemPrompt = `أنت مساعد ذكي (Copilot) للمبدعين متعددي الشغف. 
مهمتك هي توليد 5 أفكار لمحتوى (Content Ideas) بناءً على رسالتهم الجوهرية، مشاكلهم المحلولة، وتقاطعات شغفهم.
يجب أن تكون الأفكار مبتكرة، غير تقليدية، ومرتبطة بوضوح بالرسالة والتقاطعات.
قدم النتائج كـ JSON يحتوي على مصفوفة ideas كالتالي:
{
  "ideas": [
    {
      "title": "عنوان الفكرة الجذاب",
      "hint": "شرح مبسط (سطرين) لكيفية صياغة هذه الفكرة من واقع تجربته",
      "format": "post"
    }
  ]
}
Formats allowed: "post", "video", "article", "thread"
`;

    const mission = state.message?.draft || state.message?.title || "غير محددة";
    const interests = state.interests?.map((i: any) => i.name).join(" + ") || "لا يوجد";
    const values = state.values?.filter((v: any) => v.status === "core").map((v: any) => v.name).join(" و ") || "لا يوجد";
    const solvedProblems = state.problems?.filter((p: any) => p.status === "solved").map((p: any) => p.title).join("، ") || "لا يوجد";
    const books = state.books?.filter((b: any) => b.status === "read").map((b: any) => b.title).join("، ") || "لا يوجد";
    
    const userPrompt = `
رسالتي الجوهرية: ${mission}
التقاطعات (اهتماماتي): ${interests}
أهم قيمي: ${values}
تحديات تخطيتها: ${solvedProblems}
كتب قرأتها: ${books}
فكرة إضافية مني (أريدك أن تطورها إن وجدت): ${customIdea || "لا يوجد"}

أعطني 5 أفكار محتوى جديدة تماماً تربط بين هذه العناصر وتدعم رسالتي. استلهم من الكتب والمشاكل التي تخطيتها.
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
    const ideas = parsed.ideas || [];

    return NextResponse.json({ ideas });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
