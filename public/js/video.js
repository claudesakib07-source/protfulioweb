/* Shared helper (site + admin): turn any video link into an embed URL + thumbnail */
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

function escapeHtml(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
