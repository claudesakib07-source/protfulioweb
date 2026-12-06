/* =========================================================
   Scroll effects (behaviour modelled on the reference site,
   written from scratch):
   - Hero: title rises, screen slides up over it and grows
   - Name zoom: huge photo shrinks into a framed portrait,
     the two words close in from the screen edges
   - Odometer years: digits roll like a counter while scrolling
   - Transitions: "spiral" (growing blob + hand-drawn spiral)
     and "jagged" (torn paint edge with splatter)
   - Lines rise from masks, words fade up, parallax pictures
   - Sketch borders that "boil" at 8 fps
   ========================================================= */
const Effects = (() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = (t) => t * t * (3 - 2 * t);
  const rng = (seed) => { let s = seed % 2147483647 || 1; return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; };
  let H = innerHeight, W = innerWidth;
  addEventListener("resize", () => { H = innerHeight; W = innerWidth; });

  /* ---------- sketch filters (boil at 8fps) ---------- */
  const NS = "http://www.w3.org/2000/svg";
  const defs = document.createElementNS(NS, "svg");
  defs.setAttribute("width", "0"); defs.setAttribute("height", "0");
  defs.style.position = "absolute";
  defs.innerHTML = [0, 1].map((i) => `<filter id="sketch-${i}" x="-5%" y="-5%" width="110%" height="110%">
    <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" seed="${i * 7 + 1}"/>
    <feDisplacementMap in="SourceGraphic" scale="5" xChannelSelector="R" yChannelSelector="G"/></filter>`).join("");
  document.body.prepend(defs);
  const turbs = [...defs.querySelectorAll("feTurbulence")];
  let boil = 0;
  if (!reduce) setInterval(() => {
    boil = (boil + 1) % 3;
    turbs.forEach((t, i) => t.setAttribute("seed", String(boil * 13 + i * 7 + 1)));
  }, 125);

  /* ---------- pictures: art first, real image / video on top ---------- */
  function fillPics(projects = []) {
    document.querySelectorAll(".pic").forEach((el) => {
      if (!el.dataset.filled) {
        el.insertAdjacentHTML("afterbegin", artSVG(+el.dataset.art || 0) + (el.dataset.label ? `<span class="pic__label">${escapeHtml(el.dataset.label)}</span>` : ""));
        el.dataset.filled = "1";
      }
      let src = el.dataset.img;
      if (!src && el.dataset.thumb && projects.length) {
        const p = projects[+el.dataset.thumb % projects.length];
        src = p.thumb || parseVideo(p.video).thumb;
      }
      if (src && !window.DEMO_MODE && !el.querySelector("img")) {
        const img = new Image();
        img.alt = ""; img.loading = "lazy"; img.src = src;
        img.onerror = () => img.remove();
        img.onload = () => el.querySelector(".pic__label")?.remove();
        el.appendChild(img);
      }
      if (el.dataset.video && !window.DEMO_MODE && !el.querySelector("video")) {
        const v = document.createElement("video");
        Object.assign(v, { muted: true, loop: true, autoplay: true, playsInline: true, src: el.dataset.video });
        v.onerror = () => v.remove();
        el.appendChild(v);
      }
    });
  }
  fillPics();

  /* ---------- lines & words ---------- */
  document.querySelectorAll(".lines").forEach((el) => {
    [...el.children].forEach((span, i) => {
      const ln = document.createElement("span");
      ln.className = "ln";
      span.style.transitionDelay = `${i * 90}ms`;
      span.replaceWith(ln); ln.appendChild(span);
    });
  });
  document.querySelectorAll("[data-words]").forEach((el) => {
    let i = 0;
    const walk = (node) => [...node.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) frag.append(part);
          else { const w = document.createElement("span"); w.className = "w"; w.style.setProperty("--i", i++); w.textContent = part; frag.append(w); }
        });
        n.replaceWith(frag);
      } else walk(n);
    });
    walk(el);
  });
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
  }), { rootMargin: "0px 0px -12% 0px" });
  document.querySelectorAll(".ln, [data-words]").forEach((el) => io.observe(el));

  /* ---------- odometer years ---------- */
  const nowYear = new Date().getFullYear();
  const odos = [...document.querySelectorAll(".tl")].map((sec) => {
    const odo = sec.querySelector("[data-odo]");
    const entries = [...sec.querySelectorAll("[data-year]")];
    const years = entries.map((e) => (e.dataset.year === "now" ? nowYear : +e.dataset.year));
    odo.innerHTML = String(years[0]).split("").map(() => `<span class="odo__d"><span class="odo__s"><span></span><span></span></span></span>`).join("");
    return { sec, entries, years, cols: [...odo.querySelectorAll(".odo__s")], cur: years[0], key: "" };
  });
  function tickOdo(o) {
    const r = o.sec.getBoundingClientRect();
    if (r.bottom < -H || r.top > 2 * H) return;
    const m = H * 0.55;
    const c = o.entries.map((e) => { const b = e.getBoundingClientRect(); return b.top + b.height / 2; });
    let Y = o.years[0];
    if (m >= c[c.length - 1]) Y = o.years[o.years.length - 1];
    else for (let i = 0; i < c.length - 1; i++) {
      if (m >= c[i] && m < c[i + 1]) Y = lerp(o.years[i], o.years[i + 1], (m - c[i]) / (c[i + 1] - c[i]));
    }
    o.cur = reduce ? Y : lerp(o.cur, Y, 0.12); // inertia
    const base = Math.floor(o.cur + 1e-4);
    const f = ease(clamp(((o.cur - base) - 0.2) / 0.6)); // settle: digits rest on whole years
    const a = String(base), b = String(base + 1);
    o.cols.forEach((col, j) => {
      const d0 = a[j] || "", d1 = b[j] || "";
      const spans = col.children;
      if (spans[0].textContent !== d0) spans[0].textContent = d0;
      if (spans[1].textContent !== d1) spans[1].textContent = d1;
      col.style.transform = d0 === d1 ? "none" : `translateY(${(-f * 50).toFixed(2)}%)`;
    });
  }

  /* ---------- transitions ---------- */
  const trs = [...document.querySelectorAll(".tr")].map((el, k) => {
    const type = el.dataset.tr;
    if (type === "spiral") {
      el.innerHTML = `<div class="tr__stage"><svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path class="fill"/><path class="line"/></svg></div>`;
    } else {
      el.innerHTML = `<svg preserveAspectRatio="none" aria-hidden="true"><path class="fill"/></svg>`;
    }
    const R = rng(k * 977 + 13);
    const pts = Array.from({ length: 90 }, () => R());
    const phase = [R() * 6, R() * 6, R() * 6];
    const splats = Array.from({ length: 16 }, () => ({ x: R(), up: 6 + R() * 50, r: 3 + R() * 13, s: R() }));
    const lobes = Array.from({ length: 13 }, () => R());
    return { el, type, svg: el.querySelector("svg"), fill: el.querySelector(".fill"), line: el.querySelector(".line"), pts, phase, splats, lobes };
  });

  function drawJagged(t) {
    const r = t.el.getBoundingClientRect();
    if (r.bottom < 0 || r.top > H) return;
    const w = W, h = r.height;
    t.svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
    const p = clamp((H - r.top) / (h + H * 0.3));
    const edge = lerp(h + 60, -60, ease(p));
    const amp = Math.min(46, h * 0.07);
    let d = `M0 ${h + 2} L0 ${edge.toFixed(1)}`;
    const n = t.pts.length;
    for (let i = 0; i <= n; i++) {
      const x = (i / n) * w;
      const k = (i + boil * 7) % n;
      const y = edge + amp * (Math.sin(i * 0.21 + t.phase[0]) * 0.55 + Math.sin(i * 0.67 + t.phase[1]) * 0.3 + (t.pts[k] - 0.5) * 0.7);
      d += ` L${x.toFixed(1)} ${y.toFixed(1)}`;
    }
    d += ` L${w} ${h + 2} Z`;
    // paint splatter just above the edge
    const vis = clamp(1 - Math.abs(p - 0.5) * 1.6);
    t.splats.forEach((s) => {
      const rr = s.r * vis;
      if (rr < 0.8) return;
      const cx = s.x * w, cy = edge - amp * 0.4 - s.up * vis;
      d += ` M${(cx - rr).toFixed(1)} ${cy.toFixed(1)} a${rr.toFixed(1)} ${(rr * (0.75 + s.s * 0.5)).toFixed(1)} 0 1 0 ${(rr * 2).toFixed(1)} 0 a${rr.toFixed(1)} ${(rr * (0.75 + s.s * 0.5)).toFixed(1)} 0 1 0 ${(-rr * 2).toFixed(1)} 0 Z`;
    });
    t.fill.setAttribute("d", d);
  }

  function blobPath(cx, cy, R, lobes, wob) {
    const n = lobes.length, pts = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const k = 1 + (lobes[(i + wob) % n] - 0.5) * 0.38;
      pts.push([cx + Math.cos(a) * R * k, cy + Math.sin(a) * R * k * 0.82]);
    }
    let d = "";
    for (let i = 0; i < n; i++) { // Catmull-Rom → cubic Bézier, closed
      const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
      if (i === 0) d = `M${p1[0].toFixed(2)} ${p1[1].toFixed(2)}`;
      d += ` C${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(2)} ${(p1[1] + (p2[1] - p0[1]) / 6).toFixed(2)} ${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(2)} ${(p2[1] - (p3[1] - p1[1]) / 6).toFixed(2)} ${p2[0].toFixed(2)} ${p2[1].toFixed(2)}`;
    }
    return d + " Z";
  }
  function drawSpiral(t) {
    const r = t.el.getBoundingClientRect();
    if (r.bottom < 0 || r.top > H) return;
    const p = clamp(-r.top / (r.height - H) * 1.05 + 0.08);
    const R = Math.pow(p, 1.6) * 95;
    t.fill.setAttribute("d", R < 0.3 ? "" : blobPath(50, 50, R, t.lobes, boil));
    // hand-drawn spiral inside the blob
    const turns = 3.2, n = 140, rot = p * 4;
    let d = "";
    for (let i = 0; i <= n; i++) {
      const u = i / n, a = u * turns * Math.PI * 2 + rot;
      const rr = R * 0.78 * u * (1 + (t.pts[(i + boil * 5) % t.pts.length] - 0.5) * 0.08);
      d += `${i ? " L" : "M"}${(50 + Math.cos(a) * rr).toFixed(2)} ${(50 + Math.sin(a) * rr * 0.82).toFixed(2)}`;
    }
    t.line.setAttribute("d", R < 2 ? "" : d);
    t.line.style.strokeWidth = (0.9 + R * 0.006).toFixed(2);
    t.line.style.opacity = String(clamp((1 - p) * 4));
  }

  /* ---------- hero, name zoom, parallax ---------- */
  const hero = document.querySelector(".hero");
  const heroHead = hero?.querySelector(".hero__head");
  const heroScreen = hero?.querySelector(".hero__screen");
  const track = document.querySelector(".name__track");
  const photo = document.querySelector(".name__photo");
  const pin = document.querySelector(".name__pin");
  const para = [...document.querySelectorAll("[data-parallax]")];
  const bleeds = [...document.querySelectorAll(".bleed")];

  function tick() {
    if (hero) {
      const r = hero.getBoundingClientRect();
      const p = clamp(-r.top / (r.height - H));
      heroScreen.style.transform = `scale(${lerp(1, 1.32, ease(p)).toFixed(4)})`;
      heroHead.style.opacity = String(1 - p * 0.7);
    }
    if (track) {
      const r = track.getBoundingClientRect();
      const p = ease(clamp(-r.top / (r.height - H)));
      const mobile = W < 800;
      const wStart = W * 0.96, wEnd = W * (mobile ? 0.3 : 0.17);
      photo.style.setProperty("--w", lerp(wStart, wEnd, p).toFixed(1) + "px");
      photo.style.setProperty("--ar", lerp(W / H, 0.8, p).toFixed(3));
      photo.style.setProperty("--bo", clamp((p - 0.75) / 0.25).toFixed(2));
      pin.style.setProperty("--eo", clamp((p - 0.82) / 0.18).toFixed(2));
    }
    para.forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.bottom < -300 || r.top > H + 300) return;
      const c = (r.top + r.height / 2 - H / 2) / H;
      el.style.transform = `translate3d(0, ${(c * +el.dataset.parallax).toFixed(1)}px, 0)`;
    });
    bleeds.forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > H) return;
      const c = (r.top + r.height / 2 - H / 2) / H;
      el.firstElementChild.style.transform = `translate3d(0, ${(c * -14).toFixed(2)}%, 0)`;
    });
    odos.forEach(tickOdo);
    trs.forEach((t) => (t.type === "spiral" ? drawSpiral(t) : drawJagged(t)));
  }
  (function loop() { tick(); requestAnimationFrame(loop); })();

  return { fillPics };
})();
