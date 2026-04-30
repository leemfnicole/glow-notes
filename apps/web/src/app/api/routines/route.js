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
    const routineType = searchParams.get("type");

    let query;
    if (routineType) {
      query = sql`
        SELECT r.*, p.name as product_name, p.brand, p.image_url as product_image
        FROM routines r
        LEFT JOIN products p ON r.product_id = p.id
        WHERE r.user_id = ${userId} AND r.routine_type = ${routineType}
        ORDER BY r.routine_order ASC
      `;
    } else {
      query = sql`
        SELECT r.*, p.name as product_name, p.brand, p.image_url as product_image
        FROM routines r
        LEFT JOIN products p ON r.product_id = p.id
        WHERE r.user_id = ${userId}
        ORDER BY r.routine_type, r.routine_order ASC
      `;
    }

    const routines = await query;
    return Response.json({ routines });
  } catch (err) {
    console.error("GET /api/routines error", err);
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
    const { routine_type, product_id, routine_order, step_name, step_tag } =
      body;

    if (!routine_type || routine_order === undefined) {
      return Response.json(
        { error: "Missing required fields" },
        { status: 400 },
      );
    }

    // Either product_id or step_name must be provided
    if (!product_id && !step_name) {
      return Response.json(
        { error: "Either product_id or step_name is required" },
        { status: 400 },
      );
    }

    const result = await sql`
      INSERT INTO routines (user_id, routine_type, product_id, routine_order, step_name, step_tag)
      VALUES (${userId}, ${routine_type}, ${product_id || null}, ${routine_order}, ${step_name || null}, ${step_tag || null})
      RETURNING *
    `;

    return Response.json({ routine: result[0] });
  } catch (err) {
    console.error("POST /api/routines error", err);
    return Response.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function DELETE(request) {
  try {
    const session = await auth();
    if (!session || !session.user?.id) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = session.user.id;
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return Response.json({ error: "Routine ID required" }, { status: 400 });
    }

    const result = await sql`
      DELETE FROM routines 
      WHERE id = ${id} AND user_id = ${userId}
      RETURNING id
    `;

    if (result.length === 0) {
      return Response.json({ error: "Routine not found" }, { status: 404 });
    }

    return Response.json({ success: true });
  } catch (err) {
    console.error("DELETE /api/routines error", err);
    return Response.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
