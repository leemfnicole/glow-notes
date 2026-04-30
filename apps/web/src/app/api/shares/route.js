import sql from "@/app/api/utils/sql";
import { auth } from "@/auth";

// Get shared items (both sent and received)
export async function GET(request) {
  const session = await auth();
  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = session.user.id;
  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type"); // 'sent' or 'received'

  try {
    if (type === "sent") {
      // Get items I've shared
      const sharedProducts = await sql`
        SELECT 
          s.id as share_id,
          s.created_at,
          'product' as share_type,
          p.*
        FROM shares s
        JOIN products p ON s.item_id = p.id
        WHERE s.user_id = ${userId}
          AND s.share_type = 'product'
        ORDER BY s.created_at DESC
      `;

      const sharedRoutines = await sql`
        SELECT 
          s.id as share_id,
          s.created_at,
          'routine' as share_type,
          r.routine_type
        FROM shares s
        JOIN routines r ON s.item_id = r.id
        WHERE s.user_id = ${userId}
          AND s.share_type = 'routine'
        GROUP BY s.id, s.created_at, r.routine_type
        ORDER BY s.created_at DESC
      `;

      return Response.json({
        products: sharedProducts,
        routines: sharedRoutines,
      });
    } else {
      // Get items shared with me by friends
      const sharedProducts = await sql`
        SELECT 
          s.id as share_id,
          s.created_at,
          'product' as share_type,
          p.*,
          u.name as shared_by_name,
          u.email as shared_by_email
        FROM shares s
        JOIN products p ON s.item_id = p.id
        JOIN auth_users u ON s.user_id = u.id
        JOIN friendships f ON (
          (f.user_id = ${userId} AND f.friend_id = s.user_id)
          OR (f.friend_id = ${userId} AND f.user_id = s.user_id)
        )
        WHERE s.share_type = 'product'
          AND f.status = 'accepted'
          AND s.user_id != ${userId}
        ORDER BY s.created_at DESC
      `;

      return Response.json({
        products: sharedProducts,
      });
    }
  } catch (error) {
    console.error("Error fetching shares:", error);
    return Response.json({ error: "Failed to fetch shares" }, { status: 500 });
  }
}

// Share a product or routine
export async function POST(request) {
  const session = await auth();
  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = session.user.id;
  const { shareType, itemId } = await request.json();

  if (!shareType || !itemId || !["product", "routine"].includes(shareType)) {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }

  try {
    // Verify ownership
    if (shareType === "product") {
      const product = await sql`
        SELECT id FROM products WHERE id = ${itemId} AND user_id = ${userId}
      `;
      if (product.length === 0) {
        return Response.json({ error: "Product not found" }, { status: 404 });
      }
    } else if (shareType === "routine") {
      const routine = await sql`
        SELECT id FROM routines WHERE id = ${itemId} AND user_id = ${userId}
      `;
      if (routine.length === 0) {
        return Response.json({ error: "Routine not found" }, { status: 404 });
      }
    }

    // Check if already shared
    const existingShare = await sql`
      SELECT id FROM shares
      WHERE user_id = ${userId}
        AND share_type = ${shareType}
        AND item_id = ${itemId}
    `;

    if (existingShare.length > 0) {
      return Response.json({ error: "Already shared" }, { status: 400 });
    }

    // Create share
    const result = await sql`
      INSERT INTO shares (user_id, share_type, item_id, is_public)
      VALUES (${userId}, ${shareType}, ${itemId}, true)
      RETURNING id
    `;

    return Response.json({ success: true, shareId: result[0].id });
  } catch (error) {
    console.error("Error creating share:", error);
    return Response.json({ error: "Failed to create share" }, { status: 500 });
  }
}

// Unshare an item
export async function DELETE(request) {
  const session = await auth();
  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = session.user.id;
  const { searchParams } = new URL(request.url);
  const shareId = searchParams.get("id");

  if (!shareId) {
    return Response.json({ error: "Share ID is required" }, { status: 400 });
  }

  try {
    const result = await sql`
      DELETE FROM shares
      WHERE id = ${shareId}
        AND user_id = ${userId}
      RETURNING id
    `;

    if (result.length === 0) {
      return Response.json({ error: "Share not found" }, { status: 404 });
    }

    return Response.json({ success: true });
  } catch (error) {
    console.error("Error deleting share:", error);
    return Response.json({ error: "Failed to delete share" }, { status: 500 });
  }
}
