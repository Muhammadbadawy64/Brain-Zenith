import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const { content, date } = await req.json();

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: "Gemini API Key missing." }, { status: 500 });
    }

    const systemPrompt = `You are an insightful mentor for a multi-passionate person (Creative Intersections).
The user is providing their journal entry for the date ${date}.
Your job is to read the entry and extract:
1. Ideas (أفكار): Creative projects, new interests, or brainstorms mentioned.
2. Problems (مشاكل): Frustrations, bottlenecks, or challenges they are facing.
3. Insights (تأملات وتطور شخصي): Realizations about themselves, their habits, or their passions.

Reply ONLY in valid JSON format exactly matching this schema:
{
  "ideas": ["idea 1", "idea 2"],
  "problems": ["problem 1", "problem 2"],
  "insights": ["insight 1", "insight 2"]
}
If any category has none, return an empty array for it. The language of the output must be Arabic (matching the user's language).`;

    const modelsToTry = [
      "gemini-3.8-flash",
      "gemini-3.5-flash",
      "gemini-flash-lite-latest",
    ];

    let responseText = "";
    let lastError = null;

    for (const model of modelsToTry) {
      try {
        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: systemPrompt + "\n\n" + content }] }],
          }),
        });
        
        if (!res.ok) {
           const errJson = await res.json().catch(() => ({}));
           throw new Error(errJson.error?.message || "Failed to generate content");
        }
        
        const data = await res.json();
        responseText = data.candidates?.[0]?.content?.parts?.[0]?.text || "";
        if (responseText) break;
      } catch (err: any) {
        lastError = err;
        console.warn(`Failed with ${model}:`, err.message);
      }
    }

    if (!responseText) {
      throw lastError || new Error("All models failed.");
    }

    const cleanJson = responseText.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
    const data = JSON.parse(cleanJson);

    return NextResponse.json(data);
  } catch (error: any) {
    console.error("Journal AI extraction error:", error);
    return NextResponse.json({ error: error.message || "Failed to process journal." }, { status: 500 });
  }
}
