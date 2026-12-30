module.exports = async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  const key = process.env.COARENA_API_KEY;
  if (!key) return res.status(500).json({ error: "Environment variable COARENA_API_KEY belum diatur." });
  const { model, messages } = req.body || {};
  if (!model || !Array.isArray(messages) || !messages.length) {
    return res.status(400).json({ error: "Model dan messages wajib diisi." });
  }
  try {
    const upstream = await fetch("https://coarena.ai/api/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model, messages, stream: true })
    });
    if (!upstream.ok) {
      const detail = await upstream.text();
      return res.status(upstream.status).json({ error: "Coarena menolak permintaan chat.", detail });
    }
    res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    const reader = upstream.body.getReader();
    const decoder = new TextDecoder();
    try {
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        res.write(decoder.decode(value, { stream: true }));
      }
    } finally { res.end(); }
  } catch (e) {
    if (!res.headersSent) return res.status(502).json({ error: "Koneksi ke Coarena gagal." });
    res.end();
  }
};
