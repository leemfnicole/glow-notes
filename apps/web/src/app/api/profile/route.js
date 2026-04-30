import sql from "@/app/api/utils/sql";
import { auth } from "@/auth";

export async function GET() {
  try {
    const session = await auth();
    if (!session || !session.user?.id) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = session.user.id;
    const rows = await sql`
      SELECT 
        up.id, 
        up.user_id, 
        up.skin_type, 
        up.profile_image_url,
        au.name,
        au.email
      FROM user_profiles up
      JOIN auth_users au ON up.user_id = au.id
      WHERE up.user_id = ${userId}
      LIMIT 1
    `;

    const profile = rows?.[0] || null;
    return Response.json({ profile });
  } catch (err) {
    console.error("GET /api/profile error", err);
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
    const { skin_type, profile_image_url } = body;

    const result = await sql`
      INSERT INTO user_profiles (user_id, skin_type, profile_image_url)
      VALUES (${userId}, ${skin_type || null}, ${profile_image_url || null})
      ON CONFLICT (user_id) 
      DO UPDATE SET 
        skin_type = COALESCE(${skin_type}, user_profiles.skin_type),
        profile_image_url = COALESCE(${profile_image_url}, user_profiles.profile_image_url),
        updated_at = NOW()
      RETURNING *
    `;

    return Response.json({ profile: result[0] });
  } catch (err) {
    console.error("POST /api/profile error", err);
    return Response.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function PUT(request) {
  try {
    const session = await auth();
    if (!session || !session.user?.id) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = session.user.id;
    const body = await request.json();

    const setClauses = [];
    const values = [];
    let paramCount = 1;

    if (body.skin_type !== undefined) {
      setClauses.push(`skin_type = $${paramCount}`);
      values.push(body.skin_type);
      paramCount++;
    }

    if (body.profile_image_url !== undefined) {
      setClauses.push(`profile_image_url = $${paramCount}`);
      values.push(body.profile_image_url);
      paramCount++;
    }

    if (setClauses.length === 0) {
      return Response.json({ error: "No fields to update" }, { status: 400 });
    }

    setClauses.push(`updated_at = NOW()`);
    values.push(userId);

    const query = `
      UPDATE user_profiles 
      SET ${setClauses.join(", ")}
      WHERE user_id = $${paramCount}
      RETURNING *
    `;

    const result = await sql(query, values);
    return Response.json({ profile: result[0] });
  } catch (err) {
    console.error("PUT /api/profile error", err);
    return Response.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
