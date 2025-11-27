// api/get.js
export default async function handler(req, res) {
  // CORS
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type,Authorization");

  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "GET") {
    return res.status(405).json({ code: 405, msg: "Method Not Allowed" });
  }

  try {
    // Google Studio / front-end may send ?ids=TASKID
    const ids = req.query.ids || req.query.id || req.query.taskId;
    if (!ids) {
      return res.status(400).json({ code: 400, msg: "Missing ids query parameter" });
    }

    const taskId = Array.isArray(ids) ? ids[0] : ids;

    global.__SUNO_TASKS = global.__SUNO_TASKS || {};
    const task = global.__SUNO_TASKS[taskId];

    if (!task) {
      // unknown -> signal still processing (Studio will keep polling)
      return res.status(200).json({
        code: 200,
        data: {
          taskId,
          status: "processing"
        }
      });
    }

    return res.status(200).json({
      code: 200,
      data: {
        taskId,
        status: task.status || "processing",
        audioUrl: task.audioUrl || null,
        meta: {
          title: task.title || null,
          style: task.style || null,
          createdAt: task.createdAt || null,
          updatedAt: task.updatedAt || null
        }
      }
    });

  } catch (err) {
    console.error("get error:", err);
    return res.status(500).json({ code: 500, msg: "Error reading task", error: String(err) });
  }
}
