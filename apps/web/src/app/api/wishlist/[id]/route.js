import sql from "@/app/api/utils/sql";
import { auth } from "@/auth";

export async function PATCH(request, { params }) {
  const session = await auth();
  if (!session?.user?.id) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const body = await request.json();
  const result = await sql`
    UPDATE wishlist SET
      bought = COALESCE(${body.bought ?? null}, bought),
      name   = COALESCE(${body.name   || null}, name),
      notes  = COALESCE(${body.notes  || null}, notes)
    WHERE id = ${id} AND user_id = ${session.user.id}
    RETURNING *
  `;
  return Response.json({ item: result[0] });
}

export async function DELETE(request, { params }) {
  const session = await auth();
  if (!session?.user?.id) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  await sql`DELETE FROM wishlist WHERE id = ${id} AND user_id = ${session.user.id}`;
  return Response.json({ ok: true });
}
