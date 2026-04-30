import sql from "@/app/api/utils/sql";
import { auth } from "@/auth";

export async function GET(request) {
  try {
    const session = await auth();
    if (!session || !session.user?.id) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = session.user.id;
    const { searchParams } = new URL(request.url);
    const isFinished = searchParams.get("is_finished");

    let query = sql`
      SELECT * FROM products 
      WHERE user_id = ${userId}
    `;

    if (isFinished !== null) {
      const finished = isFinished === "true";
      query = sql`
        SELECT * FROM products 
        WHERE user_id = ${userId} AND is_finished = ${finished}
      `;
    }

    const products = await query;
    return Response.json({ products });
  } catch (err) {
    console.error("GET /api/products error", err);
    return Response.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const session = await auth();
    if (!session || !session.user?.id) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = session.user.id;
    const body = await request.json();
    const { name, brand, category, image_url, rating, review } = body;

    if (!name) {
      return Response.json({ error: "Name is required" }, { status: 400 });
    }

    const result = await sql`
      INSERT INTO products (user_id, name, brand, category, image_url, rating, review)
      VALUES (${userId}, ${name}, ${brand || null}, ${category || null}, ${image_url || null}, ${rating || null}, ${review || null})
      RETURNING *
    `;

    return Response.json({ product: result[0] });
  } catch (err) {
    console.error("POST /api/products error", err);
    return Response.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
