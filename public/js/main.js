/* ---------- Smooth scroll (Lenis, same library and lerp as the reference) ---------- */
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const lenis = window.Lenis && !reduceMotion ? new Lenis({ lerp: 0.1, smoothWheel: true }) : null;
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
  const href = a.getAttribute("href");
  const target = href === "#top" ? 0 : document.querySelector(href);
  if (target === null) return;
  e.preventDefault();
  document.body.classList.remove("menu-open");
  if (lenis) { lenis.start(); lenis.scrollTo(target, { duration: 2.2, easing: (t) => 1 - Math.pow(1 - t, 4) }); }
  else if (target === 0) scrollTo({ top: 0, behavior: "smooth" });
  else target.scrollIntoView({ behavior: "smooth" });
});

/* ---------- Intro / Enter ---------- */
document.getElementById("enterBtn").addEventListener("click", () => {
  document.getElementById("intro").classList.add("out");
  document.body.classList.add("ready");
  lockScroll(false);
  Effects.enter();
});

/* ---------- Menu ---------- */
document.getElementById("menuBtn").addEventListener("click", () => {
  const open = document.body.classList.toggle("menu-open");
  if (lenis) open ? lenis.stop() : lenis.start();
});

/* ---------- Work (from the NestJS API; embedded list in the preview) ---------- */
const grid = document.getElementById("workGrid");
const PLACEHOLDER = { motion: "t-motion", edit: "t-leak", wedding: "t-wedding", social: "t-warm" };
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
  grid.innerHTML = projects.map((p, i) => {
    const ph = `assets/images/ph/${PLACEHOLDER[p.category] || "t-studio"}.jpg`;
    const thumb = window.DEMO_MODE ? "" : p.thumb || parseVideo(p.video).thumb || "";
    return `
      <article class="card" data-cat="${escapeHtml(p.category)}" data-i="${i}">
        <div class="pic">
          <img src="${escapeHtml(thumb || ph)}" data-ph="${ph}" alt="" loading="lazy" />
          <span class="card__play btnline"><i></i><span>Play</span><i></i></span>
        </div>
        <div class="card__info">
          <h3 class="card__title">${escapeHtml(p.title)}</h3>
          <div class="card__meta"><span class="accent">${escapeHtml(p.client)}</span>${String(i + 1).padStart(2, "0")} · ${escapeHtml(p.year)}</div>
        </div>
      </article>`;
  }).join("");
  Effects.observe(grid); // cards reveal like the other pictures
  grid.querySelectorAll("img[data-ph]").forEach((img) => {
    img.addEventListener("error", () => { if (img.src !== new URL(img.dataset.ph, location.href).href) img.src = img.dataset.ph; }, { once: true });
  });
}
grid.addEventListener("click", (e) => {
  const card = e.target.closest(".card");
  if (card) openModal(projects[+card.dataset.i]);
});

document.getElementById("filters").addEventListener("click", (e) => {
  const btn = e.target.closest("button");
  if (!btn) return;
  document.querySelectorAll("#filters button").forEach((b) => b.classList.toggle("active", b === btn));
  const f = btn.dataset.filter;
  grid.querySelectorAll(".card").forEach((c) => c.classList.toggle("hide", f !== "all" && c.dataset.cat !== f));
  lenis?.resize();
});

/* ---------- Video modal ---------- */
const modal = document.getElementById("modal");
const media = document.getElementById("modalMedia");
function openModal(p) {
  const v = parseVideo(p.video);
  media.innerHTML = window.DEMO_MODE
    ? `<div class="modal__demo"><p class="accent">Preview mode — videos play on the live site.</p><a class="btnline" href="${escapeHtml(p.video)}" target="_blank" rel="noopener"><i></i><span>Open video</span><i></i></a></div>`
    : v.type === "iframe"
      ? `<iframe src="${escapeHtml(v.src)}" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe>`
      : `<video src="${escapeHtml(v.src)}" controls autoplay playsinline></video>`;
  document.body.classList.remove("menu-open");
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

/* ---------- Nav: dark over cream, cream over colour ---------- */
const navEl = document.getElementById("nav");
function navColor() {
  navEl.style.visibility = "hidden";
  const under = document.elementFromPoint(innerWidth / 2, 30)?.closest('[class*="theme-"]');
  navEl.style.visibility = "";
  if (!under) return;
  navEl.style.setProperty("--nav-c", under.classList.contains("theme-cream") ? "var(--black)" : "var(--cream)");
}
(function navLoop() { navColor(); setTimeout(() => requestAnimationFrame(navLoop), 100); })();

document.getElementById("year").textContent = new Date().getFullYear();
document.getElementById("nowYear").textContent = new Date().getFullYear();
loadWork();
