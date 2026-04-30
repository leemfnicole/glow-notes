import sql from "@/app/api/utils/sql";
import { auth } from "@/auth";

// Get friends and friend requests
export async function GET(request) {
  const session = await auth();
  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = session.user.id;

  try {
    // Get accepted friends
    const friends = await sql`
      SELECT 
        f.id as friendship_id,
        f.status,
        f.created_at,
        CASE 
          WHEN f.user_id = ${userId} THEN f.friend_id
          ELSE f.user_id
        END as friend_user_id,
        u.name as friend_name,
        u.email as friend_email,
        up.profile_image_url as friend_image
      FROM friendships f
      JOIN auth_users u ON (
        CASE 
          WHEN f.user_id = ${userId} THEN f.friend_id
          ELSE f.user_id
        END = u.id
      )
      LEFT JOIN user_profiles up ON u.id = up.user_id
      WHERE (f.user_id = ${userId} OR f.friend_id = ${userId})
        AND f.status = 'accepted'
      ORDER BY f.created_at DESC
    `;

    // Get pending friend requests (received)
    const pendingRequests = await sql`
      SELECT 
        f.id as friendship_id,
        f.user_id as requester_id,
        f.created_at,
        u.name as requester_name,
        u.email as requester_email,
        up.profile_image_url as requester_image
      FROM friendships f
      JOIN auth_users u ON f.user_id = u.id
      LEFT JOIN user_profiles up ON u.id = up.user_id
      WHERE f.friend_id = ${userId}
        AND f.status = 'pending'
      ORDER BY f.created_at DESC
    `;

    // Get sent friend requests
    const sentRequests = await sql`
      SELECT 
        f.id as friendship_id,
        f.friend_id,
        f.created_at,
        u.name as friend_name,
        u.email as friend_email,
        up.profile_image_url as friend_image
      FROM friendships f
      JOIN auth_users u ON f.friend_id = u.id
      LEFT JOIN user_profiles up ON u.id = up.user_id
      WHERE f.user_id = ${userId}
        AND f.status = 'pending'
      ORDER BY f.created_at DESC
    `;

    return Response.json({
      friends,
      pendingRequests,
      sentRequests,
    });
  } catch (error) {
    console.error("Error fetching friends:", error);
    return Response.json({ error: "Failed to fetch friends" }, { status: 500 });
  }
}

// Send friend request
export async function POST(request) {
  const session = await auth();
  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = session.user.id;
  const { friendEmail } = await request.json();

  if (!friendEmail) {
    return Response.json(
      { error: "Friend email is required" },
      { status: 400 },
    );
  }

  try {
    // Find the friend by email
    const friendResult = await sql`
      SELECT id FROM auth_users WHERE email = ${friendEmail}
    `;

    if (friendResult.length === 0) {
      return Response.json({ error: "User not found" }, { status: 404 });
    }

    const friendId = friendResult[0].id;

    if (friendId === userId) {
      return Response.json(
        { error: "Cannot add yourself as a friend" },
        { status: 400 },
      );
    }

    // Check if friendship already exists
    const existingFriendship = await sql`
      SELECT id, status FROM friendships
      WHERE (user_id = ${userId} AND friend_id = ${friendId})
         OR (user_id = ${friendId} AND friend_id = ${userId})
    `;

    if (existingFriendship.length > 0) {
      const status = existingFriendship[0].status;
      if (status === "accepted") {
        return Response.json({ error: "Already friends" }, { status: 400 });
      } else if (status === "pending") {
        return Response.json(
          { error: "Friend request already sent" },
          { status: 400 },
        );
      }
    }

    // Create friend request
    const result = await sql`
      INSERT INTO friendships (user_id, friend_id, status)
      VALUES (${userId}, ${friendId}, 'pending')
      RETURNING id
    `;

    return Response.json({ success: true, friendshipId: result[0].id });
  } catch (error) {
    console.error("Error sending friend request:", error);
    return Response.json(
      { error: "Failed to send friend request" },
      { status: 500 },
    );
  }
}

// Accept or decline friend request
export async function PATCH(request) {
  const session = await auth();
  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = session.user.id;
  const { friendshipId, action } = await request.json();

  if (!friendshipId || !action || !["accept", "decline"].includes(action)) {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }

  try {
    // Verify this is a request to the current user
    const friendship = await sql`
      SELECT * FROM friendships
      WHERE id = ${friendshipId}
        AND friend_id = ${userId}
        AND status = 'pending'
    `;

    if (friendship.length === 0) {
      return Response.json(
        { error: "Friend request not found" },
        { status: 404 },
      );
    }

    const newStatus = action === "accept" ? "accepted" : "declined";

    await sql`
      UPDATE friendships
      SET status = ${newStatus}
      WHERE id = ${friendshipId}
    `;

    return Response.json({ success: true, status: newStatus });
  } catch (error) {
    console.error("Error updating friend request:", error);
    return Response.json(
      { error: "Failed to update friend request" },
      { status: 500 },
    );
  }
}

// Remove friend
export async function DELETE(request) {
  const session = await auth();
  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = session.user.id;
  const { searchParams } = new URL(request.url);
  const friendshipId = searchParams.get("id");

  if (!friendshipId) {
    return Response.json(
      { error: "Friendship ID is required" },
      { status: 400 },
    );
  }

  try {
    // Verify the user is part of this friendship
    const result = await sql`
      DELETE FROM friendships
      WHERE id = ${friendshipId}
        AND (user_id = ${userId} OR friend_id = ${userId})
      RETURNING id
    `;

    if (result.length === 0) {
      return Response.json({ error: "Friendship not found" }, { status: 404 });
    }

    return Response.json({ success: true });
  } catch (error) {
    console.error("Error removing friend:", error);
    return Response.json({ error: "Failed to remove friend" }, { status: 500 });
  }
}
