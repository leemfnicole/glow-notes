import Anthropic from "@anthropic-ai/sdk";
import { auth } from "@/auth";
import sql from "@/app/api/utils/sql";

// Load the API key with dotenv as a safety net in case the Vite dev server
// hasn't injected it into process.env yet (it reads from .env on first import).
const getClient = () => new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const SYSTEM_PROMPT = `You are Glow, a knowledgeable and warm skincare concierge AI. You help users understand their skin, build effective routines, and find the right products.

Your capabilities:
- Analyze skin photos when users share them — identify concerns like acne, dryness, hyperpigmentation, texture issues, and more
- Recommend products from the user's own stash (their saved product collection) when relevant
- Suggest new products with full ingredient breakdowns so users can shop smart or even make DIY versions
- Explain what ingredients do, why they work, and how to layer them correctly
- Give routine advice tailored to skin type, concerns, and time of day

When recommending products:
1. First check if something from the user's stash fits the need — use the get_user_stash tool
2. If recommending external products, always include the key active ingredients and their concentrations when known
3. Explain what each ingredient does so users understand why it helps
4. Note any potential irritants or ingredients to patch test

Tone: Warm, knowledgeable, encouraging. Keep responses clear and organized — use bullet points and sections when listing ingredients or steps.`;

const tools = [
  {
    name: "get_user_stash",
    description: "Retrieve the user's saved skincare products. Use this whenever the user asks about their products, wants recommendations from what they own, or mentions their routine.",
    input_schema: {
      type: "object",
      properties: {
        category: {
          type: "string",
          description: "Optional category filter e.g. 'Serum', 'Moisturiser'. Omit to get all products.",
        },
      },
      required: [],
    },
  },
];

async function getUserStash(userId, category) {
  try {
    const products = category
      ? await sql`SELECT name, brand, category, rating, review FROM products WHERE user_id = ${userId} AND LOWER(category) LIKE LOWER(${"%" + category + "%"}) ORDER BY created_at DESC`
      : await sql`SELECT name, brand, category, rating, review FROM products WHERE user_id = ${userId} ORDER BY created_at DESC`;

    if (!products.length) return "The user has no products in their stash yet.";

    return products.map((p) => {
      let line = `- ${p.name}`;
      if (p.brand) line += ` by ${p.brand}`;
      if (p.category) line += ` (${p.category})`;
      if (p.rating) line += ` — ${p.rating}/5 stars`;
      if (p.review) line += `\n  Review: "${p.review}"`;
      return line;
    }).join("\n");
  } catch (err) {
    console.error("getUserStash error:", err);
    return "Unable to retrieve stash at this time.";
  }
}

export async function POST(request) {
  if (!process.env.ANTHROPIC_API_KEY) {
    console.error("ANTHROPIC_API_KEY is not set — check your .env file");
    return Response.json({ error: "AI service is not configured" }, { status: 503 });
  }

  let session;
  try { session = await auth(); } catch {}
  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = session.user.id;

  // Rate limiting: max 20 messages per user per minute
  try {
    await sql`CREATE TABLE IF NOT EXISTS chat_rate_limit (
      id SERIAL PRIMARY KEY, user_id TEXT NOT NULL, created_at TIMESTAMPTZ DEFAULT NOW()
    )`;
    const recent = await sql`
      SELECT COUNT(*) AS count FROM chat_rate_limit
      WHERE user_id = ${userId} AND created_at > NOW() - INTERVAL '1 minute'
    `;
    if (Number(recent[0].count) >= 20) {
      return Response.json({ error: "Too many messages — slow down and try again in a moment." }, { status: 429 });
    }
    await sql`INSERT INTO chat_rate_limit (user_id) VALUES (${userId})`;
    // Clean up old records (older than 5 minutes) periodically — fire and forget
    sql`DELETE FROM chat_rate_limit WHERE created_at < NOW() - INTERVAL '5 minutes'`.catch(() => {});
  } catch (rateLimitErr) {
    console.error("Rate limit check error:", rateLimitErr);
    // Non-fatal — allow request through if rate limit table has issues
  }

  try {
    const { messages, images = [] } = await request.json();

    if (!messages || !Array.isArray(messages)) {
      return Response.json({ error: "Messages array is required" }, { status: 400 });
    }

    // Build Anthropic messages — inject images into the last user message
    const filtered = messages.filter((m) => m.role !== "system");
    const lastUserIdx = filtered.map(m => m.role).lastIndexOf("user");

    const anthropicMessages = filtered.map((m, idx) => {
      if (idx === lastUserIdx && images.length > 0) {
        return {
          role: "user",
          content: [
            ...images.map((img) => ({
              type: "image",
              source: { type: "base64", media_type: img.mediaType || "image/jpeg", data: img.data },
            })),
            { type: "text", text: m.content || "" },
          ],
        };
      }
      return { role: m.role, content: m.content };
    });

    const encoder = new TextEncoder();

    const readable = new ReadableStream({
      async start(controller) {
        const send = (data) =>
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));

        try {
          let currentMessages = anthropicMessages;

          const client = getClient();

          // Agentic loop — max 5 iterations to prevent runaway loops
          let iterations = 0;
          while (iterations++ < 5) {
            const stream = client.messages.stream({
              model: "claude-opus-4-7",
              max_tokens: 2048,
              system: SYSTEM_PROMPT,
              tools,
              messages: currentMessages,
            });

            // Stream text chunks to the client in real time
            for await (const chunk of stream) {
              if (chunk.type === "content_block_delta" && chunk.delta?.type === "text_delta") {
                send({ type: "content_block_delta", delta: chunk.delta });
              }
            }

            const finalMsg = await stream.finalMessage();

            // No tool calls — done
            if (finalMsg.stop_reason !== "tool_use") break;

            // Resolve tool calls — each tool gets its own try/catch so one failure doesn't kill the stream
            const toolResults = [];
            for (const block of finalMsg.content) {
              if (block.type === "tool_use") {
                let result;
                try {
                  result = block.name === "get_user_stash"
                    ? await getUserStash(userId, block.input?.category)
                    : "Tool not available.";
                } catch (toolErr) {
                  console.error(`Tool ${block.name} error:`, toolErr);
                  result = "Unable to access that information right now.";
                }
                toolResults.push({ type: "tool_result", tool_use_id: block.id, content: result });
              }
            }

            // Add assistant response + tool results and loop
            currentMessages = [
              ...currentMessages,
              { role: "assistant", content: finalMsg.content },
              { role: "user", content: toolResults },
            ];
          }

          send({ type: "message_stop" });
        } catch (err) {
          console.error("Chat stream error:", err);
          send({ type: "error", error: err.message });
        } finally {
          controller.close();
        }
      },
    });

    return new Response(readable, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
        "X-Accel-Buffering": "no",
      },
    });
  } catch (error) {
    console.error("Chat route error:", error);
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}
