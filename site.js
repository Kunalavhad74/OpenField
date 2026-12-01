/* OpenField public site — no build step, vanilla JS.
   Home mirrors Higgsfield: sticky feature tabs + per-tab sections,
   a media-card hero + promo, a live model catalog (from /api/catalog.json),
   search filtering, an MCP coming-soon modal, and reveal-on-scroll. */
"use strict";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));
}

// Map a model `kind` to an emoji for the .mrow icon.
const KIND_ICONS = {
  video: "🎬",
  image: "🖼️",
  audio: "🎙️",
  tts: "🗣️",
  faceswap: "👤",
  lipsync: "🗣️",
  upscale: "⬆️",
  interp: "🎞️",
  edit: "🎥",
  portrait: "🖼️",
  restore: "✨",
  lora: "🧬",
  colorize: "🎨",
};
function iconForKind(kind) {
  if (!kind) return "📦";
  return KIND_ICONS[String(kind).toLowerCase()] || "📦";
}

// ---------------------------------------------------------------------------
// Nav tabs: click → smooth scroll + active, MCP → open modal (no navigate).
// Plus a scrollspy (IntersectionObserver on the sections) that keeps the
// active tab in sync with what's on screen.
// ---------------------------------------------------------------------------

// Section ids that the nav tabs map to. "mcp" has no section (opens a modal).
const SECTION_TABS = ["home", "image", "video", "audio", "agentic", "studios", "more"];

function setActiveTab(tabName) {
  document.querySelectorAll(".nav-tab").forEach((t) => {
    t.classList.toggle("active", t.dataset.tab === tabName);
  });
}

function wireTabs() {
  const tabs = Array.from(document.querySelectorAll(".nav-tab"));
  tabs.forEach((t) => {
    t.addEventListener("click", (e) => {
      const tab = t.dataset.tab;
      // MCP opens the modal and does NOT navigate or scroll.
      if (tab === "mcp") {
        e.preventDefault();
        openMcp();
        return;
      }
      // Prevent the browser's default anchor jump; we do a smooth scroll
      // that accounts for the sticky nav, then mark the tab active.
      e.preventDefault();
      setActiveTab(tab);
      const target = document.getElementById(tab);
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "start" });
      } else {
        // Unknown tab — fall back to top.
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    });
    // Keyboard: Enter/Space on the MCP button-like tab opens the modal.
    if (t.dataset.tab === "mcp") {
      t.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openMcp();
        }
      });
    }
  });
}

// Scrollspy: as the user scrolls, highlight the tab whose section is in view.
function wireScrollspy() {
  const sections = SECTION_TABS
    .map((id) => document.getElementById(id))
    .filter(Boolean);
  if (!sections.length || !("IntersectionObserver" in window)) return;

  // Track the currently visible tab by section; only update when a new one
  // becomes the most-visible. We use rootMargin so a section is considered
  // "active" once it crosses ~ the sticky-nav band near the top.
  const visible = new Map(); // id -> intersection ratio
  const io = new IntersectionObserver((entries) => {
    for (const en of entries) {
      if (en.isIntersecting) visible.set(en.target.id, en.intersectionRatio);
      else visible.delete(en.target.id);
    }
    // Pick the visible section that is highest on the page.
    let best = null;
    for (const id of visible.keys()) {
      const sec = document.getElementById(id);
      if (!sec) continue;
      if (!best || sec.getBoundingClientRect().top < document.getElementById(best).getBoundingClientRect().top) {
        best = id;
      }
    }
    if (best && best !== currentScrollspy) {
      currentScrollspy = best;
      // Don't fight a tab the user explicitly clicked very recently.
      if (!recentClick) setActiveTab(best);
    }
  }, { threshold: [0.25, 0.5, 0.75], rootMargin: "-80px 0px -45% 0px" });

  let currentScrollspy = null;
  let recentClick = false;
  let clickTimer = null;
  // When the user clicks a tab, pause scrollspy briefly so it doesn't flip
  // the active state mid-scroll.
  document.querySelectorAll(".nav-tab").forEach((t) => {
    t.addEventListener("click", () => {
      recentClick = true;
      clearTimeout(clickTimer);
      clickTimer = setTimeout(() => { recentClick = false; }, 700);
    });
  });

  sections.forEach((s) => io.observe(s));
}

