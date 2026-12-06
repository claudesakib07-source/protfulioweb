/* ---------- Helpers: turn any video link into embed + thumbnail ---------- */
function parseVideo(url) {
  let m;
  if ((m = url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{11})/))) {
    return { type: "iframe", src: `https://www.youtube.com/embed/${m[1]}?autoplay=1&rel=0`, thumb: `https://img.youtube.com/vi/${m[1]}/hqdefault.jpg` };
  }
  if ((m = url.match(/vimeo\.com\/(?:video\/)?(\d+)/))) {
    return { type: "iframe", src: `https://player.vimeo.com/video/${m[1]}?autoplay=1` };
  }
  if ((m = url.match(/drive\.google\.com\/file\/d\/([\w-]+)/))) {
    return { type: "iframe", src: `https://drive.google.com/file/d/${m[1]}/preview`, thumb: `https://drive.google.com/thumbnail?id=${m[1]}&sz=w1000` };
  }
  return { type: "video", src: url };
}

/* ---------- Render work grid ---------- */
const grid = document.getElementById("workGrid");
PROJECTS.forEach((p, i) => {
  const v = parseVideo(p.video);
  const thumb = p.thumb || v.thumb;
  const card = document.createElement("article");
  card.className = "card reveal";
  card.dataset.cat = p.category;
  card.dataset.index = i;
  card.innerHTML = `
    <div class="card__media">
      <span class="card__num">${String(i + 1).padStart(2, "0")}</span>
      ${thumb
        ? `<img src="${thumb}" alt="${p.title}" loading="lazy" />`
        : v.type === "video"
          ? `<video src="${p.video}#t=0.5" muted playsinline preload="metadata" style="width:100%;height:100%;object-fit:cover"></video>`
          : `<div class="card__placeholder">${p.category}</div>`}
    </div>
    <div class="card__info">
      <h3 class="card__title">${p.title}</h3>
      <div class="card__meta">${p.client}<br/>${p.year}</div>
    </div>`;
  card.addEventListener("click", () => openModal(p));
  grid.appendChild(card);
});

/* ---------- Filters ---------- */
document.getElementById("filters").addEventListener("click", (e) => {
  const btn = e.target.closest("button");
  if (!btn) return;
  document.querySelectorAll("#filters button").forEach((b) => b.classList.toggle("active", b === btn));
  const f = btn.dataset.filter;
  grid.querySelectorAll(".card").forEach((c) => c.classList.toggle("hide", f !== "all" && c.dataset.cat !== f));
});

/* ---------- Modal ---------- */
const modal = document.getElementById("modal");
const media = document.getElementById("modalMedia");
function openModal(p) {
  const v = parseVideo(p.video);
  media.innerHTML = v.type === "iframe"
    ? `<iframe src="${v.src}" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe>`
    : `<video src="${v.src}" controls autoplay playsinline></video>`;
  document.getElementById("modalInfo").innerHTML = `${p.title}<span>${p.client} · ${p.year}</span>`;
  modal.classList.add("open");
  document.body.style.overflow = "hidden";
}
function closeModal() {
  modal.classList.remove("open");
  media.innerHTML = "";
  document.body.style.overflow = "";
}
document.getElementById("modalClose").addEventListener("click", closeModal);
modal.addEventListener("click", (e) => { if (e.target === modal) closeModal(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeModal(); });

/* ---------- Preloader ---------- */
document.body.classList.add("loading");
const loader = document.getElementById("loader");
const loaderCount = document.getElementById("loaderCount");
let n = 0;
const tick = setInterval(() => {
  n = Math.min(100, n + Math.ceil(Math.random() * 9));
  loaderCount.textContent = n;
  if (n === 100) {
    clearInterval(tick);
    setTimeout(() => {
      loader.classList.add("done");
      document.body.classList.remove("loading");
      document.body.classList.add("ready");
    }, 250);
  }
}, 40);

/* ---------- Scroll reveal + counters ---------- */
const io = new IntersectionObserver((entries) => {
  entries.forEach((en) => {
    if (!en.isIntersecting) return;
    en.target.classList.add("in");
    en.target.querySelectorAll("[data-count]").forEach(countUp);
    io.unobserve(en.target);
  });
}, { threshold: 0.15 });
document.querySelectorAll(".reveal").forEach((el) => io.observe(el));

function countUp(el) {
  const target = +el.dataset.count;
  const start = performance.now();
  const step = (t) => {
    const k = Math.min(1, (t - start) / 1600);
    el.textContent = Math.round(target * (1 - Math.pow(1 - k, 3)));
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/* ---------- Custom cursor ---------- */
const cursor = document.getElementById("cursor");
let cx = 0, cy = 0, tx = 0, ty = 0;
window.addEventListener("mousemove", (e) => { tx = e.clientX; ty = e.clientY; });
(function loop() {
  cx += (tx - cx) * 0.18; cy += (ty - cy) * 0.18;
  cursor.style.transform = `translate(${cx}px, ${cy}px) translate(-50%, -50%)`;
  requestAnimationFrame(loop);
})();
document.addEventListener("mouseover", (e) => {
  cursor.classList.toggle("play", !!e.target.closest(".card"));
  cursor.classList.toggle("hover", !!e.target.closest("a, button") && !e.target.closest(".card"));
});

/* ---------- Hero parallax ---------- */
const heroBg = document.querySelector(".hero__bg");
window.addEventListener("scroll", () => {
  const y = window.scrollY;
  if (y < window.innerHeight) heroBg.style.transform = `scale(1.1) translateY(${y * 0.25}px)`;
}, { passive: true });

/* ---------- Mobile nav ---------- */
const nav = document.getElementById("nav");
document.getElementById("navToggle").addEventListener("click", () => nav.classList.toggle("open"));
document.querySelectorAll("#navLinks a").forEach((a) => a.addEventListener("click", () => nav.classList.remove("open")));

document.getElementById("year").textContent = new Date().getFullYear();
