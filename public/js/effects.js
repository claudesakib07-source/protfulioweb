/* =========================================================
   Scroll effects. Behaviour is modelled on the reference
   site; the code is written from scratch.
   - Story stage: hero picture rises, fills the screen, then
     shrinks into a framed portrait while the name closes in
     and the picture dissolves (blob edge) into the portrait
   - Odometer years that roll digit by digit and settle
   - Spiral reveal: a growing blob shows the next section,
     with a hand-drawn ring around it
   - Torn paint edges between coloured sections
   - Lines rise from masks, words fade up, parallax pictures
   - Sketch borders that "boil" at 8 fps
   ========================================================= */
const Effects = (() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = (t) => t * t * (3 - 2 * t);
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const rng = (seed) => { let s = seed % 2147483647 || 1; return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; };
  const CREAM = "#ece8dc";
  let W = innerWidth, H = innerHeight;

  /* ---------- sketch filters (boil at 8 fps) ---------- */
  const NS = "http://www.w3.org/2000/svg";
  const defs = document.createElementNS(NS, "svg");
  defs.setAttribute("width", "0"); defs.setAttribute("height", "0");
  defs.style.position = "absolute";
  defs.innerHTML = [0, 1].map((i) => `<filter id="sketch-${i}" x="-5%" y="-5%" width="110%" height="110%">
    <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="${i * 7 + 1}"/>
    <feDisplacementMap in="SourceGraphic" scale="4" xChannelSelector="R" yChannelSelector="G"/></filter>`).join("");
  document.body.prepend(defs);
  const turbs = [...defs.querySelectorAll("feTurbulence")];
  let boil = 0;
  if (!reduce) setInterval(() => {
    boil = (boil + 1) % 8;
    turbs.forEach((t, i) => t.setAttribute("seed", String(boil * 13 + i * 7 + 1)));
  }, 125);

  /* ---------- your own photos / showreel replace the placeholders ---------- */
  function useReal(root = document) {
    if (window.DEMO_MODE) return;
    root.querySelectorAll("img[data-real]").forEach((img) => {
      const t = new Image();
      t.onload = () => { img.src = img.dataset.real; img.classList.add("is-real"); };
      t.src = img.dataset.real;
    });
    root.querySelectorAll("img[data-video]").forEach((img) => {
      const v = document.createElement("video");
      Object.assign(v, { muted: true, loop: true, autoplay: true, playsInline: true, preload: "auto" });
      v.addEventListener("loadeddata", () => { img.after(v); v.play().catch(() => {}); }, { once: true });
      v.src = img.dataset.video;
    });
  }
  useReal();

  /* ---------- lines & words ---------- */
  document.querySelectorAll(".lines").forEach((el) => {
    [...el.children].forEach((span, i) => {
      const ln = document.createElement("span");
      ln.className = "ln";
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
    if (!e.isIntersecting) return;
    io.unobserve(e.target);
    const show = () => e.target.classList.add("in");
    // a picture opens only once its image has arrived, never as an empty box
    const img = e.target.classList.contains("pic") && e.target.querySelector("img");
    if (img && !img.complete) { img.addEventListener("load", show, { once: true }); img.addEventListener("error", show, { once: true }); img.loading = "eager"; } // a fully clipped lazy image would otherwise never load
    else show();
  }), { rootMargin: "0px 0px -10% 0px" });
  if (!reduce) document.documentElement.classList.add("js-reveal");
  function observe(root = document) { root.querySelectorAll("[data-words]:not(.in), .pic:not(.in)").forEach((el) => io.observe(el)); }
  observe();

  /* lines are tied to the scroll position: each one rises out of its mask
     as it travels up the screen, so lower lines lag behind (no timers) */
  const scrubs = [...document.querySelectorAll(".lines")].map((el) => ({
    el, lns: [...el.querySelectorAll(".ln")].map((ln) => ({ ln, sp: ln.firstElementChild, v: -1 })),
  }));
  function tickLines() {
    scrubs.forEach((g) => {
      const r = g.el.getBoundingClientRect();
      if (r.bottom < -H * 0.5 || r.top > H * 1.2) return;
      g.lns.forEach((l) => {
        const top = l.ln.getBoundingClientRect().top;
        const t = reduce ? 1 : ease(clamp((H * 0.98 - top) / (H * 0.32)));
        const v = Math.round((1 - t) * 1100) / 10;
        if (v !== l.v) { l.v = v; l.sp.style.transform = v ? `translate3d(0, ${v}%, 0)` : "none"; }
      });
    });
  }

  /* ---------- text measuring (big words fit the screen) ---------- */
  const mctx = document.createElement("canvas").getContext("2d");
  function emWidth(text) {
    mctx.font = '400 100px "League Gothic", "Arial Narrow", sans-serif';
    return (mctx.measureText(text).width + text.length * 1) / 100; // + letter-spacing 0.01em
  }
  function fitText() {
    document.querySelectorAll("[data-fit]").forEach((el) => {
      const lines = el.querySelectorAll(".ln > span");
      const texts = lines.length ? [...lines].map((s) => s.textContent) : [el.textContent];
      const em = Math.max(...texts.map((t) => emWidth(t.trim())));
      const maxVh = +(el.dataset.fitMax || 100);
      el.style.fontSize = Math.min((+el.dataset.fit * W) / em, (maxVh * H) / 100).toFixed(1) + "px";
    });
  }

  /* =========================================================
     STORY: hero picture → full screen → framed portrait
     ========================================================= */
  const st = (() => {
    const el = document.querySelector(".story");
    if (!el) return null;
    const q = (s) => el.querySelector(s);
    const R = rng(4242);
    return {
      el, pin: q(".story__pin"), head: q(".story__head"), title: q(".story__title"), frame: q(".story__frame"),
      a: q(".story__layer--a"), b: q(".story__layer--b"), cv: q(".story__fx"), play: q(".story__play"),
      wl: q(".story__w--l"), wr: q(".story__w--r"), eras: q(".story__eras"),
      blobs: Array.from({ length: 80 }, () => ({ x: R(), u: R(), r: R(), t: R() })),
      F: 200, wL: 0, wR: 0, headTop: 0, headH: 0, cw: 0, ch: 0, drawn: false,
    };
  })();
  let enterAt = null;
  function enter() { enterAt = performance.now(); }

  function layoutStory() {
    if (!st) return;
    const mob = W <= 800;
    const row = mob || W / H > 1.05;
    const fw = mob ? 0.34 * W : row ? Math.min(0.236 * W, (0.46 * H) / 1.19) : 0.5 * W;
    const gap = mob ? 10 : row ? Math.max(24, 0.035 * W) : 14;
    const emL = emWidth(st.wl.textContent), emR = emWidth(st.wr.textContent);
    st.F = row
      ? Math.min(0.3 * H, ((W - fw) / 2 - gap - 14) / Math.max(emL, emR * 0.9))
      : Math.min(0.32 * W, (0.92 * W) / Math.max(emL, emR));
    st.wl.style.fontSize = st.wr.style.fontSize = st.F.toFixed(1) + "px";
    st.wL = emL * st.F; st.wR = emR * st.F;
    const hr = st.head.getBoundingClientRect(), tr = st.title.getBoundingClientRect();
    st.headTop = tr.top - hr.top + st.head.offsetTop;
    st.headH = tr.height;
    st.row = row; st.fw = fw; st.gap = gap;
  }

  function drawDissolve(w, h, d) {
    const cv = st.cv;
    if (d <= 0 || d >= 1) {
      if (st.drawn) { const c0 = cv.getContext("2d"); c0.setTransform(1, 0, 0, 1, 0, 0); c0.clearRect(0, 0, cv.width, cv.height); st.drawn = false; }
      return;
    }
    const k = 0.5; // half resolution: blobs are soft anyway
    const cw = Math.max(2, Math.round(w * k)), ch = Math.max(2, Math.round(h * k));
    if (cw !== st.cw || ch !== st.ch) { cv.width = cw; cv.height = ch; st.cw = cw; st.ch = ch; }
    const ctx = cv.getContext("2d");
    ctx.setTransform(k, 0, 0, k, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const out = d < 0.5;
    const c = out ? d / 0.5 : (d - 0.5) / 0.5;
    ctx.fillStyle = CREAM;
    if (!out) { ctx.fillRect(0, 0, w, h); ctx.globalCompositeOperation = "destination-out"; }
    const base = h * (1.08 - c * 1.3), tilt = h * 0.14;
    const big = Math.max(w, h);
    ctx.beginPath();
    for (let i = 0; i <= 40; i++) {
      const u = i / 40, x = u * w;
      const y = base + (u - 0.5) * 2 * tilt + h * (0.025 * Math.sin(u * 23 + boil * 0.4) + 0.015 * Math.sin(u * 61));
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    ctx.lineTo(w, h + 2); ctx.lineTo(0, h + 2); ctx.closePath();
    st.blobs.forEach((bl, i) => {
      const grow = clamp((c * 1.7 - bl.u * 0.7 - bl.t * 0.35) / 0.45);
      const wob = 1 + 0.08 * Math.sin(boil * 1.7 + i);
      const rad = (0.018 + bl.r * 0.07) * big * grow * wob;
      if (rad < 0.6) return;
      const x = bl.x * w;
      const y = base + (bl.x - 0.5) * 2 * tilt - bl.u * h * 0.42;
      ctx.moveTo(x + rad, y);
      ctx.arc(x, y, rad, 0, Math.PI * 2);
    });
    ctx.fill();
    ctx.globalCompositeOperation = "source-over";
    st.drawn = true;
  }

  function tickStory(now) {
    if (!st) return;
    const r = st.el.getBoundingClientRect();
    if (r.bottom < -50) return;
    const s = clamp(-r.top, 0, r.height - H);
    const e = enterAt === null ? 0 : reduce ? 1 : easeOut(clamp((now - enterAt) / 1500));

    // phase A: picture rises and fills the screen
    const a = ease(clamp(s / (0.75 * H)));
    // phase B: shrink into the framed portrait
    const b = ease(clamp((s - 0.75 * H) / (1.3 * H)));
    const fh = st.fw * 1.19;
    const cy = st.row ? H * 0.5 : H * 0.44;
    let x, y, w, h;
    if (b <= 0) {
      const y0 = st.headTop + st.headH * 0.55;
      w = lerp(W, W - 20, a); h = lerp(Math.max(H * 1.7, W * 1.25), H - 20, a); // tall enough that the 4:5 picture is never cropped at the top
      x = (W - w) / 2; y = lerp(y0, 10, a);
    } else {
      w = lerp(W - 20, st.fw, b); h = lerp(H - 20, fh, b);
      x = (W - w) / 2; y = lerp(H / 2, cy, b) - h / 2;
    }
    y += (1 - e) * H * 0.75;
    const f = st.frame.style;
    f.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    f.width = w.toFixed(1) + "px"; f.height = h.toFixed(1) + "px";
    f.setProperty("--bo", clamp((a - 0.75) / 0.25).toFixed(2));
    f.setProperty("--sky", clamp(a * 2.2).toFixed(2));
    f.setProperty("--fade", (H * 0.22 * (1 - clamp(b / 0.4))).toFixed(0) + "px");
    st.play.style.opacity = String(1 - clamp(a * 3));
    st.play.style.visibility = a > 0.33 ? "hidden" : "";

    st.head.style.transform = `translate3d(0, ${(-s * 1.05).toFixed(1)}px, 0)`;
    const cream = a > 0.97 || b > 0;
    if (st.pin.classList.contains("theme-cream") !== cream) {
      st.pin.classList.toggle("theme-cream", cream);
      st.pin.classList.toggle("theme-blue", !cream);
    }

    // the two words close in from the edges
    const ws = b > 0 ? lerp(2.35, 1, b) : 2.35;
    const vis = b > 0 ? "" : "hidden";
    st.wl.style.visibility = st.wr.style.visibility = vis;
    const hW = st.F * 0.8;
    let erasTop;
    if (st.row) {
      const gap = st.gap * ws + 9;
      st.wl.style.transform = `translate3d(${(x - gap - st.wL).toFixed(1)}px, ${(cy - hW / 2).toFixed(1)}px, 0) scale(${ws.toFixed(3)})`;
      st.wr.style.transform = `translate3d(${(x + w + gap).toFixed(1)}px, ${(cy - hW / 2).toFixed(1)}px, 0) scale(${ws.toFixed(3)})`;
      erasTop = y + h + 26;
    } else {
      const gap = st.gap * ws + 9;
      st.wl.style.transform = `translate3d(${((W - st.wL) / 2).toFixed(1)}px, ${(y - gap - hW).toFixed(1)}px, 0) scale(${ws.toFixed(3)})`;
      st.wr.style.transform = `translate3d(${((W - st.wR) / 2).toFixed(1)}px, ${(y + h + gap).toFixed(1)}px, 0) scale(${ws.toFixed(3)})`;
      erasTop = y + h + gap + hW + 18;
    }
    st.eras.style.transform = `translate3d(0, ${erasTop.toFixed(1)}px, 0)`;
    st.eras.classList.toggle("in", s > 1.85 * H);

    // picture → portrait with a blob dissolve
    const d = clamp((s - 0.95 * H) / (0.95 * H));
    st.a.style.visibility = d < 0.5 ? "visible" : "hidden";
    st.b.style.visibility = d >= 0.5 ? "visible" : "hidden";
    drawDissolve(w, h, d);
  }

  /* =========================================================
     OUTRO: the hero comes back; the picture fills the screen
     and the footer settles on top of it
     ========================================================= */
  const ou = (() => {
    const el = document.querySelector(".outro");
    if (!el) return null;
    const q = (s) => el.querySelector(s);
    return { el, head: q(".outro__head"), title: q(".outro__head .story__title"), frame: q(".outro__frame"),
      play: q(".outro__play"), shade: q(".outro__shade"), foot: q(".outro__foot"), headTop: 0, headH: 0, on: false };
  })();
  function layoutOutro() {
    if (!ou) return;
    const hr = ou.head.getBoundingClientRect(), tr = ou.title.getBoundingClientRect();
    ou.headTop = tr.top - hr.top + ou.head.offsetTop;
    ou.headH = tr.height;
  }
  function tickOutro() {
    if (!ou) return;
    const r = ou.el.getBoundingClientRect();
    if (r.top > H + 50 || r.bottom < -50) return;
    const s = clamp(-r.top, 0, r.height - H);
    const a = ease(clamp(s / (0.9 * H)));
    const y0 = ou.headTop + ou.headH * 0.55;
    const h = lerp(Math.max(H * 1.7, W * 1.25), H, a), y = lerp(y0, 0, a);
    const f = ou.frame.style;
    f.transform = `translate3d(0, ${y.toFixed(1)}px, 0)`;
    f.width = W + "px"; f.height = h.toFixed(1) + "px";
    f.setProperty("--sky", clamp(a * 2.2).toFixed(2));
    f.setProperty("--fade", (H * 0.22).toFixed(0) + "px");
    ou.head.style.transform = `translate3d(0, ${(-s * 1.05).toFixed(1)}px, 0)`;
    ou.play.style.opacity = String(1 - clamp(a * 3));
    ou.play.style.visibility = a > 0.33 ? "hidden" : "";
    ou.shade.style.setProperty("--shade", clamp((s - 0.6 * H) / (0.5 * H)).toFixed(3));
    const fo = reduce ? (s > H ? 1 : 0) : ease(clamp((s - 0.95 * H) / (0.45 * H)));
    ou.foot.style.setProperty("--fo", fo.toFixed(3));
    if ((fo > 0.5) !== ou.on) { ou.on = fo > 0.5; ou.foot.classList.toggle("on", ou.on); }
  }

  /* =========================================================
     ODOMETER YEARS
     ========================================================= */
  const nowYear = new Date().getFullYear();
  const odos = [...document.querySelectorAll(".tl")].map((sec) => {
    const odo = sec.querySelector("[data-odo]");
    const entries = [...sec.querySelectorAll("[data-year]")];
    const years = entries.map((e) => (e.dataset.year === "now" ? nowYear : +e.dataset.year));
    odo.setAttribute("aria-label", years.join(", "));
    odo.innerHTML = String(years[0]).split("").map(() => `<span class="odo__d"><span class="odo__s"><span></span><span></span></span></span>`).join("");
    const cols = [...odo.querySelectorAll(".odo__s")];
    return { sec, entries, years, cols, cur: years[0], lag: cols.map(() => years[0]) };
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
    o.cur = reduce ? Y : lerp(o.cur, Y, 0.1);
    const n = o.cols.length;
    o.cols.forEach((col, j) => {
      // digits further right react first, the ones to the left follow (stagger)
      o.lag[j] = reduce ? o.cur : lerp(o.lag[j], o.cur, 0.3 - (n - 1 - j) * 0.05);
      const v = o.lag[j];
      const base = Math.floor(v + 1e-4);
      const fr = ease(clamp((v - base - 0.2) / 0.6)); // settle on whole years
      const d0 = String(base)[j] || "", d1 = String(base + 1)[j] || "";
      const sp = col.children;
      if (sp[0].textContent !== d0) sp[0].textContent = d0;
      if (sp[1].textContent !== d1) sp[1].textContent = d1;
      col.style.transform = d0 === d1 ? "none" : `translate3d(0, ${(-fr * 50).toFixed(2)}%, 0)`;
    });
  }

  /* =========================================================
     SPIRAL REVEAL
     ========================================================= */
  function smoothClosed(pts) {
    const n = pts.length;
    let d = "";
    for (let i = 0; i < n; i++) {
      const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
      if (i === 0) d = `M${p1[0].toFixed(1)} ${p1[1].toFixed(1)}`;
      d += ` C${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(1)} ${(p1[1] + (p2[1] - p0[1]) / 6).toFixed(1)} ${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(1)} ${(p2[1] - (p3[1] - p1[1]) / 6).toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
    }
    return d + " Z";
  }
  const reveals = [...document.querySelectorAll("[data-reveal]")].map((el, k) => {
    const R = rng(k * 733 + 91);
    return {
      el, track: el.querySelector(".reveal__track"), layer: el.querySelector(".reveal__layer"),
      path: el.querySelector(".reveal__svg path"), badge: el.querySelector(".reveal__badge"), stmt: el.querySelector(".stmt"),
      ph: [R() * 6, R() * 6, R() * 6, R() * 6], noise: Array.from({ length: 64 }, () => R()), clip: "",
    };
  });
  function blobPts(cx, cy, R, ph, wob) {
    const pts = [];
    for (let i = 0; i < 40; i++) {
      const t = (i / 40) * Math.PI * 2;
      const k = 1 + 0.17 * Math.sin(2 * t + ph[0]) + 0.1 * Math.sin(3 * t + ph[1]) + 0.06 * Math.sin(5 * t + ph[2]) + 0.02 * Math.sin(9 * t + wob);
      pts.push([cx + Math.cos(t) * R * k * 1.32, cy + Math.sin(t) * R * k * 0.92]);
    }
    return pts;
  }
  function tickReveal(o) {
    const r = o.track.getBoundingClientRect();
    if (r.bottom < -10 || r.top > H + 10) return;
    const s = H - r.top;
    const cx = W / 2, cy = H / 2;
    const Rmax = Math.max(W / 2 / 1.32, H / 2 / 0.92) / 0.6 * 1.08;
    let R = 0;
    if (s > 0.42 * H) R = 44 * easeOut(clamp((s - 0.42 * H) / (0.12 * H)));
    if (s > 0.72 * H) R = 44 + (Rmax - 44) * Math.pow(clamp((s - 0.72 * H) / (1.05 * H)), 1.65);
    const full = R >= Rmax - 1;
    const clip = full ? "none" : R < 1 ? "path('M0 0Z')" : `path('${smoothClosed(blobPts(cx, cy, R, o.ph, boil))}')`;
    if (clip !== o.clip) { o.layer.style.clipPath = clip; o.clip = clip; }
    o.badge.style.opacity = String(R < 1 ? 0 : 1 - clamp((R - 70) / 70));
    o.stmt.style.opacity = clamp((R - 80) / 90).toFixed(3);
    o.badge.style.transform = `translate(-50%, -50%) scale(${(0.6 + 0.4 * clamp(R / 44)).toFixed(3)})`;
    // hand-drawn ring spiralling around the centre
    if (R < 20 || full) { o.path.setAttribute("d", ""); return; }
    const turns = 1.55, n = 120, rot = s * 0.0016 + 0.6;
    let d = "";
    for (let i = 0; i <= n; i++) {
      const u = i / n, t = rot + u * turns * Math.PI * 2;
      const rr = R * (0.5 + 0.38 * u) * (1 + (o.noise[(i + boil * 3) % 64] - 0.5) * 0.035);
      d += `${i ? " L" : "M"}${(cx + Math.cos(t) * rr * 1.18).toFixed(1)} ${(cy + Math.sin(t) * rr * 0.86).toFixed(1)}`;
    }
    o.path.setAttribute("d", d);
    o.path.style.strokeWidth = clamp(R * 0.034, 3, 30).toFixed(1);
    o.path.style.opacity = String(1 - clamp((R / Rmax - 0.75) / 0.25));
  }

  /* =========================================================
     TORN PAPER EDGES (top of coloured sections)
     fractal value-noise line + loose fragments; the tear shifts
     a little as the section scrolls in
     ========================================================= */
  const EH = 220;
  const edges = [...document.querySelectorAll("[data-edge]")].map((sec, k) => {
    sec.insertAdjacentHTML("afterbegin", `<svg class="edge" aria-hidden="true" preserveAspectRatio="none"><path/></svg>`);
    const R = rng(k * 1931 + 7);
    const oct = [7, 19, 61, 197].map((n) => Array.from({ length: n + 3 }, () => R() - 0.5));
    const frag = (n) => Array.from({ length: n }, () => ({ x: R(), u: R(), s: R(), pts: Array.from({ length: 7 }, () => 0.45 + R() * 0.55) }));
    return { sec, svg: sec.querySelector(".edge"), path: sec.querySelector(".edge path"), oct, bits: frag(14), holes: frag(6) };
  });
  const vnoise = (arr, t) => { const i = Math.floor(t), f = t - i, g = f * f * (3 - 2 * f); return arr[i % arr.length] * (1 - g) + arr[(i + 1) % arr.length] * g; };
  function poly(cx, cy, r, pts, rev) {
    const n = pts.length; let d = "";
    for (let j = 0; j < n; j++) {
      const i = rev ? n - 1 - j : j, t = (i / n) * Math.PI * 2;
      d += `${j ? "L" : "M"}${(cx + Math.cos(t) * r * pts[i]).toFixed(1)} ${(cy + Math.sin(t) * r * pts[i] * 0.8).toFixed(1)}`;
    }
    return d + "Z";
  }
  function tickEdge(e) {
    const r = e.sec.getBoundingClientRect();
    if (r.top - EH > H || r.top < -20) return;
    const q = clamp(1 - r.top / H);
    e.svg.setAttribute("viewBox", `0 0 ${W} ${EH}`);
    const amp = [0.26, 0.12, 0.05, 0.022], shift = [0.6, 1.4, 3, 6];
    const at = (x) => {
      const u = x / W;
      let y = EH * 0.6;
      e.oct.forEach((o, k) => { y += EH * amp[k] * vnoise(o, u * (o.length - 3) + q * shift[k]); });
      return y;
    };
    let d = "";
    const N = 260;
    for (let i = 0; i <= N; i++) { const x = (i / N) * W; d += `${i ? "L" : "M"}${x.toFixed(1)} ${at(x).toFixed(1)}`; }
    d += `V${EH + 1}H0Z`;
    e.bits.forEach((b) => {
      const sz = EH * (0.012 + 0.05 * b.s * b.s) * (1 - q * 0.6);
      if (sz < 1) return;
      const x = b.x * W;
      d += poly(x, at(x) - EH * (0.06 + 0.3 * b.u) - q * EH * 0.15 * b.u, sz, b.pts, false);
    });
    e.holes.forEach((b) => {
      const sz = EH * (0.012 + 0.03 * b.s) * (1 - q * 0.5);
      if (sz < 1) return;
      const x = b.x * W;
      d += poly(x, at(x) + EH * (0.06 + 0.1 * b.u), sz, b.pts, true);
    });
    e.path.setAttribute("d", d);
  }

  /* =========================================================
     PINNED PICTURE: comes up out of the dark and settles, then
     sinks back a little while the next section slides over it
     ========================================================= */
  const grows = [...document.querySelectorAll("[data-grow]")].map((el) => ({ el, sec: el.closest("section") }));
  // the poster drifts a little against the pointer (desktop)
  const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  if (!reduce && matchMedia("(hover: hover)").matches) addEventListener("pointermove", (ev) => { mouse.x = ev.clientX / W * 2 - 1; mouse.y = ev.clientY / H * 2 - 1; });
  function tickGrow() {
    mouse.sx = lerp(mouse.sx, mouse.x, 0.06); mouse.sy = lerp(mouse.sy, mouse.y, 0.06);
    grows.forEach(({ el, sec }) => {
      const r = sec.getBoundingClientRect();
      if (r.bottom < -50 || r.top > H + 50) return;
      const t1 = reduce ? 1 : ease(clamp((H - r.top) / H));
      const t2 = reduce ? 0 : clamp(-r.top / Math.max(1, r.height - H));
      el.style.setProperty("--co", (0.25 + 0.75 * t1).toFixed(3));
      el.style.setProperty("--cs", (1.1 - 0.1 * t1 - 0.05 * t2).toFixed(4));
      el.style.setProperty("--cd", (0.55 * t2).toFixed(3));
      el.style.setProperty("--px", mouse.sx.toFixed(3)); el.style.setProperty("--py", mouse.sy.toFixed(3));
    });
  }

  /* =========================================================
     PARALLAX & FULL-BLEED PICTURES
     ========================================================= */
  const para = [...document.querySelectorAll("[data-parallax]")];
  const bleeds = [...document.querySelectorAll(".bleed")].map((el) => ({ el, img: el.querySelector(".bleed__img") }));
  function tickPara() {
    para.forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.bottom < -400 || r.top > H + 400) return;
      const c = (r.top + r.height / 2 - H / 2) / H;
      el.style.translate = `0 ${(c * +el.dataset.parallax).toFixed(1)}px`;
    });
    bleeds.forEach(({ el, img }) => {
      const r = el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > H) return;
      const c = (r.top + r.height / 2 - H / 2) / (H + r.height);
      img.style.transform = `translate3d(0, ${(c * -22).toFixed(2)}%, 0)`;
    });
  }

  /* ---------- loop ---------- */
  function onResize() { W = innerWidth; H = innerHeight; fitText(); layoutStory(); layoutOutro(); }
  addEventListener("resize", onResize);
  fitText(); layoutStory(); layoutOutro();
  document.fonts?.ready.then(onResize);

  (function loop(now) {
    tickStory(now);
    odos.forEach(tickOdo);
    reveals.forEach(tickReveal);
    edges.forEach(tickEdge);
    tickPara();
    tickLines();
    tickGrow();
    tickOutro();
    requestAnimationFrame(loop);
  })(performance.now());

  return { enter, useReal, observe };
})();