// ---------------------------------------------------------------------------
// Search: toggle the search bar, filter .card by title/description, close on
// Esc or outside-click.
// ---------------------------------------------------------------------------

function wireSearch() {
  const btn = document.getElementById("nav-search");
  const bar = document.getElementById("searchbar");
  const input = document.getElementById("search-input");
  if (!btn || !bar || !input) return;

  const cards = () => Array.from(document.querySelectorAll(".card"));

  function isOpen() { return !bar.hidden; }

  function applyFilter(q) {
    const needle = q.trim().toLowerCase();
    const all = cards();
    all.forEach((card) => {
      if (!needle) { card.hidden = false; return; }
      const h3 = card.querySelector("h3");
      const p = card.querySelector("p");
      const title = (h3 ? h3.textContent : "");
      const desc = (p ? p.textContent : "");
      const hay = (title + " " + desc).toLowerCase();
      card.hidden = !hay.includes(needle);
    });
    // If a section's entire set of cards is hidden, hide the whole section so
    // the page doesn't show empty gaps.
    document.querySelectorAll(".section, .hero-grid").forEach((sec) => {
      const secCards = Array.from(sec.querySelectorAll(".card"));
      if (!secCards.length) return;
      sec.hidden = secCards.every((c) => c.hidden);
    });
  }

  function openBar() {
    bar.hidden = false;
    btn.setAttribute("aria-expanded", "true");
    input.focus();
  }
  function closeBar() {
    bar.hidden = true;
    btn.setAttribute("aria-expanded", "false");
    input.value = "";
    applyFilter("");
    input.blur();
  }

  btn.addEventListener("click", () => {
    if (isOpen()) closeBar(); else openBar();
  });
  input.addEventListener("input", () => applyFilter(input.value));
  input.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { e.preventDefault(); closeBar(); }
  });
  document.addEventListener("click", (e) => {
    if (!isOpen()) return;
    if (bar.contains(e.target) || e.target === btn) return;
    closeBar();
  });
}

// ---------------------------------------------------------------------------
// MCP coming-soon modal: open/close (backdrop, X, Esc), and a "Notify me"
// form that validates a basic email and swaps for a success message.
// ---------------------------------------------------------------------------

let mcpOpen = false;

function mcpModal() { return document.getElementById("mcp-modal"); }

function openMcp() {
  const m = mcpModal();
  if (!m) return;
  m.hidden = false;
  mcpOpen = true;
  document.body.style.overflow = "hidden";
  // Focus the email input for quick entry.
  const email = document.getElementById("mcp-email");
  if (email && !email.disabled) {
    setTimeout(() => email.focus(), 20);
  }
}

function closeMcp() {
  const m = mcpModal();
  if (!m || m.hidden) { mcpOpen = false; return; }
  m.hidden = true;
  mcpOpen = false;
  document.body.style.overflow = "";
}

function wireMcpModal() {
  const m = mcpModal();
  if (!m) return;
  // Backdrop + X both close.
  m.querySelectorAll("[data-close]").forEach((el) => {
    el.addEventListener("click", closeMcp);
  });
  // Esc closes (only when the modal is actually open).
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && mcpOpen) closeMcp();
  });

  // "Notify me" form: validate a basic email, then swap the form for a
  // success message. Client-side only — no backend, no network.
  const form = document.getElementById("mcp-notify");
  if (!form) return;
  const email = document.getElementById("mcp-email");
  const msg = document.getElementById("mcp-notify-msg");
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!email) return;
    const val = (email.value || "").trim();
    if (!EMAIL_RE.test(val)) {
      msg.style.color = "#ff8a8a";
      msg.textContent = "Please enter a valid email address.";
      return;
    }
    // Success: replace the form contents with a confirmation.
    msg.style.color = "var(--lime)";
    msg.textContent = "You're on the list ✓";
    if (email) email.disabled = true;
    const submit = form.querySelector('button[type="submit"]');
    if (submit) submit.disabled = true;
  });
}

