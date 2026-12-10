/* assets/js/easter-egg.js
   "GTNmed in one picture": a three-step explainer opened from the footer mark.
     1. a patient record is a timeline of visits
     2. the timeline becomes a heterogeneous graph
     3. a graph transformer attends over it
   Plain SVG, no dependencies. Colours follow the site theme (--pc-* variables).
   The attention weights in step 3 are illustrative, not model output.
*/

(() => {
  "use strict";

  const OVERLAY_ID = "ih-easter-overlay";
  const STYLE_ID = "ih-easter-style";
  const SVG_NS = "http://www.w3.org/2000/svg";

  const TYPES = {
    patient:   { label: "Patient",   mark: "P",  color: "#8f7ee7", about: "the person the record belongs to" },
    visit:     { label: "Visit",     mark: "V",  color: "#5b9fe0", about: "a hospital encounter, ordered in time" },
    diagnosis: { label: "Diagnosis", mark: "Dx", color: "#d6a23f", about: "a condition recorded during a visit" },
    drug:      { label: "Drug",      mark: "Rx", color: "#4fae8a", about: "a medication prescribed during a visit" },
    lab:       { label: "Lab test",  mark: "L",  color: "#d9706a", about: "a measurement taken during a visit" },
    outcome:   { label: "Outcome",   mark: "?",  color: "#c86aa8", about: "what the model is asked to predict" }
  };

  /* step = first step at which the element is visible; w = illustrative attention weight */
  const NODES = [
    { id: "p",    type: "patient",   label: "Patient",         x: 60,  y: 165, step: 1, side: "below", w: 0.25 },
    { id: "v1",   type: "visit",     label: "Visit 1",         x: 200, y: 165, step: 1, side: "above", w: 0.35 },
    { id: "v2",   type: "visit",     label: "Visit 2",         x: 360, y: 165, step: 1, side: "above", w: 0.45 },
    { id: "v3",   type: "visit",     label: "Visit 3",         x: 520, y: 165, step: 1, side: "above", w: 0.55 },
    { id: "t2d",  type: "diagnosis", label: "Type 2 diabetes", x: 280, y: 70,  step: 2, side: "above", w: 0.9 },
    { id: "htn",  type: "diagnosis", label: "Hypertension",    x: 440, y: 70,  step: 2, side: "above", w: 0.6 },
    { id: "hba",  type: "lab",       label: "HbA1c",           x: 150, y: 258, step: 2, side: "below", w: 0.75 },
    { id: "met",  type: "drug",      label: "Metformin",       x: 250, y: 258, step: 2, side: "below", w: 0.3 },
    { id: "cre",  type: "lab",       label: "Creatinine",      x: 340, y: 258, step: 2, side: "below", w: 0.5 },
    { id: "lis",  type: "drug",      label: "Lisinopril",      x: 440, y: 258, step: 2, side: "below", w: 0.35 },
    { id: "ldl",  type: "lab",       label: "LDL-C",           x: 540, y: 258, step: 2, side: "below", w: 0.2 },
    { id: "out",  type: "outcome",   label: "Readmission",     x: 630, y: 165, step: 3, side: "below", w: 0 }
  ];

  /* kind: "time" (visit order), "link" (visit to clinical entity), "predict" */
  const EDGES = [
    { a: "p",  b: "v1",  kind: "time", step: 1 },
    { a: "v1", b: "v2",  kind: "time", step: 1 },
    { a: "v2", b: "v3",  kind: "time", step: 1 },
    { a: "v1", b: "hba", kind: "link", step: 2 },
    { a: "v1", b: "met", kind: "link", step: 2 },
    { a: "v1", b: "t2d", kind: "link", step: 2 },
    { a: "v2", b: "t2d", kind: "link", step: 2 },
    { a: "v2", b: "cre", kind: "link", step: 2 },
    { a: "v2", b: "lis", kind: "link", step: 2 },
    { a: "v2", b: "htn", kind: "link", step: 2 },
    { a: "v3", b: "htn", kind: "link", step: 2 },
    { a: "v3", b: "lis", kind: "link", step: 2 },
    { a: "v3", b: "ldl", kind: "link", step: 2 },
    { a: "v3", b: "out", kind: "predict", step: 3 }
  ];

  const STEPS = [
    {
      tab: "Record",
      text: "A patient's electronic health record is a timeline: a sequence of hospital visits, ordered in time."
    },
    {
      tab: "Graph",
      text: "The timeline becomes a graph. Each visit is linked to what happened in it: diagnoses, drugs, lab tests. Visits share entities, and no two visits look alike, so the graph is sparse and heterogeneous."
    },
    {
      tab: "Model",
      text: "GTNmed, a graph transformer, attends over the whole graph. Thicker lines mark the events that weigh most for a prediction. The weights shown here are illustrative."
    }
  ];

  const byId = {};
  NODES.forEach((n) => { byId[n.id] = n; });

  let step = 1;
  let opener = null;

  function radius(node) {
    return node.type === "patient" ? 15 : 13;
  }

  function ensureStyles() {
    if (document.getElementById(STYLE_ID)) return;

    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = `
      #${OVERLAY_ID} {
        --egg-bg: var(--pc-bg, #0f1117);
        --egg-text: var(--pc-text, #dadada);
        --egg-muted: var(--pc-text-muted, #9a9a9a);
        --egg-accent: var(--pc-accent, #6db3f2);
        --egg-border: var(--pc-border, rgba(255,255,255,0.1));
        position: fixed;
        inset: 0;
        z-index: 999999;
        display: grid;
        place-items: center;
        padding: 16px;
        background: rgba(0,0,0,0.6);
        opacity: 0;
        visibility: hidden;
        transition: opacity 200ms ease, visibility 0s linear 200ms;
        font-family: inherit;
      }
      #${OVERLAY_ID}.open {
        opacity: 1;
        visibility: visible;
        transition: opacity 200ms ease;
      }
      #${OVERLAY_ID} .egg-panel {
        box-sizing: border-box;
        width: min(760px, 100%);
        max-height: 100%;
        overflow-y: auto;
        padding: 22px 24px 18px;
        border-radius: 12px;
        background: var(--egg-bg);
        color: var(--egg-text);
        border: 1px solid var(--egg-border);
        text-align: left;
      }
      #${OVERLAY_ID} .egg-head {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 16px;
      }
      #${OVERLAY_ID} .egg-title {
        margin: 0;
        font-size: 20px;
        font-weight: 700;
        line-height: 1.3;
        color: var(--egg-text);
      }
      #${OVERLAY_ID} .egg-text {
        margin: 6px 0 0;
        min-height: 3.1em;
        font-size: 14px;
        line-height: 1.55;
        color: var(--egg-muted);
      }
      #${OVERLAY_ID} button {
        font: inherit;
        cursor: pointer;
      }
      #${OVERLAY_ID} .egg-close {
        flex: none;
        width: 32px;
        height: 32px;
        border: 1px solid var(--egg-border);
        border-radius: 8px;
        background: none;
        color: var(--egg-muted);
        font-size: 14px;
        line-height: 1;
        transition: color 150ms ease, border-color 150ms ease;
      }
      #${OVERLAY_ID} .egg-close:hover {
        color: var(--egg-text);
        border-color: var(--egg-muted);
      }
      #${OVERLAY_ID} .egg-stage {
        margin: 14px 0 0;
        overflow-x: auto;
        border-top: 1px solid var(--egg-border);
        border-bottom: 1px solid var(--egg-border);
      }
      #${OVERLAY_ID} svg {
        display: block;
        width: 100%;
        min-width: 560px;
        height: auto;
      }
      #${OVERLAY_ID} .egg-info {
        margin: 10px 0 0;
        min-height: 1.5em;
        font-size: 13px;
        line-height: 1.5;
        color: var(--egg-muted);
      }
      #${OVERLAY_ID} .egg-info strong {
        color: var(--egg-text);
        font-weight: 600;
      }
      #${OVERLAY_ID} .egg-foot {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        flex-wrap: wrap;
        margin-top: 14px;
      }
      #${OVERLAY_ID} .egg-tabs {
        display: flex;
        gap: 6px;
      }
      #${OVERLAY_ID} .egg-tab {
        padding: 5px 12px;
        border: 1px solid var(--egg-border);
        border-radius: 999px;
        background: none;
        color: var(--egg-muted);
        font-size: 13px;
        transition: color 150ms ease, border-color 150ms ease, background-color 150ms ease;
      }
      #${OVERLAY_ID} .egg-tab:hover {
        color: var(--egg-text);
      }
      #${OVERLAY_ID} .egg-tab[aria-current="step"] {
        border-color: var(--egg-accent);
        color: var(--egg-accent);
      }
      #${OVERLAY_ID} .egg-nav {
        display: flex;
        gap: 6px;
      }
      #${OVERLAY_ID} .egg-btn {
        padding: 6px 14px;
        border: 1px solid var(--egg-border);
        border-radius: 8px;
        background: none;
        color: var(--egg-text);
        font-size: 13px;
        transition: border-color 150ms ease, opacity 150ms ease;
      }
      #${OVERLAY_ID} .egg-btn:hover:not(:disabled) {
        border-color: var(--egg-accent);
      }
      #${OVERLAY_ID} .egg-btn:disabled {
        opacity: 0.35;
        cursor: default;
      }
      #${OVERLAY_ID} .egg-btn--primary {
        border-color: var(--egg-accent);
        background: var(--egg-accent);
        color: var(--egg-bg);
        font-weight: 600;
      }
      #${OVERLAY_ID} button:focus-visible {
        outline: 2px solid var(--egg-accent);
        outline-offset: 2px;
      }

      /* Diagram */
      /* Elements tagged s2 / s3 stay hidden until their step */
      #${OVERLAY_ID} [data-step="1"] .s2,
      #${OVERLAY_ID} [data-step="1"] .s3,
      #${OVERLAY_ID} [data-step="2"] .s3 {
        opacity: 0 !important;
        pointer-events: none;
      }
      #${OVERLAY_ID} g.s2,
      #${OVERLAY_ID} g.s3 {
        transition: opacity 400ms ease;
      }
      #${OVERLAY_ID} .egg-edge {
        stroke: var(--egg-muted);
        stroke-width: 1;
        fill: none;
        opacity: 0.55;
        transition: opacity 300ms ease;
      }
      #${OVERLAY_ID} .egg-edge--time {
        stroke-width: 1.5;
        opacity: 0.9;
      }
      #${OVERLAY_ID} .egg-edge--link {
        stroke-dasharray: 3 4;
      }
      #${OVERLAY_ID} .egg-edge--predict {
        stroke: var(--egg-accent);
        stroke-width: 1.5;
        stroke-dasharray: 2 4;
        opacity: 1;
      }
      #${OVERLAY_ID} .egg-arrow {
        fill: var(--egg-muted);
      }
      #${OVERLAY_ID} .egg-arrow--accent {
        fill: var(--egg-accent);
      }
      #${OVERLAY_ID} .egg-att {
        stroke: var(--egg-accent);
        fill: none;
        stroke-linecap: round;
        stroke-dasharray: 1;
        stroke-dashoffset: 1;
        transition: stroke-dashoffset 900ms ease 150ms, opacity 200ms ease;
      }
      #${OVERLAY_ID} [data-step="3"] .egg-att {
        stroke-dashoffset: 0;
      }
      #${OVERLAY_ID} .egg-node {
        cursor: pointer;
        outline: none;
        transition: opacity 200ms ease;
      }
      #${OVERLAY_ID} .egg-node .egg-node-bg {
        fill: var(--egg-bg);
      }
      #${OVERLAY_ID} .egg-node .egg-node-ring {
        fill-opacity: 0.16;
        stroke-width: 1.5;
        transition: fill-opacity 200ms ease;
      }
      #${OVERLAY_ID} .egg-node:hover .egg-node-ring,
      #${OVERLAY_ID} .egg-node:focus .egg-node-ring,
      #${OVERLAY_ID} .egg-node.on .egg-node-ring {
        fill-opacity: 0.4;
      }
      #${OVERLAY_ID} .egg-node:focus-visible .egg-node-ring {
        stroke-width: 2.5;
      }
      #${OVERLAY_ID} .egg-mark {
        fill: var(--egg-text);
        font-size: 9.5px;
        font-weight: 700;
        text-anchor: middle;
        dominant-baseline: central;
        pointer-events: none;
      }
      #${OVERLAY_ID} .egg-label {
        fill: var(--egg-muted);
        font-size: 11.5px;
        text-anchor: middle;
        pointer-events: none;
      }
      #${OVERLAY_ID} .egg-axis {
        fill: var(--egg-muted);
        font-size: 10.5px;
        letter-spacing: 0.08em;
        text-transform: uppercase;
        opacity: 0.7;
      }
      #${OVERLAY_ID} svg.has-active .egg-node:not(.on),
      #${OVERLAY_ID} svg.has-active .egg-edge:not(.on),
      #${OVERLAY_ID} svg.has-active .egg-att:not(.on) {
        opacity: 0.15;
      }

      @media (max-width: 600px) {
        #${OVERLAY_ID} .egg-panel { padding: 18px 16px 14px; }
        #${OVERLAY_ID} .egg-title { font-size: 18px; }
      }
      @media (prefers-reduced-motion: reduce) {
        #${OVERLAY_ID}, #${OVERLAY_ID} * { transition: none !important; }
      }
    `;
    document.head.appendChild(style);
  }

  function svgEl(name, attrs, text) {
    const el = document.createElementNS(SVG_NS, name);
    Object.keys(attrs || {}).forEach((key) => el.setAttribute(key, attrs[key]));
    if (text !== undefined) el.textContent = text;
    return el;
  }

  function stepClass(s) {
    return s > 1 ? "s" + s : "";
  }

  function buildDiagram() {
    const svg = svgEl("svg", {
      viewBox: "0 0 690 320",
      role: "group",
      "aria-label": "A patient record drawn as a graph. Use Tab to move between nodes."
    });

    const defs = svgEl("defs");
    [["egg-arrow", "egg-arrow"], ["egg-arrow-accent", "egg-arrow egg-arrow--accent"]].forEach(([id, cls]) => {
      const marker = svgEl("marker", {
        id, viewBox: "0 0 8 8", refX: "7", refY: "4", markerWidth: "7", markerHeight: "7", orient: "auto"
      });
      marker.appendChild(svgEl("path", { d: "M0,0.5 L8,4 L0,7.5 Z", class: cls }));
      defs.appendChild(marker);
    });
    svg.appendChild(defs);

    svg.appendChild(svgEl("text", { x: 40, y: 22, class: "egg-axis" }, "Time →"));

    /* Attention curves (step 3): from the outcome to every earlier node */
    const out = byId.out;
    NODES.forEach((n) => {
      if (n.id === "out") return;
      const bend = n.y === out.y ? -(40 + (out.x - n.x) * 0.1) : (n.y < out.y ? -30 : 30);
      const cx = (n.x + out.x) / 2;
      const cy = (n.y + out.y) / 2 + bend;
      svg.appendChild(svgEl("path", {
        d: "M" + out.x + "," + out.y + " Q" + cx + "," + cy + " " + n.x + "," + n.y,
        class: "egg-att s3",
        pathLength: "1",
        "stroke-width": (0.6 + n.w * 3.6).toFixed(2),
        "stroke-opacity": (0.25 + n.w * 0.6).toFixed(2),
        "data-a": "out",
        "data-b": n.id
      }));
    });

    /* Edges, shortened so arrowheads stop at the node border */
    EDGES.forEach((e) => {
      const a = byId[e.a];
      const b = byId[e.b];
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      const ux = (b.x - a.x) / len;
      const uy = (b.y - a.y) / len;
      const gap = e.kind === "link" ? 0 : 3;
      const attrs = {
        x1: a.x + ux * radius(a),
        y1: a.y + uy * radius(a),
        x2: b.x - ux * (radius(b) + gap),
        y2: b.y - uy * (radius(b) + gap),
        class: ("egg-edge egg-edge--" + e.kind + " " + stepClass(e.step)).trim(),
        "data-a": e.a,
        "data-b": e.b
      };
      if (e.kind === "time") attrs["marker-end"] = "url(#egg-arrow)";
      if (e.kind === "predict") attrs["marker-end"] = "url(#egg-arrow-accent)";
      svg.appendChild(svgEl("line", attrs));
    });

    NODES.forEach((n) => {
      const type = TYPES[n.type];
      const r = radius(n);
      const wrap = svgEl("g", { class: stepClass(n.step) });
      const g = svgEl("g", {
        class: "egg-node",
        tabindex: "0",
        role: "img",
        "aria-label": type.label + ": " + n.label,
        "data-id": n.id
      });
      g.appendChild(svgEl("circle", { cx: n.x, cy: n.y, r, class: "egg-node-bg" }));
      g.appendChild(svgEl("circle", { cx: n.x, cy: n.y, r, class: "egg-node-ring", fill: type.color, stroke: type.color }));
      g.appendChild(svgEl("text", { x: n.x, y: n.y, class: "egg-mark" }, type.mark));
      g.appendChild(svgEl("text", {
        x: n.x,
        y: n.side === "above" ? n.y - r - 8 : n.y + r + 17,
        class: "egg-label"
      }, n.label));
      wrap.appendChild(g);
      svg.appendChild(wrap);
    });

    return svg;
  }

  function neighbours(id) {
    const ids = [];
    EDGES.forEach((e) => {
      if (e.step > step) return;
      if (e.a === id) ids.push(e.b);
      if (e.b === id) ids.push(e.a);
    });
    return ids;
  }

  function describe(node) {
    const type = TYPES[node.type];
    const linked = neighbours(node.id).map((id) => byId[id].label);
    const kind = node.label === type.label ? "" : " (" + type.label + ")";
    let html = "<strong>" + node.label + "</strong>" + kind + ": " + type.about + ".";
    if (linked.length) html += " Linked to " + linked.join(", ") + ".";
    if (step === 3 && node.id !== "out") {
      html += " Illustrative attention: " + node.w.toFixed(2) + ".";
    }
    return html;
  }

  function setActive(overlay, id) {
    const svg = overlay.querySelector("svg");
    const info = overlay.querySelector(".egg-info");
    svg.querySelectorAll(".on").forEach((el) => el.classList.remove("on"));

    if (!id) {
      svg.classList.remove("has-active");
      info.textContent = "Hover or tap a node to see what it is and what it connects to.";
      return;
    }

    const near = neighbours(id);
    svg.classList.add("has-active");
    svg.querySelectorAll(".egg-node").forEach((el) => {
      const nid = el.getAttribute("data-id");
      if (nid === id || near.indexOf(nid) !== -1) el.classList.add("on");
    });
    svg.querySelectorAll(".egg-edge, .egg-att").forEach((el) => {
      if (el.getAttribute("data-a") === id || el.getAttribute("data-b") === id) el.classList.add("on");
    });
    if (id === "out") {
      svg.querySelectorAll(".egg-node").forEach((el) => el.classList.add("on"));
    }
    info.innerHTML = describe(byId[id]);
  }

  function setStep(overlay, next) {
    step = Math.max(1, Math.min(STEPS.length, next));
    const content = STEPS[step - 1];

    overlay.querySelector(".egg-panel").setAttribute("data-step", String(step));
    overlay.querySelector(".egg-text").textContent = content.text;

    overlay.querySelectorAll(".egg-tab").forEach((tab, i) => {
      if (i === step - 1) tab.setAttribute("aria-current", "step");
      else tab.removeAttribute("aria-current");
    });

    /* Hidden nodes must not be reachable with Tab */
    overlay.querySelectorAll(".egg-node").forEach((el) => {
      const node = byId[el.getAttribute("data-id")];
      el.setAttribute("tabindex", node.step <= step ? "0" : "-1");
    });

    const back = overlay.querySelector(".egg-back");
    const forward = overlay.querySelector(".egg-next");
    back.disabled = step === 1;
    forward.textContent = step === STEPS.length ? "Done" : "Next";

    setActive(overlay, null);
  }

  function ensureOverlay() {
    let overlay = document.getElementById(OVERLAY_ID);
    if (overlay) return overlay;

    overlay = document.createElement("div");
    overlay.id = OVERLAY_ID;

    const tabs = STEPS.map((s, i) =>
      `<button class="egg-tab" type="button" data-go="${i + 1}">${s.tab}</button>`
    ).join("");

    overlay.innerHTML = `
      <div class="egg-panel" role="dialog" aria-modal="true" aria-labelledby="ih-egg-title" data-step="1">
        <div class="egg-head">
          <h2 class="egg-title" id="ih-egg-title">GTNmed in one picture</h2>
          <button class="egg-close" type="button" aria-label="Close">✕</button>
        </div>
        <p class="egg-text" aria-live="polite"></p>
        <div class="egg-stage"></div>
        <p class="egg-info"></p>
        <div class="egg-foot">
          <div class="egg-tabs">${tabs}</div>
          <div class="egg-nav">
            <button class="egg-btn egg-back" type="button">Back</button>
            <button class="egg-btn egg-btn--primary egg-next" type="button">Next</button>
          </div>
        </div>
      </div>
    `;

    overlay.querySelector(".egg-stage").appendChild(buildDiagram());
    document.body.appendChild(overlay);

    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) closeOverlay();
    });
    overlay.querySelector(".egg-close").addEventListener("click", closeOverlay);
    overlay.querySelector(".egg-back").addEventListener("click", () => setStep(overlay, step - 1));
    overlay.querySelector(".egg-next").addEventListener("click", () => {
      if (step === STEPS.length) closeOverlay();
      else setStep(overlay, step + 1);
    });
    overlay.querySelectorAll(".egg-tab").forEach((tab) => {
      tab.addEventListener("click", () => setStep(overlay, Number(tab.getAttribute("data-go"))));
    });

    overlay.querySelectorAll(".egg-node").forEach((el) => {
      const id = el.getAttribute("data-id");
      el.addEventListener("mouseenter", () => setActive(overlay, id));
      el.addEventListener("mouseleave", () => setActive(overlay, null));
      el.addEventListener("focus", () => setActive(overlay, id));
      el.addEventListener("blur", () => setActive(overlay, null));
      el.addEventListener("click", () => setActive(overlay, id));
    });

    return overlay;
  }

  function isOpen() {
    const overlay = document.getElementById(OVERLAY_ID);
    return !!overlay && overlay.classList.contains("open");
  }

  function triggerEasterEgg(trigger) {
    ensureStyles();
    const overlay = ensureOverlay();
    opener = trigger && trigger.focus ? trigger : document.activeElement;
    setStep(overlay, 1);
    overlay.classList.add("open");
    overlay.querySelector(".egg-next").focus();
  }

  function closeOverlay() {
    const overlay = document.getElementById(OVERLAY_ID);
    if (!overlay) return;
    overlay.classList.remove("open");
    if (opener && opener.focus) opener.focus();
    opener = null;
  }

  window.addEventListener("keydown", (e) => {
    if (!isOpen()) return;
    const overlay = document.getElementById(OVERLAY_ID);
    if (e.key === "Escape") closeOverlay();
    else if (e.key === "ArrowRight") setStep(overlay, step + 1);
    else if (e.key === "ArrowLeft") setStep(overlay, step - 1);
  });

  /* Exposed for the footer mark */
  window.triggerEasterEgg = triggerEasterEgg;
})();
