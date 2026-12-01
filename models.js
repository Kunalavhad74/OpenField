/* OpenField Models page — no build step, vanilla JS.
   Reads the live signed catalog from /api/catalog.json (envelope {payload, signature})
   and renders every model the app can run. */
"use strict";

// kind → human badge label (per the signed catalog schema)
const KIND_LABEL = {
  diffusion_model: "Diffusion",
  audio: "Audio",
  faceswap: "Faces",
  lipsync: "Lip-sync",
  lora: "LoRA",
  upscale_model: "Upscale",
};

// Which filter chip a model belongs to. Diffusion models cover both image and video,
// so we split them by the name's mode tag ("(video gen)" vs "(image gen)"); everything
// else maps straight to a chip by kind.
function modeOf(m) {
  const k = m.kind || "";
  if (k === "diffusion_model") {
    const n = (m.name || "").toLowerCase();
    if (n.indexOf("image") !== -1) return "image";
    return "video"; // video gen, colorization (video), talking photo, …
  }
  if (k === "audio") return "audio";
  if (k === "faceswap") return "faces";
  if (k === "lipsync") return "lipsync";
  if (k === "lora") return "lora";
  if (k === "upscale_model") return "upscale";
  return "video";
}

function escapeHtml(s) {
  return String(s == null ? "" : s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// One line of the model's variant file names. Multi-file variants carry a `files[]`
// array (and an empty `filename`), so we list those paths; plain variants use `filename`.
function fileNames(v) {
  const out = [];
  if (v && Array.isArray(v.files)) {
    for (const f of v.files) if (f && f.path) out.push(f.path);
  }
  if (v && v.filename) out.push(v.filename);
  return out;
}

// Human "min tier" label: "Min tier N" or "All tiers" when it starts at tier 1.
function minTierLabel(m) {
  const tiers = (m.variants || []).map((v) => (v && v.min_tier ? Number(v.min_tier) : 0)).filter((t) => t > 0);
  const min = tiers.length ? Math.min.apply(null, tiers) : 0;
  if (!min) return "";
  if (min === 1) return "All tiers";
  return "Min tier " + min;
}

function modelCard(m) {
  const badge = KIND_LABEL[m.kind] || (m.kind ? escapeHtml(m.kind) : "Model");
  const files = (m.variants || []).reduce(function (acc, v) {
    return acc.concat(fileNames(v));
  }, []);
  const filesHtml = files.length
    ? '<div class="mfiles">' + files.map(escapeHtml).join(" · ") + "</div>"
    : "";
  const tier = minTierLabel(m);
  return (
    '<article class="mrow" data-reveal>' +
      '<div class="mrow-top">' +
        '<span class="mkind">' + badge + "</span>" +
        (tier ? '<span class="mtier">' + tier + "</span>" : "") +
      "</div>" +
      "<h3>" + escapeHtml(m.name || m.id) + "</h3>" +
      "<p>" + escapeHtml(m.description || "") + "</p>" +
      filesHtml +
    "</article>"
  );
}

let MODELS = [];
const grid = document.getElementById("model-grid");
const chipsEl = document.getElementById("chips");
const chips = Array.prototype.slice.call(chipsEl ? chipsEl.querySelectorAll(".chip") : []);
const searchEl = document.getElementById("model-search");
const liveLabel = document.getElementById("live-label");
const countEl = document.getElementById("result-count");

// Re-observe the freshly-rendered [data-reveal] cards.
function revealAll() {
  if (!("IntersectionObserver" in window)) {
    document.querySelectorAll("[data-reveal]").forEach((n) => n.classList.add("in"));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) {
          en.target.classList.add("in");
          io.unobserve(en.target);
        }
      });
    },
    { threshold: 0.1, rootMargin: "0px 0px -8% 0px" }
  );
  document.querySelectorAll("[data-reveal]:not(.in)").forEach((n) => io.observe(n));
}

