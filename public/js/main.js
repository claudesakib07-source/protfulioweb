/* ---------- Smooth scroll (Lenis, same library the reference uses) ---------- */
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const lenis = window.Lenis && !reduceMotion
  ? new Lenis({ lerp: 0.07, wheelMultiplier: 0.9, touchMultiplier: 1.4, smoothWheel: true })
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
  const href = a.getAttribute("href");
  const target = href === "#top" ? 0 : document.querySelector(href);
  if (target === null) return;
  e.preventDefault();
  document.body.classList.remove("menu-open");
  if (lenis) { lenis.start(); lenis.scrollTo(target, { duration: 2, easing: (t) => 1 - Math.pow(1 - t, 4) }); }
  else if (target === 0) scrollTo({ top: 0, behavior: "smooth" });
  else target.scrollIntoView({ behavior: "smooth" });
});

/* ---------- Intro / Enter ---------- */
document.getElementById("enterBtn").addEventListener("click", () => {
  document.getElementById("intro").classList.add("out");
  lockScroll(false);
  setTimeout(() => document.body.classList.add("ready"), 250);
});

/* ---------- Menu ---------- */
document.getElementById("menuBtn").addEventListener("click", () => {
  const open = document.body.classList.toggle("menu-open");
  if (lenis) open ? lenis.stop() : lenis.start();
});

/* ---------- Work (from the NestJS API; embedded list in the preview) ---------- */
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
  Effects.fillPics(projects);
}

const ART_FOR = { motion: 0, edit: 5, wedding: 3, social: 4 };
function renderWork() {
  if (!projects.length) {
    grid.innerHTML = `<p class="work__empty">New work coming soon.</p>`;
    return;
  }
  grid.innerHTML = projects.map((p, i) => {
    const thumb = p.thumb || parseVideo(p.video).thumb || "";
    return `
      <article class="card" data-cat="${escapeHtml(p.category)}" data-i="${i}">
        <div class="pic" data-art="${ART_FOR[p.category] ?? i}" ${thumb ? `data-img="${escapeHtml(thumb)}"` : ""}></div>
        <div class="card__info">
          <h3 class="card__title">${escapeHtml(p.title)}</h3>
          <div class="card__meta"><span class="accent">${escapeHtml(p.client)}</span>${String(i + 1).padStart(2, "0")} · ${escapeHtml(p.year)}</div>
        </div>
      </article>`;
  }).join("");
  grid.querySelectorAll(".pic").forEach((pic) => {
    pic.insertAdjacentHTML("beforeend", `<span class="card__play linkbtn"><i></i><span>Play</span><i></i></span>`);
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
});

/* ---------- Video modal ---------- */
const modal = document.getElementById("modal");
const media = document.getElementById("modalMedia");
function openModal(p) {
  const v = parseVideo(p.video);
  media.innerHTML = window.DEMO_MODE
    ? `<div class="modal__demo"><p class="accent">Preview mode — videos play on the live site.</p><a class="linkbtn" href="${escapeHtml(p.video)}" target="_blank" rel="noopener"><i></i><span>Open video</span><i></i></a></div>`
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

/* ---------- Nav takes the heading colour of the section under it ---------- */
const navEl = document.getElementById("nav");
function navColor() {
  navEl.style.visibility = "hidden";
  const under = document.elementFromPoint(innerWidth / 2, 34)?.closest('[class*="theme-"], .tr');
  navEl.style.visibility = "";
  if (!under) return;
  const cs = getComputedStyle(under);
  const light = under.classList.contains("tr") ? /ece8dc/i.test(cs.getPropertyValue("--from")) : under.classList.contains("theme-cream");
  navEl.style.setProperty("--nav-c", light ? "var(--blue-dark)" : "var(--cream)");
}
(function navLoop() { navColor(); setTimeout(() => requestAnimationFrame(navLoop), 120); })();

document.getElementById("year").textContent = new Date().getFullYear();
loadWork();
