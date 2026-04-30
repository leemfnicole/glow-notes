import Anthropic from "@anthropic-ai/sdk";
import { auth } from "@/auth";
import sql from "@/app/api/utils/sql";

const getClient = () => new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

export async function POST(request) {
  const session = await auth();
  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = session.user.id;

  try {
    const { steps, type } = await request.json();

    // Also fetch user's stash so AI can suggest products they own
    let stash = [];
    try {
      stash = await sql`SELECT name, brand, category FROM products WHERE user_id = ${userId} ORDER BY name`;
    } catch {}

    const stashText = stash.length > 0
      ? stash.map(p => `- ${p.name}${p.brand ? ` by ${p.brand}` : ''}${p.category ? ` (${p.category})` : ''}`).join('\n')
      : 'No products in stash yet.';

    const stepsText = steps.length > 0
      ? steps.map((s, i) => `${i + 1}. [${s.step_tag}] ${s.step_name}${s.product_name ? ` — using ${s.product_name}` : ''}`).join('\n')
      : 'No steps yet.';

    const prompt = `You are a skincare expert. The user has a ${type} skincare routine with these steps:

${stepsText}

Their product stash:
${stashText}

Please analyze this routine and provide:
1. An optimized step order (correct application sequence for skincare)
2. Any missing essential steps for a ${type} routine
3. Products from their stash that fit each step (if applicable)
4. One or two concise tips specific to their routine

Respond in this exact JSON format:
{
  "optimized_steps": [
    { "step_name": "string", "step_tag": "CLEANSE|TONE|SERUM|MOISTURISE|PROTECT|TREAT|APPLY|WASH", "product_suggestion": "string or null", "reason": "string" }
  ],
  "tips": ["tip 1", "tip 2"],
  "summary": "one sentence summary of what changed and why"
}

Only return valid JSON, no markdown or extra text.`;

    const response = await getClient().messages.create({
      model: "claude-opus-4-7",
      max_tokens: 1024,
      messages: [{ role: "user", content: prompt }],
    });

    const text = response.content.find(b => b.type === "text")?.text || "";

    let result;
    try {
      result = JSON.parse(text);
    } catch {
      // Try to extract JSON from the response
      const match = text.match(/\{[\s\S]*\}/);
      if (match) result = JSON.parse(match[0]);
      else throw new Error("Could not parse AI response");
    }

    return Response.json(result);
  } catch (error) {
    console.error("AI routine error:", error);
    return Response.json({ error: "Failed to optimize routine" }, { status: 500 });
  }
}
