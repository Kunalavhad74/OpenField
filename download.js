/* OpenField download page — no build step, vanilla JS. */
"use strict";

const FAQ = [
  { q: "Is it really free?", a: "Yes. No accounts, no credits, no monthly fee. You only pay for the electricity that runs your own GPU." },
  { q: "Do my prompts or images leave my machine?", a: "No. OpenField runs inference on your local GPU. The only network access is fetching the signed model catalog and the model files you explicitly choose to download." },
  { q: "What GPU do I need?", a: "Any NVIDIA CUDA GPU from about 4 GB up to 32 GB. OpenField auto-detects your VRAM tier and picks the model quality that fits — smaller GPUs use lighter quantizations." },
  { q: "Do I have to download every model?", a: "No. Nothing is fetched automatically. For each model you choose: download it from its original source, or load a copy you already have on disk." },
  { q: "How big is the download?", a: "The app is a single ~4.3 GB package (backend + ComfyUI + web studio). Model files are downloaded on demand, so only grab what you'll actually use." },
  { q: "Can I add new models myself?", a: "Yes. The app reads a signed catalog you host. Add a model to that catalog and it appears in the app — no rebuild required." },
  { q: "Do I need Python or Node.js installed?", a: "No. Everything, including the Python runtime ComfyUI needs, is bundled inside the folder you unzip." },
  { q: "What if I get a SmartScreen / antivirus warning?", a: "The exe is unsigned (it's a self-contained community build), so Windows may flag it once. This is expected — the app only talks to your own GPU and 127.0.0.1. Verify the SHA-256 below and run it from a folder you control." },
];

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function renderFaq() {
  const el = document.getElementById("faq-list");
  if (!el) return;
  el.innerHTML = FAQ.map((f) => `
    <div class="faq-item" data-i>
      <button class="faq-q" aria-expanded="false">${f.q}<span class="pm">+</span></button>
      <div class="faq-a"><p>${f.a}</p></div>
    </div>`).join("");
  el.querySelectorAll(".faq-q").forEach((b) => b.addEventListener("click", () => {
    const item = b.closest(".faq-item");
    const open = item.classList.toggle("open");
    b.setAttribute("aria-expanded", open ? "true" : "false");
  }));
}

// ---- download button ----
// The zip is not guaranteed to be served by this static site, so we pick a
// working URL at runtime: try the colocated zip first, then the operator's
// release host. We HEAD each in order and use the first that returns 200.
const ZIP_URLS = [
  "./openfield-0.1.0-win64.zip",
  "https://openfield-pages.higgsfeild.workers.dev/openfield-0.1.0-win64.zip",
];

function setBtn(label, { disabled = false, busy = false, href = null } = {}) {
  const btn = document.getElementById("dl-btn");
  if (!btn) return;
  const l = btn.querySelector(".dl-btn-label");
  if (l) l.textContent = label;
  btn.classList.toggle("is-disabled", disabled);
  btn.style.pointerEvents = disabled ? "none" : "";
  btn.style.opacity = disabled ? "0.55" : "";
  btn.setAttribute("aria-busy", busy ? "true" : "false");
  btn.setAttribute("aria-disabled", disabled ? "true" : "false");
  if (href) { btn.setAttribute("href", href); btn.setAttribute("download", ""); }
  else { btn.removeAttribute("href"); btn.removeAttribute("download"); }
}

async function headOk(url) {
  try {
    const res = await fetch(url, { method: "HEAD", cache: "no-store", mode: "cors" });
    return res.ok; // 2xx
  } catch {
    return false;
  }
}

async function wireDownload() {
  setBtn("Checking for the download…", { busy: true });

  // Resolve each candidate to an absolute URL for the HEAD check.
  for (const raw of ZIP_URLS) {
    let url = raw;
    try { url = new URL(raw, window.location.href).href; } catch { url = raw; }
    if (await headOk(url)) {
      // Prefer a real href on the anchor so it's right-click / middle-click
      // friendly and works even if JS partially fails.
      setBtn("Download OpenField for Windows", { href: url });
      return;
    }
  }

  // Nothing reachable — be honest and stop the click from navigating.
  setBtn("Direct download unavailable", { disabled: true });
  const note = document.getElementById("dl-hash");
  if (note) {
    note.innerHTML = 'Direct download unavailable — <b>contact the operator</b> to grab the release.';
  }
}

// ---- SHA-256 ----
// Fetch the published sidecar and show the real hash. Graceful on failure.
async function loadHash() {
  const el = document.getElementById("dl-hash");
  if (!el) return;
  try {
    const res = await fetch("openfield-0.1.0-win64.zip.sha256", { cache: "no-store" });
    if (res.ok) {
      const txt = (await res.text()).trim().split(/\s+/)[0];
      if (/^[0-9a-f]{64}$/i.test(txt)) {
        el.innerHTML = `SHA-256: <code>${txt}</code>`;
        return;
      }
    }
  } catch { /* offline / not published */ }
  el.innerHTML = "SHA-256 provided after download · verify before running";
}

// ---- reveal on scroll ----
function reveal() {
  if (!("IntersectionObserver" in window)) {
    document.querySelectorAll("[data-reveal]").forEach((n) => n.classList.add("in"));
    return;
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
  }, { threshold: 0.12 });
  document.querySelectorAll("[data-reveal]").forEach((n) => io.observe(n));
}

document.addEventListener("DOMContentLoaded", () => {
  renderFaq();
  wireDownload();
  loadHash();
  reveal();
});
