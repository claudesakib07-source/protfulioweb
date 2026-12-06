/* =========================================================
   Scroll effects (inspired by the reference site):
   1. Section transitions — jagged / circle wipes scrubbed by scroll
   2. Sketch borders — hand-drawn wobbling frames, redrawn at 8fps
   3. Parallax — [data-parallax="px"] + [data-parallax-inner] images
   4. Word reveal — [data-words] paragraphs light up word by word
   5. Year roller — [data-year-from/-to] big year counts while scrolling
   Runs on its own requestAnimationFrame loop.
   ========================================================= */
const Effects = (() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const vh = () => window.innerHeight;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  // seeded random so shapes "boil" between a few fixed variants
  const rand = (seed) => { let s = seed; return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; };

  /* ---------- 2. Sketch border filters (SVG turbulence) ---------- */
  const svgNS = "http://www.w3.org/2000/svg";
  const defs = document.createElementNS(svgNS, "svg");
  defs.setAttribute("width", "0"); defs.setAttribute("height", "0");
  defs.style.position = "absolute";
  defs.innerHTML = [0, 1, 2].map((i) => `
    <filter id="sketch-${i}" x="-10%" y="-10%" width="120%" height="120%">
      <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="${i * 7 + 1}" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="7" xChannelSelector="R" yChannelSelector="G"/>
    </filter>`).join("");
  document.body.prepend(defs);
  const turbs = [...defs.querySelectorAll("feTurbulence")];
  if (!reduce) {
    let seed = 1;
    setInterval(() => { // 8 fps "boil"
      seed = (seed % 9) + 1;
      turbs.forEach((t, i) => t.setAttribute("seed", String(seed + i * 11)));
    }, 125);
  }

  /* ---------- 1. Section transitions ---------- */
  const transitions = [...document.querySelectorAll(".transition")].map((el, k) => {
    const type = el.dataset.type || "jagged";
    el.innerHTML = `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path/></svg>`;
    return { el, type, path: el.querySelector("path"), seed: k * 31 + 5, frame: 0 };
  });
  let boil = 0;
  if (!reduce) setInterval(() => { boil = (boil + 1) % 4; }, 125);

  function drawTransition(t, p) {
    if (t.type === "circle") {
      const r = lerp(0, 75, p);
      // circle as path (cx 50, cy 100)
      t.path.setAttribute("d", `M ${50 - r * 1.6} 100 A ${r * 1.6} ${r * 1.6} 0 0 1 ${50 + r * 1.6} 100 Z`);
      return;
    }
    const R = rand(t.seed + boil * 97);
    const steps = 22, y = lerp(102, -6, p);
    let d = `M 0 100 L 0 ${y.toFixed(2)}`;
    for (let i = 1; i <= steps; i++) {
      const x = (i / steps) * 100;
      const jag = (R() - 0.5) * 14 * (1 - Math.abs(p - 0.5));
      d += ` L ${x.toFixed(2)} ${(y + jag).toFixed(2)}`;
    }
    t.path.setAttribute("d", d + " L 100 100 Z");
  }

  /* ---------- 3. Parallax ---------- */
  const para = [...document.querySelectorAll("[data-parallax]")];
  const inner = [...document.querySelectorAll("[data-parallax-inner]")];

  /* ---------- 4. Word reveal ---------- */
  const wordBlocks = [...document.querySelectorAll("[data-words]")].map((el) => {
    el.innerHTML = el.textContent.trim().split(/\s+/).map((w) => `<span class="w">${w}</span>`).join(" ");
    return { el, words: [...el.querySelectorAll(".w")], last: -1 };
  });

  /* ---------- 5. Year roller ---------- */
  const years = [...document.querySelectorAll("[data-year-from]")].map((sec) => ({
    sec, out: sec.querySelector(".tl__year"),
    from: +sec.dataset.yearFrom, to: +sec.dataset.yearTo, label: sec.dataset.yearLabel, cur: +sec.dataset.yearFrom,
  }));

  function tick() {
    const H = vh();
    transitions.forEach((t) => {
      const r = t.el.getBoundingClientRect();
      if (r.bottom < -50 || r.top > H + 50) return;
      drawTransition(t, clamp((H - r.top) / (H * 0.75 + r.height * 0.5), 0, 1));
    });
    para.forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.bottom < -200 || r.top > H + 200) return;
      const c = clamp((r.top + r.height / 2) / H, -0.5, 1.5) - 0.5; // -1..1-ish around center
      el.style.transform = `translate3d(0, ${(c * +el.dataset.parallax).toFixed(1)}px, 0)`;
    });
    inner.forEach((el) => {
      const r = el.parentElement.getBoundingClientRect();
      if (r.bottom < 0 || r.top > H) return;
      const c = (r.top + r.height / 2) / H - 0.5;
      el.style.transform = `translate3d(0, ${(c * -18).toFixed(2)}%, 0) scale(1.25)`;
    });
    wordBlocks.forEach((b) => {
      const r = b.el.getBoundingClientRect();
      const p = clamp((H * 0.9 - r.top) / (H * 0.55), 0, 1);
      const lit = Math.round(p * b.words.length);
      if (lit === b.last) return;
      b.words.forEach((w, i) => w.classList.toggle("on", i < lit));
      b.last = lit;
    });
    years.forEach((y) => {
      const r = y.sec.getBoundingClientRect();
      const p = clamp((H * 0.5 - r.top) / Math.max(1, r.height - H * 0.5), 0, 1);
      const target = lerp(y.from, y.to, p);
      y.cur = lerp(y.cur, target, 0.2); // inertia
      const val = Math.round(y.cur);
      const txt = y.label && p >= 0.98 ? y.label : String(val);
      if (y.out.textContent !== txt) {
        y.out.textContent = txt;
        y.out.classList.remove("bump"); void y.out.offsetWidth; y.out.classList.add("bump");
      }
    });
  }

  // runs every frame so the year inertia keeps settling after scrolling stops
  (function loop() { tick(); requestAnimationFrame(loop); })();
  return { tick };
})();
