import sql from "@/app/api/utils/sql";
import { auth } from "@/auth";

// Get today's routine step completion status
export async function GET(request) {
  const session = await auth();
  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = session.user.id;
  const { searchParams } = new URL(request.url);
  const routineType = searchParams.get("type"); // 'morning' or 'night'
  const date =
    searchParams.get("date") || new Date().toISOString().split("T")[0];

  if (!routineType) {
    return Response.json(
      { error: "Routine type is required" },
      { status: 400 },
    );
  }

  try {
    // Get all steps for this routine type
    const steps = await sql`
      SELECT id FROM routines
      WHERE user_id = ${userId}
        AND routine_type = ${routineType}
      ORDER BY routine_order
    `;

    if (steps.length === 0) {
      return Response.json({ completionMap: {}, date });
    }

    // Get completion status for each step for the given date
    const completionStatus = await sql`
      SELECT routine_id, completed
      FROM routine_step_logs
      WHERE user_id = ${userId}
        AND log_date = ${date}
        AND routine_id = ANY(${steps.map((s) => s.id)})
    `;

    // Create a map of routine_id -> completed status
    const completionMap = {};
    completionStatus.forEach((log) => {
      completionMap[log.routine_id] = log.completed;
    });

    return Response.json({
      completionMap,
      date,
    });
  } catch (error) {
    console.error("Error fetching routine logs:", error);
    return Response.json(
      { error: "Failed to fetch routine logs" },
      { status: 500 },
    );
  }
}

// Toggle individual step completion
export async function POST(request) {
  const session = await auth();
  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = session.user.id;
  const body = await request.json();
  const { routineId, completed, date } = body;

  if (!routineId || typeof completed !== "boolean") {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }

  const logDate = date || new Date().toISOString().split("T")[0];

  try {
    // Verify the routine belongs to the user
    const routine = await sql`
      SELECT id FROM routines
      WHERE id = ${routineId}
        AND user_id = ${userId}
    `;

    if (routine.length === 0) {
      return Response.json({ error: "Routine not found" }, { status: 404 });
    }

    // Upsert the completion status
    await sql`
      INSERT INTO routine_step_logs (user_id, routine_id, log_date, completed)
      VALUES (${userId}, ${routineId}, ${logDate}, ${completed})
      ON CONFLICT (user_id, routine_id, log_date)
      DO UPDATE SET completed = ${completed}
    `;

    return Response.json({ success: true });
  } catch (error) {
    console.error("Error updating routine log:", error);
    return Response.json(
      { error: "Failed to update routine log" },
      { status: 500 },
    );
  }
}
