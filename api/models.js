module.exports = async function handler(req, res) {
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });
  const key = process.env.COARENA_API_KEY;
  if (!key) return res.status(500).json({ error: "Environment variable COARENA_API_KEY belum diatur." });
  try {
    const upstream = await fetch("https://coarena.ai/api/v1/models", {
      headers: { Authorization: `Bearer ${key}` }
    });
    const body = await upstream.text();
    res.status(upstream.status).setHeader("Content-Type", "application/json");
    return res.send(body);
  } catch (e) {
    return res.status(502).json({ error: "Gagal mengambil model dari Coarena." });
  }
};
