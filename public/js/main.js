/* ---------- Smooth scroll (Lenis, same library the reference uses) ---------- */
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const lenis = window.Lenis && !reduceMotion
  ? new Lenis({ lerp: 0.075, wheelMultiplier: 0.9, touchMultiplier: 1.4, smoothWheel: true })
  : null;
if (lenis) {
  const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
  requestAnimationFrame(raf);
  lenis.stop(); // locked until "Enter"
}
function lockScroll(on) {
  document.body.classList.toggle("is-locked", on);
  if (lenis) on ? lenis.stop() : lenis.start();
}
// Anchor links glide instead of jumping
document.addEventListener("click", (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (!a) return;
  const target = a.getAttribute("href") === "#top" ? 0 : document.querySelector(a.getAttribute("href"));
  if (target === null) return;
  e.preventDefault();
  document.body.classList.remove("menu-open");
  if (lenis) { lenis.start(); lenis.scrollTo(target, { duration: 1.8, easing: (t) => 1 - Math.pow(1 - t, 4) }); }
  else if (target === 0) scrollTo({ top: 0, behavior: "smooth" });
  else target.scrollIntoView({ behavior: "smooth" });
});

/* ---------- Intro / Enter ---------- */
const intro = document.getElementById("intro");
document.getElementById("enterBtn").addEventListener("click", () => {
  intro.classList.add("out");
  lockScroll(false);
  setTimeout(() => document.querySelector(".hero").classList.add("in"), 300);
});

/* ---------- Menu ---------- */
document.getElementById("menuBtn").addEventListener("click", () => {
  const open = document.body.classList.toggle("menu-open");
  if (lenis) open ? lenis.stop() : lenis.start();
});

/* ---------- Split headings into letters ---------- */
document.querySelectorAll(".split").forEach((el) => {
  const lines = el.innerHTML.split(/<br\s*\/?>/i);
  let n = 0;
  el.innerHTML = lines
    .map((line) => line.trim().split(/\s+/).map((word) => `<span class="split-wrap">${[...word].map((c) =>
      `<span class="ch" style="transition-delay:${n++ * 0.04}s">${c}</span>`).join("")}</span>`).join(" "))
    .join("<br/>");
});

/* ---------- Work (loaded from NestJS API) ---------- */
const grid = document.getElementById("workGrid");
let projects = [];

async function loadWork() {
  try {
    if (window.DEMO_PROJECTS) throw new Error("demo");
    const res = await fetch("/api/projects");
    projects = await res.json();
  } catch {
    projects = window.DEMO_PROJECTS || [];
  }
  renderWork();
}

function renderWork() {
  if (!projects.length) {
    grid.innerHTML = `<p class="work__empty">New work coming soon.</p>`;
    return;
  }
  grid.innerHTML = "";
  projects.forEach((p, i) => {
    const v = parseVideo(p.video);
    const thumb = window.DEMO_MODE ? null : p.thumb || v.thumb;
    const ph = `<div class="card__ph card__ph--${i % 3}"><span>${escapeHtml(p.category)}</span></div>`;
    const card = document.createElement("article");
    card.className = "card reveal";
    card.dataset.cat = p.category;
    card.innerHTML = `
      <div class="card__media">
        ${thumb
          ? `<img src="${escapeHtml(thumb)}" alt="${escapeHtml(p.title)}" loading="lazy" onerror="this.outerHTML=this.dataset.ph" data-ph="${escapeHtml(ph)}" />`
          : v.type === "video"
            ? `<video src="${escapeHtml(p.video)}#t=0.5" muted playsinline preload="metadata"></video>`
            : ph}
        <span class="card__play">Play</span>
      </div>
      <div class="card__info">
        <h3 class="card__title">${escapeHtml(p.title)}</h3>
        <div class="card__meta"><span class="accent">${escapeHtml(p.client)}</span><small>${String(i + 1).padStart(2, "0")} · ${escapeHtml(p.year)}</small></div>
      </div>`;
    card.addEventListener("click", () => openModal(p));
    grid.appendChild(card);
    io.observe(card);
  });
}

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
  media.innerHTML = window.DEMO_MODE
    ? `<div class="modal__demo"><p class="accent">Preview mode — videos play on the live site.</p><a class="btn btn--light" href="${escapeHtml(p.video)}" target="_blank" rel="noopener"><span>Open video ↗</span></a></div>`
    : v.type === "iframe"
    ? `<iframe src="${escapeHtml(v.src)}" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe>`
    : `<video src="${escapeHtml(v.src)}" controls autoplay playsinline></video>`;
  document.getElementById("modalInfo").innerHTML = `<span>${escapeHtml(p.title)}</span><span class="accent">${escapeHtml(p.client)} — ${escapeHtml(p.year)}</span>`;
  modal.classList.add("open");
  lockScroll(true);
}
function closeModal() {
  if (!modal.classList.contains("open")) return;
  modal.classList.remove("open");
  lockScroll(false);
  setTimeout(() => (media.innerHTML = ""), 500);
}
document.getElementById("modalClose").addEventListener("click", closeModal);
document.addEventListener("keydown", (e) => e.key === "Escape" && closeModal());
document.querySelectorAll("[data-play-reel]").forEach((b) =>
  b.addEventListener("click", () => openModal({ title: "Showreel", client: "Shofiqul Islam Sakib", year: new Date().getFullYear(), video: "assets/videos/showreel.mp4" })));

/* ---------- Reveal on scroll + counters ---------- */
const io = new IntersectionObserver((entries) => {
  entries.forEach((en) => {
    if (!en.isIntersecting) return;
    en.target.classList.add("in");
    en.target.querySelectorAll?.("[data-count]").forEach(countUp);
    io.unobserve(en.target);
  });
}, { threshold: 0.15 });
document.querySelectorAll(".reveal, .split, .stats, section").forEach((el) => io.observe(el));

function countUp(el) {
  const target = +el.dataset.count, start = performance.now();
  const step = (t) => {
    const k = Math.min(1, (t - start) / 1500);
    el.textContent = Math.round(target * (1 - Math.pow(1 - k, 3)));
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/* ---------- Parallax: portrait letters + split text slide ---------- */
const speedEls = [...document.querySelectorAll("[data-speed]")];
const splitTexts = [...document.querySelectorAll(".splittext h2")];
function onScroll() {
  const vh = window.innerHeight;
  speedEls.forEach((el) => {
    const r = el.getBoundingClientRect();
    const d = r.top + r.height / 2 - vh / 2;
    el.style.transform = `translateY(${d * +el.dataset.speed}px)`;
  });
  splitTexts.forEach((h) => {
    const r = h.getBoundingClientRect();
    const p = Math.max(-1, Math.min(1, (r.top + r.height / 2 - vh / 2) / vh)); // -1..1
    h.style.setProperty("--p", (p * 12).toFixed(2));
  });
}
/* Nav text takes the heading color of the section underneath it */
const navEl = document.getElementById("nav");
function navColor() {
  navEl.style.visibility = "hidden";
  const under = document.elementFromPoint(window.innerWidth / 2, 40)?.closest('[class*="theme-"]');
  navEl.style.visibility = "";
  if (under) navEl.style.setProperty("--nav-c", getComputedStyle(under).getPropertyValue("--hd"));
}
const tick = () => { onScroll(); navColor(); };
if (lenis) lenis.on("scroll", tick);
else window.addEventListener("scroll", () => requestAnimationFrame(tick), { passive: true });
navColor();
onScroll();

document.getElementById("year").textContent = new Date().getFullYear();
loadWork();
