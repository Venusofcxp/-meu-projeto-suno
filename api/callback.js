// api/callback.js
export default async function handler(req, res) {
  // CORS
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type,Authorization");

  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") {
    return res.status(405).json({ code: 405, msg: "Method Not Allowed" });
  }

  try {
    const body = req.body || {};

    // Try to detect task id and audio URL from callback payload (handles multiple shapes)
    const taskId =
      body.taskId ||
      body?.data?.taskId ||
      body?.data?.id ||
      body?.id ||
      body?.task_id ||
      (body?.data && (body.data.taskId || body.data.id)) ||
      null;

    const audioUrl =
      body.audioUrl ||
      body?.data?.audioUrl ||
      body?.data?.audio_url ||
      body?.audio_url ||
      (body?.result && body.result.audioUrl) ||
      null;

    const status = body.status || body?.data?.status || (audioUrl ? "finished" : "processing") || "unknown";

    // ensure store
    global.__SUNO_TASKS = global.__SUNO_TASKS || {};

    if (!taskId) {
      // store raw callback for debugging under generated id
      const debugId = `callback_${Date.now()}`;
      global.__SUNO_TASKS[debugId] = {
        status,
        audioUrl,
        raw: body,
        createdAt: new Date().toISOString()
      };
      console.warn("Callback without taskId received, saved as:", debugId);
      return res.status(200).json({ ok: true, note: "no taskId, saved raw" });
    }

    const existing = global.__SUNO_TASKS[taskId] || {};
    global.__SUNO_TASKS[taskId] = {
      ...existing,
      status,
      audioUrl: audioUrl || existing.audioUrl || null,
      raw: body,
      updatedAt: new Date().toISOString()
    };

    console.log("Callback saved for task:", taskId, "status:", status, "audioUrl:", audioUrl);
    return res.status(200).json({ ok: true });

  } catch (err) {
    console.error("callback error:", err);
    return res.status(500).json({ code: 500, msg: "Callback handler error", error: String(err) });
  }
}