// ---------------------------------------------------------------------------
// Model catalog: fetch the signed catalog, parse the inner payload, render
// .mrow cards in #more, and update the "New drops" pill count.
// ---------------------------------------------------------------------------

function renderModels(models, container) {
  if (!container) return;
  if (!Array.isArray(models) || models.length === 0) {
    container.innerHTML =
      '<p class="empty">No models available right now — check back soon.</p>';
    return;
  }
  container.innerHTML = models.map((m) => {
    const kind = (m.kind || "model");
    const icon = iconForKind(m.kind);
    const name = escapeHtml(m.name || m.id || "model");
    const desc = escapeHtml(m.description || "");
    // min tier: smallest min_tier across variants, or a single value.
    let minTier = null;
    if (Array.isArray(m.variants) && m.variants.length) {
      const tiers = m.variants
        .map((v) => (typeof v.min_tier === "number" ? v.min_tier : null))
        .filter((t) => t !== null);
      if (tiers.length) minTier = Math.min.apply(null, tiers);
    } else if (typeof m.min_tier === "number") {
      minTier = m.min_tier;
    }
    const tierBadge =
      minTier !== null
        ? '<span class="mtier">min tier ' + minTier + "</span>"
        : "";
    const kindBadge = '<span class="mkind">' + escapeHtml(kind) + "</span>";

    return (
      '<a class="mrow" href="models.html" data-reveal>' +
        '<div class="mrow-top">' +
          '<span style="display:inline-flex; align-items:center; gap:8px;">' +
            '<span class="card-ic" style="width:34px;height:34px;font-size:16px;margin:0;">' + icon + "</span>" +
            "<b>" + name + "</b>" +
          "</span>" +
          "<span style=\"display:inline-flex; gap:8px; align-items:center;\">" +
            kindBadge +
            tierBadge +
          "</span>" +
        "</div>" +
        (desc ? "<p>" + desc + "</p>" : "") +
      "</a>"
    );
  }).join("");
}

function setDropsCount(n) {
  const el = document.getElementById("drops-count");
  if (el) el.textContent = String(n);
}

async function loadCatalog() {
  const container = document.getElementById("model-catalog");
  if (!container) return;
  try {
    const res = await fetch("/api/catalog.json", { cache: "no-store" });
    if (!res.ok) throw new Error("catalog " + res.status);
    const resp = await res.json();
    // Shape: { payload: "<inner JSON string>", signature: "<base64 ed25519>" }
    const inner = JSON.parse(resp.payload);
    const models = Array.isArray(inner) ? inner : (inner.models || []);
    renderModels(models, container);
    setDropsCount(models.length);
    reobserveReveals();
  } catch (err) {
    // Graceful empty state (offline / no catalog yet).
    container.innerHTML =
      '<p class="empty">Catalog unavailable right now — ' +
      "the app still ships with all models built in. " +
      'Try <a href="models.html" style="color:var(--lime);">models.html</a>.</p>';
  }
}

// ---------------------------------------------------------------------------
// Reveal-on-scroll: IntersectionObserver adds .in to [data-reveal].
// ---------------------------------------------------------------------------

let revealObserver = null;

function reobserveReveals() {
  if (!("IntersectionObserver" in window)) return;
  if (!revealObserver) {
    revealObserver = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) {
          en.target.classList.add("in");
          revealObserver.unobserve(en.target);
        }
      });
    }, { threshold: 0.12 });
  }
  document.querySelectorAll("[data-reveal]:not(.in)").forEach((n) => {
    revealObserver.observe(n);
  });
}

// ---------------------------------------------------------------------------
// Boot
// ---------------------------------------------------------------------------

document.addEventListener("DOMContentLoaded", () => {
  wireTabs();
  wireScrollspy();
  wireSearch();
  wireMcpModal();
  loadCatalog();
  reobserveReveals();
});
