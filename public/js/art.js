/* Generated motion-design artwork used wherever a real image is missing
   (and in the preview). Each variant is a small animated SVG "frame". */
const ART_COLORS = { blue: "#3465a7", dark: "#17376f", cream: "#ece8dc", red: "#e4332a", yellow: "#efee32" };

function artSVG(v, label = "") {
  const c = ART_COLORS;
  const variants = [
    // 0 — circle + bars (explainer)
    `<rect width="400" height="300" fill="${c.blue}"/>
     <circle class="a-spin" cx="140" cy="150" r="78" fill="${c.yellow}"/>
     <rect class="a-bar" x="240" y="96" width="110" height="18" rx="9" fill="${c.cream}"/>
     <rect class="a-bar a-d1" x="240" y="128" width="80" height="18" rx="9" fill="${c.cream}"/>
     <rect class="a-bar a-d2" x="240" y="160" width="96" height="18" rx="9" fill="${c.red}"/>`,
    // 1 — concentric rings + triangle (brand)
    `<rect width="400" height="300" fill="${c.red}"/>
     <g class="a-pulse"><circle cx="200" cy="150" r="110" fill="none" stroke="${c.cream}" stroke-width="14"/>
     <circle cx="200" cy="150" r="70" fill="none" stroke="${c.yellow}" stroke-width="14"/></g>
     <path class="a-spin" d="M178 112 L246 150 L178 188 Z" fill="${c.dark}"/>`,
    // 2 — editing timeline tracks
    `<rect width="400" height="300" fill="${c.dark}"/>
     <rect x="30" y="58" width="340" height="120" rx="8" fill="${c.blue}"/>
     <circle cx="200" cy="118" r="26" fill="${c.yellow}"/><path d="M192 104 L214 118 L192 132 Z" fill="${c.dark}"/>
     <rect class="a-clip" x="30" y="200" width="120" height="16" rx="4" fill="${c.red}"/>
     <rect class="a-clip a-d1" x="160" y="200" width="90" height="16" rx="4" fill="${c.yellow}"/>
     <rect class="a-clip a-d2" x="60" y="226" width="150" height="16" rx="4" fill="${c.cream}"/>
     <rect class="a-clip a-d1" x="220" y="226" width="110" height="16" rx="4" fill="${c.blue}"/>
     <rect class="a-head" x="0" y="190" width="3" height="62" fill="${c.cream}"/>`,
    // 3 — wedding: soft circles / rings
    `<rect width="400" height="300" fill="${c.cream}"/>
     <circle class="a-float" cx="170" cy="150" r="64" fill="none" stroke="${c.red}" stroke-width="12"/>
     <circle class="a-float a-d1" cx="232" cy="150" r="64" fill="none" stroke="${c.blue}" stroke-width="12"/>
     <circle class="a-twinkle" cx="320" cy="70" r="6" fill="${c.yellow}"/><circle class="a-twinkle a-d2" cx="80" cy="230" r="5" fill="${c.red}"/>`,
    // 4 — social: phone frame + likes
    `<rect width="400" height="300" fill="${c.yellow}"/>
     <rect x="150" y="30" width="100" height="240" rx="16" fill="${c.dark}"/>
     <rect x="160" y="48" width="80" height="140" rx="6" fill="${c.red}"/>
     <path class="a-pulse" d="M200 120 c-10-16-34-8-30 10 c4 14 30 28 30 28 s26-14 30-28 c4-18-20-26-30-10z" fill="${c.cream}"/>
     <rect class="a-bar" x="160" y="204" width="80" height="10" rx="5" fill="${c.cream}"/>
     <rect class="a-bar a-d1" x="160" y="222" width="54" height="10" rx="5" fill="${c.blue}"/>`,
    // 5 — education: board + shapes
    `<rect width="400" height="300" fill="${c.blue}"/>
     <rect x="60" y="50" width="280" height="170" rx="8" fill="${c.cream}"/>
     <path class="a-draw" d="M90 180 L150 120 L200 150 L260 90 L310 110" fill="none" stroke="${c.red}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
     <circle class="a-spin" cx="300" cy="235" r="28" fill="${c.yellow}"/>`,
  ];
  const body = variants[((v % variants.length) + variants.length) % variants.length];
  const text = label ? `<text x="20" y="282" font-family="Anton, Impact, sans-serif" font-size="22" fill="${v % 6 === 3 || v % 6 === 4 ? c.dark : c.cream}" letter-spacing="1">${escapeHtml(label).toUpperCase()}</text>` : "";
  return `<svg class="art" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${body}${text}</svg>`;
}
