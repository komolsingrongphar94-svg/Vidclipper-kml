const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Allow-Methods": "POST, OPTIONS"
};

exports.handler = async (event) => {
  if (event.httpMethod === "OPTIONS") return { statusCode: 204, headers: corsHeaders, body: "" };
  if (event.httpMethod !== "POST") return { statusCode: 405, headers: corsHeaders, body: JSON.stringify({ error: "Use POST." }) };

  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) return { statusCode: 500, headers: corsHeaders, body: JSON.stringify({ error: "Gemini key is missing. Add GEMINI_API_KEY in Netlify environment variables and redeploy." }) };

    const body = JSON.parse(event.body || "{}");
    const duration = Number(body.duration);
    const frames = body.frames;
    if (!Number.isFinite(duration) || !Array.isArray(frames) || frames.length < 2 || frames.length > 24) {
      return { statusCode: 400, headers: corsHeaders, body: JSON.stringify({ error: "Invalid frame data. Please select the video again." }) };
    }

    const parts = [{
      text: `You are an expert short-form video editor. The full video duration is ${duration.toFixed(2)} seconds.
The following images are sampled from this same video. Each image is labeled with its exact timestamp.
Find up to 5 compelling, self-contained highlight moments suitable for TikTok, YouTube Shorts or Reels.
Prefer action, surprising events, emotional reactions, punchlines, strong visual changes or exciting gameplay.
Do not invent events that are not visible. Use timestamps that fall within the full video.
Each clip should usually be 8 to 35 seconds. Make clips non-overlapping when possible. If the video is short, return fewer clips.
Return ONLY valid JSON in this exact shape:
{"clips":[{"start":12.0,"end":30.0,"reason":"Short factual explanation"}]}
The end must be a numeric timestamp greater than start.`
    }];

    for (const frame of frames) {
      if (typeof frame.data !== "string" || frame.data.length > 900000) continue;
      parts.push({ text: `Frame timestamp: ${Number(frame.timestamp).toFixed(2)} seconds` });
      parts.push({ inline_data: { mime_type: "image/jpeg", data: frame.data } });
    }

    const response = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=" + encodeURIComponent(apiKey), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts }],
        generationConfig: { responseMimeType: "application/json", temperature: 0.2 }
      })
    });
    const result = await response.json();
    if (!response.ok) {
      const message = result?.error?.message || `Gemini API error (${response.status})`;
      return { statusCode: 502, headers: corsHeaders, body: JSON.stringify({ error: message }) };
    }

    const raw = result?.candidates?.[0]?.content?.parts?.map(p => p.text || "").join("") || "";
    let parsed;
    try { parsed = JSON.parse(raw); }
    catch { return { statusCode: 502, headers: corsHeaders, body: JSON.stringify({ error: "Gemini returned an unreadable result. Please try again." }) }; }

    const clips = (Array.isArray(parsed.clips) ? parsed.clips : [])
      .map(c => ({
        start: Math.max(0, Number(c.start)),
        end: Math.min(duration, Number(c.end)),
        reason: String(c.reason || "AI-selected highlight").slice(0, 180)
      }))
      .filter(c => Number.isFinite(c.start) && Number.isFinite(c.end) && c.end > c.start + 1 && c.start < duration)
      .slice(0, 5);

    return { statusCode: 200, headers: { ...corsHeaders, "Content-Type": "application/json" }, body: JSON.stringify({ clips }) };
  } catch (error) {
    return { statusCode: 500, headers: corsHeaders, body: JSON.stringify({ error: error.message || "Unexpected server error." }) };
  }
};