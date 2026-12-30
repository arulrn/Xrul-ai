const $ = (s) => document.querySelector(s);
const modelSelect = $("#modelSelect"), promptBox = $("#prompt"), messagesEl = $("#messages");
const welcome = $("#welcome"), sendBtn = $("#sendBtn"), historyEl = $("#history");
let messages = [], chats = [], busy = false;

async function loadModels() {
  try {
    const r = await fetch("/api/models");
    const data = await r.json();
    if (!r.ok) throw new Error(data.error || "Tidak bisa memuat model");
    const models = data.data || data.models || [];
    modelSelect.innerHTML = "";
    models.forEach(m => {
      const id = typeof m === "string" ? m : m.id;
      if (!id) return;
      const opt = document.createElement("option");
      opt.value = id; opt.textContent = id; modelSelect.appendChild(opt);
    });
    if (!modelSelect.options.length) throw new Error("Daftar model kosong dari API.");
  } catch (e) {
    modelSelect.innerHTML = '<option value="">Model gagal dimuat</option>';
    addSystemNotice("Gagal memuat model: " + e.message + " Pastikan API key sudah diisi di .env lalu jalankan ulang server.");
  }
}

function addSystemNotice(text) {
  const p = document.createElement("p"); p.className = "typing"; p.textContent = text; messagesEl.appendChild(p);
}
function addMessage(role, content, addActions = false) {
  welcome.hidden = true;
  const wrap = document.createElement("div"); wrap.className = "message " + role;
  const avatar = document.createElement("div"); avatar.className = "avatar"; avatar.textContent = role === "user" ? "U" : "✳";
  const body = document.createElement("div"); body.className = "message-body"; body.textContent = content;
  wrap.append(avatar, body); messagesEl.appendChild(wrap);
  if (addActions) {
    const actions = document.createElement("div"); actions.className = "message-actions";
    const copy = document.createElement("button"); copy.className = "copy-btn"; copy.textContent = "Salin";
    copy.onclick = async () => { await navigator.clipboard.writeText(content); copy.textContent = "Tersalin"; setTimeout(() => copy.textContent = "Salin", 1200); };
    actions.append(copy); body.append(actions);
  }
  wrap.scrollIntoView({ behavior: "smooth", block: "end" });
  return body;
}
function updateHistory() {
  historyEl.innerHTML = "";
  if (!chats.length) { historyEl.innerHTML = '<p class="empty-history">Belum ada percakapan</p>'; return; }
  chats.slice().reverse().forEach((c, i) => {
    const b = document.createElement("button"); b.className = "history-item"; b.textContent = c.title;
    b.onclick = () => { messages = c.messages.map(x => ({...x})); renderChat(); };
    historyEl.appendChild(b);
  });
}
function renderChat() {
  messagesEl.innerHTML = ""; welcome.hidden = messages.length > 0;
  messages.forEach(m => addMessage(m.role, m.content, m.role === "assistant"));
}
function saveChat() {
  if (!messages.length) return;
  const title = (messages.find(m => m.role === "user")?.content || "Percakapan").slice(0, 42);
  chats = chats.filter(c => c.id !== activeChatId);
  chats.push({ id: activeChatId, title, messages: messages.map(x => ({...x})) });
  updateHistory();
}
let activeChatId = Date.now();

async function sendMessage(text) {
  if (!text.trim() || busy) return;
  const model = modelSelect.value;
  if (!model) { addSystemNotice("Pilih model AI terlebih dahulu."); return; }
  busy = true; sendBtn.disabled = true;
  messages.push({ role: "user", content: text.trim() });
  addMessage("user", text.trim());
  promptBox.value = ""; promptBox.style.height = "auto";
  const assistantBody = addMessage("assistant", "");
  assistantBody.classList.add("typing");
  const payloadMessages = messages.map(m => ({ role: m.role, content: m.content }));
  let full = "", buffer = "";
  try {
    const response = await fetch("/api/chat", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model, messages: payloadMessages })
    });
    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.detail || err.error || `HTTP ${response.status}`);
    }
    const reader = response.body.getReader(), decoder = new TextDecoder();
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n"); buffer = lines.pop();
      for (const line of lines) {
        if (!line.startsWith("data:")) continue;
        const data = line.slice(5).trim();
        if (data === "[DONE]") continue;
        try {
          const chunk = JSON.parse(data);
          const delta = chunk.choices?.[0]?.delta?.content;
          if (typeof delta === "string") { full += delta; assistantBody.textContent = full; }
        } catch (_) {}
      }
      assistantBody.scrollIntoView({ behavior: "smooth", block: "end" });
    }
    if (!full) full = "Model tidak mengirimkan teks jawaban.";
    assistantBody.textContent = full;
    messages.push({ role: "assistant", content: full });
    const actions = document.createElement("div"); actions.className = "message-actions";
    const copy = document.createElement("button"); copy.className = "copy-btn"; copy.textContent = "Salin";
    copy.onclick = async () => { await navigator.clipboard.writeText(full); copy.textContent = "Tersalin"; setTimeout(() => copy.textContent = "Salin", 1200); };
    actions.append(copy); assistantBody.append(actions);
    saveChat();
  } catch (e) {
    assistantBody.textContent = "Terjadi kesalahan: " + e.message;
    messages.pop();
  } finally {
    assistantBody.classList.remove("typing"); busy = false; sendBtn.disabled = false; promptBox.focus();
  }
}

$("#chatForm").addEventListener("submit", e => { e.preventDefault(); sendMessage(promptBox.value); });
promptBox.addEventListener("input", () => { promptBox.style.height = "auto"; promptBox.style.height = Math.min(promptBox.scrollHeight, 180) + "px"; });
promptBox.addEventListener("keydown", e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); $("#chatForm").requestSubmit(); } });
$("#newChat").onclick = () => { messages = []; activeChatId = Date.now(); renderChat(); $("#sidebar").classList.remove("open"); promptBox.focus(); };
$("#themeBtn").onclick = () => document.body.classList.toggle("light");
$("#menuBtn").onclick = () => $("#sidebar").classList.toggle("open");
document.querySelectorAll(".suggestion").forEach(b => b.onclick = () => { promptBox.value = b.dataset.prompt; promptBox.focus(); });
loadModels();
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(() => {}));
}
