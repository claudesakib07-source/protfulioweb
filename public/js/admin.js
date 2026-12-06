const API = "/api/projects";
let key = sessionStorage.getItem("adminKey") || "";
let items = [];

const $ = (id) => document.getElementById(id);
const form = $("form");

/* ---------- Login ---------- */
async function checkKey(k) {
  const r = await fetch(`${API}/auth/check`, { method: "POST", headers: { "x-admin-key": k } });
  return r.ok;
}
$("login").addEventListener("submit", async (e) => {
  e.preventDefault();
  const k = $("pw").value;
  if (await checkKey(k)) {
    key = k;
    sessionStorage.setItem("adminKey", k);
    showApp();
  } else {
    $("loginMsg").textContent = "Wrong password";
    $("loginMsg").className = "msg err";
  }
});
async function showApp() {
  $("login").classList.add("hidden");
  $("app").classList.remove("hidden");
  await load();
}
if (key) checkKey(key).then((ok) => (ok ? showApp() : sessionStorage.removeItem("adminKey")));

/* ---------- List ---------- */
async function load() {
  items = await (await fetch(API)).json();
  $("count").textContent = `(${items.length})`;
  $("list").innerHTML = items.map((p, i) => {
    const thumb = p.thumb || parseVideo(p.video).thumb;
    return `
      <div class="item">
        ${thumb ? `<img src="${escapeHtml(thumb)}" alt="" />` : `<div class="ph">${p.video.startsWith("/uploads/") ? "MP4" : "▶"}</div>`}
        <div>
          <h3>${escapeHtml(p.title)}</h3>
          <p><span class="tag">${escapeHtml(p.category)}</span>${escapeHtml(p.client)} · ${escapeHtml(p.year)}</p>
          <p><a href="${escapeHtml(p.video)}" target="_blank">${escapeHtml(p.video)}</a></p>
        </div>
        <div class="actions">
          <button class="ghost" data-act="up" data-i="${i}" ${i === 0 ? "disabled" : ""}>↑</button>
          <button class="ghost" data-act="down" data-i="${i}" ${i === items.length - 1 ? "disabled" : ""}>↓</button>
          <button class="ghost" data-act="edit" data-i="${i}">Edit</button>
          <button class="danger" data-act="del" data-i="${i}">Delete</button>
        </div>
      </div>`;
  }).join("") || `<p>No work yet. Add your first project.</p>`;
}

$("list").addEventListener("click", async (e) => {
  const b = e.target.closest("button[data-act]");
  if (!b) return;
  const i = +b.dataset.i, p = items[i];
  if (b.dataset.act === "del") {
    if (!confirm(`Delete "${p.title}"?`)) return;
    await fetch(`${API}/${p.id}`, { method: "DELETE", headers: { "x-admin-key": key } });
    load();
  } else if (b.dataset.act === "edit") {
    $("editId").value = p.id;
    form.title.value = p.title; form.client.value = p.client; form.category.value = p.category; form.year.value = p.year;
    form.video.value = p.video.startsWith("/uploads/") ? "" : p.video;
    $("formTitle").textContent = "Edit work";
    $("cancelEdit").classList.remove("hidden");
    window.scrollTo({ top: 0, behavior: "smooth" });
  } else {
    const ids = items.map((x) => x.id);
    const j = b.dataset.act === "up" ? i - 1 : i + 1;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    await fetch(`${API}/order`, { method: "PUT", headers: { "x-admin-key": key, "Content-Type": "application/json" }, body: JSON.stringify({ ids }) });
    load();
  }
});

function resetForm() {
  form.reset();
  $("editId").value = "";
  $("formTitle").textContent = "Add work";
  $("cancelEdit").classList.add("hidden");
}
$("cancelEdit").addEventListener("click", resetForm);

/* ---------- Save (with upload progress) ---------- */
form.addEventListener("submit", (e) => {
  e.preventDefault();
  const id = $("editId").value;
  const fd = new FormData(form);
  if (!fd.get("videoFile")?.size) fd.delete("videoFile");
  if (!fd.get("thumbFile")?.size) fd.delete("thumbFile");
  if (!fd.get("video")) fd.delete("video");
  if (!id && !fd.has("video") && !fd.has("videoFile")) return setMsg("Give a video link or choose a video file", true);

  const xhr = new XMLHttpRequest();
  xhr.open(id ? "PATCH" : "POST", id ? `${API}/${id}` : API);
  xhr.setRequestHeader("x-admin-key", key);
  const bar = $("progress");
  bar.style.display = "block"; bar.value = 0; $("saveBtn").disabled = true;
  xhr.upload.onprogress = (ev) => ev.lengthComputable && (bar.value = (ev.loaded / ev.total) * 100);
  xhr.onloadend = () => {
    bar.style.display = "none"; $("saveBtn").disabled = false;
    if (xhr.status >= 200 && xhr.status < 300) {
      setMsg(id ? "Updated ✓" : "Added ✓ — it's live on the site");
      resetForm(); load();
    } else {
      let m = "Something went wrong";
      try { const r = JSON.parse(xhr.responseText); m = Array.isArray(r.message) ? r.message.join(", ") : r.message; } catch {}
      setMsg(m, true);
    }
  };
  xhr.send(fd);
});
function setMsg(t, err) { $("msg").textContent = t; $("msg").className = "msg " + (err ? "err" : "ok"); }
