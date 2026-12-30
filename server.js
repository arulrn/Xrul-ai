require("dotenv").config();
const express = require("express");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
const BASE = "https://coarena.ai/api/v1";
const API_KEY = process.env.COARENA_API_KEY;

app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));

function authHeaders() {
  return {
    "Authorization": `Bearer ${API_KEY}`,
    "Content-Type": "application/json"
  };
}

app.get("/api/models", async (_req, res) => {
  if (!API_KEY) return res.status(500).json({ error: "COARENA_API_KEY belum diatur di file .env." });
  try {
    const upstream = await fetch(`${BASE}/models`, { headers: authHeaders() });
    const body = await upstream.text();
    res.status(upstream.status).type("application/json").send(body);
  } catch (err) {
    res.status(502).json({ error: "Gagal mengambil daftar model dari Coarena.", detail: err.message });
  }
});

app.post("/api/chat", async (req, res) => {
  if (!API_KEY) return res.status(500).json({ error: "COARENA_API_KEY belum diatur di file .env." });
  const { model, messages } = req.body || {};
  if (!model || !Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: "Model dan messages wajib diisi." });
  }
  try {
    const upstream = await fetch(`${BASE}/chat/completions`, {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify({ model, messages, stream: true })
    });
    if (!upstream.ok) {
      const detail = await upstream.text();
      return res.status(upstream.status).json({ error: "Coarena menolak permintaan chat.", detail });
    }
    res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    if (upstream.body) {
      const reader = upstream.body.getReader();
      const decoder = new TextDecoder();
      try {
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          res.write(decoder.decode(value, { stream: true }));
        }
      } finally {
        res.end();
      }
    } else {
      res.end();
    }
  } catch (err) {
    if (!res.headersSent) res.status(502).json({ error: "Koneksi ke Coarena gagal.", detail: err.message });
    else res.end();
  }
});

app.listen(PORT, () => {
  console.log(`Coarena AI berjalan di http://localhost:${PORT}`);
});