import sql from "@/app/api/utils/sql";
import { auth } from "@/auth";

// Auto-create table if needed
async function ensureTable() {
  await sql`
    CREATE TABLE IF NOT EXISTS wishlist (
      id SERIAL PRIMARY KEY,
      user_id TEXT NOT NULL,
      name TEXT NOT NULL,
      brand TEXT,
      notes TEXT,
      source TEXT DEFAULT 'manual',
      bought BOOLEAN DEFAULT FALSE,
      created_at TIMESTAMPTZ DEFAULT NOW()
    )
  `;
}

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return Response.json({ error: "Unauthorized" }, { status: 401 });
  await ensureTable();
  const items = await sql`SELECT * FROM wishlist WHERE user_id = ${session.user.id} ORDER BY created_at DESC`;
  return Response.json({ items });
}

export async function POST(request) {
  const session = await auth();
  if (!session?.user?.id) return Response.json({ error: "Unauthorized" }, { status: 401 });
  await ensureTable();
  const { name, brand, notes, source } = await request.json();
  if (!name?.trim()) return Response.json({ error: "Name required" }, { status: 400 });
  const result = await sql`
    INSERT INTO wishlist (user_id, name, brand, notes, source)
    VALUES (${session.user.id}, ${name.trim()}, ${brand || null}, ${notes || null}, ${source || 'manual'})
    RETURNING *
  `;
  return Response.json({ item: result[0] });
}