function applyFilters() {
  if (!grid) return;
  const activeChip = chips.find((c) => c.classList.contains("active"));
  const kind = activeChip ? activeChip.getAttribute("data-filter") : "all";
  const q = searchEl ? searchEl.value.trim().toLowerCase() : "";

  const rows = Array.prototype.slice.call(grid.querySelectorAll(".mrow"));
  let shown = 0;
  rows.forEach((row) => {
    const m = MODELS[Number(row.getAttribute("data-i"))];
    if (!m) return;
    let ok = kind === "all" || modeOf(m) === kind;
    if (ok && q) {
      const hay = ((m.name || "") + " " + (m.description || "") + " " + (m.id || "") + " " + (m.kind || "")).toLowerCase();
      ok = hay.indexOf(q) !== -1;
    }
    row.style.display = ok ? "" : "none";
    if (ok) shown++;
  });

  if (countEl) {
    countEl.innerHTML = (q || kind !== "all")
      ? '<b>' + shown + "</b> of " + MODELS.length + " models"
      : "";
  }
  if (shown === 0 && MODELS.length) {
    let empty = grid.querySelector(".empty");
    if (!empty) {
      empty = document.createElement("div");
      empty.className = "empty";
      empty.textContent = "No models match that filter.";
      grid.appendChild(empty);
    }
    empty.hidden = false;
  }
}

function render() {
  if (!grid) return;
  if (!MODELS.length) {
    grid.innerHTML =
      '<div class="empty">The catalog is empty right now — check back soon.</div>';
    return;
  }
  grid.innerHTML = MODELS.map(modelCard).join("");
  Array.prototype.slice.call(grid.querySelectorAll(".mrow")).forEach((row, i) =>
    row.setAttribute("data-i", String(i))
  );
  revealAll();
  applyFilters();
}

function showError() {
  if (!grid) return;
  grid.innerHTML =
    '<div class="cat-error">' +
      '<div class="err-ic">📡</div>' +
      "<h3>Couldn't load the catalog</h3>" +
      "<p>You're probably offline — this page reads the signed catalog from " +
      "<code>/api/catalog.json</code>. The app fetches it automatically whenever it's online, so nothing is lost.</p>" +
      '<button class="btn btn-primary btn-sm" id="retry-catalog">Try again</button>' +
    "</div>";
  const r = grid.querySelector("#retry-catalog");
  if (r) r.addEventListener("click", load);
  if (liveLabel) liveLabel.textContent = "Catalog offline";
}

async function load() {
  if (liveLabel) liveLabel.textContent = "Loading…";
  if (grid) grid.innerHTML = '<div class="empty">Loading catalog…</div>';
  let inner;
  try {
    const resp = await fetch("/api/catalog.json", { cache: "no-store" });
    if (!resp.ok) throw new Error("HTTP " + resp.status);
    const envelope = await resp.json();
    // envelope: { payload: "<inner JSON string>", signature: "…" }
    if (!envelope || typeof envelope.payload !== "string") throw new Error("bad envelope");
    inner = JSON.parse(envelope.payload);
  } catch (err) {
    console.warn("OpenField: failed to load catalog", err);
    showError();
    return;
  }
  MODELS = Array.isArray(inner.models) ? inner.models : [];
  if (liveLabel) liveLabel.textContent = "catalog v" + inner.version + " · " + inner.published_at;
  if (!MODELS.length) {
    if (grid)
      grid.innerHTML =
        '<div class="empty">The catalog is empty right now — check back soon.</div>';
    if (liveLabel) liveLabel.textContent = "catalog v" + inner.version + " · " + inner.published_at;
    return;
  }
  render();
}

// ---- wiring ----
if (chipsEl) {
  chipsEl.addEventListener("click", (e) => {
    const chip = e.target.closest(".chip");
    if (!chip) return;
    chips.forEach((c) => c.classList.remove("active"));
    chip.classList.add("active");
    applyFilters();
  });
}
if (searchEl) {
  searchEl.addEventListener("input", applyFilters);
}

document.addEventListener("DOMContentLoaded", load);
