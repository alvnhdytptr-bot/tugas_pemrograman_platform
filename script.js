// Praktikum CRUD terintegrasi API
// API: JSONPlaceholder (https://jsonplaceholder.typicode.com)
// Resource "posts" dipakai sebagai data catatan: title = judul, body = isi.

const API_URL = "https://jsonplaceholder.typicode.com/posts";

// Data asli di server hanya punya id 1-100. Catatan baru yang kita buat
// tidak benar-benar disimpan oleh server (ini sifat JSONPlaceholder), jadi
// id-nya kita beri sendiri mulai dari 101 dan PUT/DELETE untuk id itu
// cukup diterapkan di tampilan.
const MAX_API_ID = 100;

const els = {
  form: document.getElementById("note-form"),
  formTitle: document.getElementById("form-title"),
  title: document.getElementById("title"),
  body: document.getElementById("body"),
  submit: document.getElementById("submit-btn"),
  cancel: document.getElementById("cancel-btn"),
  list: document.getElementById("note-list"),
  status: document.getElementById("list-status"),
  search: document.getElementById("search"),
  reload: document.getElementById("reload-btn"),
  toast: document.getElementById("toast"),
  count: document.getElementById("count"),
};

let notes = [];
let editingId = null;
let nextLocalId = MAX_API_ID + 1;
let loadState = "loading"; // "loading" | "error" | "ready"
let toastTimer;

/* ---------- Helper ---------- */

async function api(url, options = {}) {
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json; charset=UTF-8" },
    ...options,
  });
  if (!res.ok) throw new Error(`server membalas status ${res.status}`);
  return res.json();
}

function showToast(message, isError = false) {
  clearTimeout(toastTimer);
  els.toast.textContent = message;
  els.toast.classList.toggle("error", isError);
  els.toast.classList.add("show");
  toastTimer = setTimeout(() => els.toast.classList.remove("show"), 2800);
}

function resetForm() {
  editingId = null;
  els.form.reset();
  els.formTitle.textContent = "Tambah catatan";
  els.submit.textContent = "Simpan catatan";
  els.cancel.hidden = true;
}

/* ---------- READ ---------- */

async function loadNotes() {
  loadState = "loading";
  els.reload.disabled = true;
  render();
  try {
    notes = await api(`${API_URL}?_limit=12`);
    nextLocalId = MAX_API_ID + 1;
    resetForm();
    loadState = "ready";
  } catch (err) {
    notes = [];
    loadState = "error";
  } finally {
    els.reload.disabled = false;
    render();
  }
}

/* ---------- CREATE ---------- */

async function createNote({ title, body }) {
  // Server membalas sukses, tapi selalu memberi id 101, jadi id kita buat sendiri.
  await api(API_URL, {
    method: "POST",
    body: JSON.stringify({ title, body, userId: 1 }),
  });
  notes.unshift({ userId: 1, id: nextLocalId++, title, body });
  resetForm();
  render();
  showToast("Catatan ditambahkan");
}

/* ---------- UPDATE ---------- */

async function updateNote(id, { title, body }) {
  const current = notes.find((n) => n.id === id);
  if (!current) return;
  if (id <= MAX_API_ID) {
    await api(`${API_URL}/${id}`, {
      method: "PUT",
      body: JSON.stringify({ ...current, title, body }),
    });
  }
  current.title = title;
  current.body = body;
  resetForm();
  render();
  showToast("Perubahan disimpan");
}

function startEdit(id) {
  const note = notes.find((n) => n.id === id);
  if (!note) return;
  editingId = id;
  els.title.value = note.title;
  els.body.value = note.body;
  els.formTitle.textContent = "Edit catatan";
  els.submit.textContent = "Simpan perubahan";
  els.cancel.hidden = false;
  render();
  els.form.scrollIntoView({ behavior: "smooth", block: "nearest" });
  els.title.focus();
}

/* ---------- DELETE ---------- */

async function deleteNote(id) {
  if (!window.confirm("Hapus catatan ini?")) return;
  try {
    if (id <= MAX_API_ID) {
      await api(`${API_URL}/${id}`, { method: "DELETE" });
    }
    notes = notes.filter((n) => n.id !== id);
    if (editingId === id) resetForm();
    render();
    showToast("Catatan dihapus");
  } catch (err) {
    showToast(`Gagal menghapus: ${err.message}`, true);
  }
}

/* ---------- Tampilan ---------- */

function buildNote(note) {
  const li = document.createElement("li");
  li.className = "note" + (note.id === editingId ? " is-editing" : "");

  const h3 = document.createElement("h3");
  h3.textContent = note.title;

  const p = document.createElement("p");
  p.textContent = note.body;

  const meta = document.createElement("span");
  meta.className = "meta";
  meta.textContent = `Catatan #${note.id}`;
  if (note.id > MAX_API_ID) {
    const badge = document.createElement("span");
    badge.className = "badge";
    badge.textContent = "baru";
    meta.append(badge);
  }

  const actions = document.createElement("div");
  actions.className = "note-actions";

  const editBtn = document.createElement("button");
  editBtn.type = "button";
  editBtn.className = "btn";
  editBtn.dataset.action = "edit";
  editBtn.dataset.id = note.id;
  editBtn.textContent = "Edit";

  const delBtn = document.createElement("button");
  delBtn.type = "button";
  delBtn.className = "btn danger";
  delBtn.dataset.action = "delete";
  delBtn.dataset.id = note.id;
  delBtn.textContent = "Hapus";

  actions.append(editBtn, delBtn);

  const foot = document.createElement("div");
  foot.className = "note-foot";
  foot.append(meta, actions);

  li.append(h3, p, foot);
  return li;
}

function render() {
  els.list.replaceChildren();
  els.status.classList.remove("error");

  if (loadState === "loading") {
    els.status.textContent = "Memuat catatan...";
    els.count.textContent = "";
    return;
  }
  if (loadState === "error") {
    els.status.textContent =
      "Catatan gagal dimuat. Periksa koneksi internet, lalu klik Muat ulang.";
    els.status.classList.add("error");
    els.count.textContent = "";
    return;
  }

  const q = els.search.value.trim().toLowerCase();
  const visible = notes.filter(
    (n) => n.title.toLowerCase().includes(q) || n.body.toLowerCase().includes(q)
  );

  els.count.textContent = `(${visible.length})`;

  if (visible.length === 0) {
    els.status.textContent = q
      ? "Tidak ada catatan yang cocok dengan pencarian."
      : "Belum ada catatan. Tambahkan lewat formulir.";
    return;
  }

  els.status.textContent = "";
  els.list.append(...visible.map(buildNote));
}

/* ---------- Event ---------- */

els.form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const title = els.title.value.trim();
  const body = els.body.value.trim();

  if (!title || !body) {
    showToast("Judul dan isi catatan wajib diisi.", true);
    return;
  }

  els.submit.disabled = true;
  try {
    if (editingId === null) {
      await createNote({ title, body });
    } else {
      await updateNote(editingId, { title, body });
    }
  } catch (err) {
    showToast(`Gagal menyimpan: ${err.message}`, true);
  } finally {
    els.submit.disabled = false;
  }
});

els.cancel.addEventListener("click", () => {
  resetForm();
  render();
});

els.reload.addEventListener("click", loadNotes);
els.search.addEventListener("input", render);

els.list.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-action]");
  if (!btn) return;
  const id = Number(btn.dataset.id);
  if (btn.dataset.action === "edit") startEdit(id);
  if (btn.dataset.action === "delete") deleteNote(id);
});

loadNotes();