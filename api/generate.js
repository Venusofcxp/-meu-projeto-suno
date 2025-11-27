// api/generate.js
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
    const SUNO_API_KEY = process.env.SUNO_API_KEY;
    if (!SUNO_API_KEY) {
      return res.status(500).json({ code: 500, msg: "Missing SUNO_API_KEY env var" });
    }

    const body = req.body || {};
    const { prompt, title, style, model = "V5", instrumental = false, customMode = true } = body;

    if (!prompt && !instrumental) {
      return res.status(400).json({ code: 400, msg: "Missing prompt (required when instrumental=false)" });
    }

    // Build callback URL dynamically (so same deployment host works)
    const proto = req.headers["x-forwarded-proto"] || req.protocol || "https";
    const host = req.headers["x-forwarded-host"] || req.headers.host;
    const CALLBACK_URL = `${proto}://${host}/api/callback`;

    const payload = {
      prompt: prompt || "",
      style: style || "",
      title: title || (instrumental ? "Untitled Instrumental" : "Untitled"),
      customMode: !!customMode,
      instrumental: !!instrumental,
      model,
      callBackUrl: CALLBACK_URL
    };

    // Call Suno API
    const sunoRes = await fetch("https://api.sunoapi.org/api/v1/generate", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${SUNO_API_KEY}`
      },
      body: JSON.stringify(payload),
    });

    const text = await sunoRes.text();
    let data;
    try { data = JSON.parse(text); } catch (e) { data = { raw: text }; }

    // Try common taskId shapes
    const taskId =
      data?.data?.taskId ||
      data?.data?.id ||
      data?.taskId ||
      data?.id ||
      (Array.isArray(data?.data) && data.data[0]?.taskId) ||
      null;

    // Save initial record in in-memory store
    global.__SUNO_TASKS = global.__SUNO_TASKS || {};
    if (taskId) {
      global.__SUNO_TASKS[taskId] = {
        status: "processing",
        prompt: payload.prompt,
        title: payload.title,
        style: payload.style,
        createdAt: new Date().toISOString(),
        rawResponse: data
      };
    }

    return res.status(200).json({
      code: 200,
      msg: "success",
      data: { taskId, raw: data }
    });

  } catch (err) {
    console.error("generate error:", err);
    return res.status(500).json({ code: 500, msg: "Error calling Suno", error: String(err) });
  }
}
