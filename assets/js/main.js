/* Swift Sampling project page: interactions and charts (no external libraries).
   All numbers come from the paper's tables. */
(function () {
  "use strict";
  const C = { uni: "#f16033", cos: "#febf06", ours: "#03a99a", oursBox: "#039a55", gray: "#a6a6a6", grid: "#e6eaec", axis: "#8a959c", ink: "#1d2327", muted: "#5f6b73" };
  const NS = "http://www.w3.org/2000/svg";
  const $ = (id) => document.getElementById(id);
  function el(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs || {}) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function txt(parent, x, y, s, a) {
    const t = el("text", Object.assign({ x, y, "font-size": 12, fill: C.muted }, a || {}), parent);
    t.textContent = s; return t;
  }
  // charts are drawn at the card's real width (capped at the design width), so text keeps its size on phones
  const cw = (box, design, min) => Math.round(Math.max(min, Math.min(design, box.clientWidth || design)));
  const narrow = (W) => W < 420;
  const tip = $("tip");
  function showTip(evt, html) { tip.innerHTML = html; tip.classList.add("on"); moveTip(evt); }
  function moveTip(evt) { tip.style.left = evt.clientX + 14 + "px"; tip.style.top = evt.clientY + 14 + "px"; }
  function hideTip() { tip.classList.remove("on"); }
  function hover(node, html) {
    node.addEventListener("mouseenter", (e) => showTip(e, html));
    node.addEventListener("mousemove", moveTip);
    node.addEventListener("mouseleave", hideTip);
    node.style.cursor = "default";
  }

  /* ---------- 1. what comes next ---------- */
  const guess = $("guess"), revealBtn = $("revealBtn");
  if (revealBtn) revealBtn.addEventListener("click", () => {
    const on = guess.classList.toggle("revealed");
    revealBtn.textContent = on ? "Hide it again" : "Show the next frame";
  });

  /* ---------- 2. selection demo (paper Figure 1 example, frames 0-19) ---------- */
  const DY = [212.9, 238.6, 238.4, 236.9, 235.7, 231.5, 235.5, 166.5, 115.6, 176.7, 215.0, 237.7, 237.1, 237.1, 237.3, 237.0, 236.8, 214.0, 196.4, 214.9];
  const RV = DY.map((d) => 240 - d), RMAX = Math.max(...RV);
  const fx = (i) => ((((177 + 67.35 * i) / 1600 - 0.1062) / 0.8938) * 3996 + 94.1) / 3996; // frame centre as a fraction of the strip width
  const CELL = 188.2 / 3996;
  const TOPK = [7, 8], PEAKS = [8, 18];
  function drawSelector(rule) {
    const box = $("selector"); if (!box) return; box.innerHTML = "";
    const W = 1000, plotTop = 34, plotBot = 168, stripY = 182, stripH = 72;
    const svg = el("svg", { viewBox: `0 0 ${W} ${stripY + stripH + 4}`, role: "img", "aria-label": "Taylor residual over time with the selected frames highlighted" }, box);
    const Y = (v) => plotBot - (plotBot - plotTop) * v / RMAX;
    txt(svg, 0, 14, "Taylor residual", { "font-size": 13, "font-weight": 600, fill: C.ink });
    el("line", { x1: 0, y1: plotBot, x2: W, y2: plotBot, stroke: C.grid, "stroke-width": 1.5 }, svg);
    const chosen = rule === "top" ? TOPK : PEAKS;
    const pts = RV.map((v, i) => `${fx(i) * W},${Y(v)}`).join(" ");
    el("polyline", { points: pts, fill: "none", stroke: C.ours, "stroke-width": 2.5 }, svg);
    RV.forEach((v, i) => {
      const isC = chosen.includes(i);
      const c = el("circle", { cx: fx(i) * W, cy: Y(v), r: isC ? 7 : 5, fill: C.ours, stroke: "#fff", "stroke-width": 1.5 }, svg);
      hover(c, `Frame ${i}<br>residual ${(v / RMAX).toFixed(2)} (normalized)`);
      if (isC) {
        if (rule === "top") el("circle", { cx: fx(i) * W, cy: Y(v), r: 12, fill: "none", stroke: "#6b6b6b", "stroke-width": 2 }, svg);
        else { el("image", { href: "assets/figures/logo.png", x: fx(i) * W - 13, y: Y(v) - 36, width: 26, height: 26 }, svg); }
      }
    });
    el("image", { href: "assets/web/input_strip.png", x: 0, y: stripY, width: W, height: stripH, preserveAspectRatio: "none" }, svg);
    chosen.forEach((i) => {
      el("rect", { x: fx(i) * W - CELL * W / 2, y: stripY + 1, width: CELL * W, height: stripH - 2, fill: "none", stroke: rule === "top" ? "#6b6b6b" : C.oursBox, "stroke-width": 4, rx: 2 }, svg);
      el("line", { x1: fx(i) * W, y1: Y(RV[i]) + 8, x2: fx(i) * W, y2: stripY, stroke: rule === "top" ? "#6b6b6b" : C.oursBox, "stroke-width": 1.5, "stroke-dasharray": "4 4" }, svg);
    });
    const picked = $("picked");
    picked.className = "picked" + (rule === "top" ? "" : " ours");
    picked.innerHTML = chosen.map((i) => `<figure><img src="assets/web/frame${i}.png" alt="Frame ${i}"><figcaption>Frame ${i}</figcaption></figure>`).join("");
    $("verdict").innerHTML = rule === "top"
      ? '<span class="bad">Two frames from the same moment</span>, right when the bear appears.'
      : '<span class="good">Two different moments</span>, including the seal close-up.';
  }
  const rTop = $("ruleTop"), rPeak = $("rulePeak");
  if (rTop) {
    rTop.addEventListener("click", () => { rTop.classList.add("on"); rPeak.classList.remove("on"); drawSelector("top"); });
    rPeak.addEventListener("click", () => { rPeak.classList.add("on"); rTop.classList.remove("on"); drawSelector("peak"); });
    drawSelector("peak");
  }

  /* ---------- 3. accuracy chart ---------- */
  const ACC = {
    ov: { "Video-MME": [58.3, 55.7, 59.0], "LongVideoBench": [55.3, 52.5, 57.9] },
    lv: { "Video-MME": [61.4, 57.9, 61.9], "LongVideoBench": [56.8, 56.5, 58.6] },
  };
  const MNAMES = ["Uniform", "Cosine Uniqueness", "Swift Sampling (Ours)"], MCOL = [C.uni, C.cos, C.ours];
  function yAxis(svg, L, R, top, bot, lo, hi, ticks, fmt) {
    const Y = (v) => bot - (bot - top) * (v - lo) / (hi - lo);
    ticks.forEach((t) => {
      el("line", { x1: L, y1: Y(t), x2: R, y2: Y(t), stroke: t === lo ? C.axis : C.grid, "stroke-width": t === lo ? 1.5 : 1 }, svg);
      txt(svg, L - 8, Y(t) + 4, fmt ? fmt(t) : String(t), { "text-anchor": "end" });
    });
    return Y;
  }
  function drawAcc(bb) {
    const box = $("accChart"); if (!box) return; box.innerHTML = "";
    const W = cw(box, 1000, 300), H = 300, L = 40, R = W - 10, top = 24, bot = 250;
    const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": "Video QA accuracy by benchmark" }, box);
    const Y = yAxis(svg, L, R, top, bot, 50, 63, [50, 55, 60]);
    const groups = Object.keys(ACC[bb]), gw = (R - L) / groups.length, gp = narrow(W) ? 5 : 12, bw = Math.min(84, (gw - 24 - 2 * gp) / 3);
    groups.forEach((g, k) => {
      const x0 = L + gw * (k + 0.5) - (3 * bw + 2 * gp) / 2;
      ACC[bb][g].forEach((v, q) => {
        const x = x0 + q * (bw + gp);
        const r = el("rect", { x, y: Y(v), width: bw, height: bot - Y(v), fill: MCOL[q], rx: 4 }, svg);
        hover(r, `${g} · ${MNAMES[q]}<br><b>${v.toFixed(1)}%</b>`);
        txt(svg, x + bw / 2, Y(v) - 7, v.toFixed(1), { "text-anchor": "middle", fill: C.ink, "font-weight": q === 2 ? 700 : 400, "font-size": narrow(W) ? 11.5 : 13 });
      });
      txt(svg, L + gw * (k + 0.5), bot + 24, g, { "text-anchor": "middle", fill: C.ink, "font-size": 14 });
    });
  }
  const bbT = $("bbToggle");
  if (bbT) {
    bbT.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => {
      bbT.querySelectorAll("button").forEach((x) => x.classList.remove("on")); b.classList.add("on"); drawAcc(b.dataset.bb);
    }));
    drawAcc("ov");
  }

  /* ---------- 4. accuracy vs FLOPs (query-agnostic methods, LLaVA-OneVision, 128 -> 32) ---------- */
  const BASE = [
    ["Uniform", 1.00, 58.3, 55.3, 64.7],
    ["Cosine Uniqueness", 1.60, 55.7, 52.5, 65.4],
    ["Frame difference", 1.00, 56.4, 53.5, 64.6],
    ["I-frame", 1.00, 57.0, 57.1, 63.8],
    ["P-frame", 1.00, 56.7, 56.5, 64.1],
    ["Optical flow", 1.07, 56.5, 56.9, 62.9],
    ["DySeg (adapted)", 1.79, 57.2, 52.9, 63.1],
    ["MaxInfo", 1.79, 58.9, 57.8, 66.5],
    ["Swift Sampling (Ours)", 1.02, 59.0, 57.9, 65.6],
  ];
  function drawFlop() {
    const box = $("flopChart"); if (!box) return; box.innerHTML = "";
    const W = cw(box, 500, 290), H = 340, L = 40, R = W - 10, top = 34, bot = 296;
    const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": "Average accuracy versus FLOPs" }, box);
    const Y = yAxis(svg, L, R, top, bot, 53, 59, [53, 54, 55, 56, 57, 58, 59]);
    // extra room left of 1.0x so the four points packed there can be labeled on different sides, without leader lines
    const lo = narrow(W) ? 0.76 : 0.85, hi = 1.85;
    const X = (f) => L + (R - L) * (f - lo) / (hi - lo);
    [1.0, 1.2, 1.4, 1.6, 1.8].forEach((f) => txt(svg, X(f), bot + 18, f.toFixed(1) + "×", { "text-anchor": "middle" }));
    txt(svg, (L + R) / 2, bot + 38, "FLOPs relative to uniform sampling ↓", { "text-anchor": "middle", fill: C.ink, "font-size": 12.5 });
    txt(svg, L - 36, top - 20, "Avg. accuracy (%) ↑", { fill: C.ink, "font-size": 12.5 });
    // label offset from the point: [dx, dy (baseline), anchor]
    const pos = {
      "Swift Sampling (Ours)": [0, -16, "start"],
      "I-frame": [8, -7, "start"],
      "Uniform": [-10, 8, "end"],
      "P-frame": [8, 15, "start"],
      "Optical flow": [9, 5, "start"],
      "Frame difference": [10, 4, "start"],
      "MaxInfo": [-12, 4, "end"],
      "Cosine Uniqueness": [-12, 4, "end"],
      "DySeg (adapted)": [-12, -10, "end"],
    };
    const rank = (n) => (n.startsWith("Swift") ? 3 : n === "Uniform" || n === "Cosine Uniqueness" ? 2 : 1);
    const rows = BASE.slice().sort((p, q) => rank(p[0]) - rank(q[0]));   // gray first, then Uniform/Cosine, then Ours on top
    rows.forEach(([n, f, a, b, c]) => {
      const avg = (a + b) / 2, ours = n.startsWith("Swift");
      const col = ours ? C.ours : n === "Uniform" ? C.uni : n === "Cosine Uniqueness" ? C.cos : C.gray;
      const p = el("circle", { cx: X(f), cy: Y(avg), r: ours ? 9 : rank(n) === 2 ? 6.5 : 5.5, fill: col, stroke: "#fff", "stroke-width": 2 }, svg);
      hover(p, `<b>${n}</b><br>${f.toFixed(2)}× FLOPs<br>Video-MME ${a} · LongVideoBench ${b}<br>Average ${avg.toFixed(2)}%`);
      const [dx, dy, anchor] = pos[n];
      txt(svg, X(f) + dx, Y(avg) + dy, n, { "text-anchor": anchor, fill: ours ? "#027d72" : rank(n) === 2 ? C.ink : C.muted, "font-weight": ours ? 700 : 400, "font-size": ours ? 13.5 : narrow(W) ? 11 : 12 });
    });
  }
  drawFlop();

  /* ---------- 5. frame budget (MLVU videos >= 30 min, LLaVA-OneVision), same view as the poster and the talk ---------- */
  const BUD = [[4, 45.8, 54.2, 58.3], [16, 47.9, 47.9, 50.0], [32, 50.0, 47.9, 54.2]];
  function drawBud() {
    const box = $("budChart"); if (!box) return; box.innerHTML = "";
    const W = cw(box, 500, 290), H = 330, L = 34, R = W - 6, top = 34, bot = 286;
    const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": "MLVU accuracy on videos of at least 30 minutes by frame budget" }, box);
    const Y = yAxis(svg, L, R, top, bot, 40, 60, [40, 45, 50, 55, 60]);
    const gw = (R - L) / BUD.length, gp = narrow(W) ? 3 : 5, bw = Math.min(36, (gw - 12 - 2 * gp) / 3);
    el("rect", { x: L + 2, y: top - 26, width: gw - 4, height: bot - top + 26, fill: "#eaf6f3", rx: 8 }, svg);
    BUD.forEach(([K, u, c, o], k) => {
      const x0 = L + gw * (k + 0.5) - (3 * bw + 2 * gp) / 2;
      [u, c, o].forEach((v, q) => {
        const x = x0 + q * (bw + gp);
        const r = el("rect", { x, y: Y(v), width: bw, height: bot - Y(v), fill: MCOL[q], rx: 3 }, svg);
        hover(r, `${K} frames · ${MNAMES[q]}<br><b>${v.toFixed(1)}%</b>`);
        txt(svg, x + bw / 2, Y(v) - 6, v.toFixed(1), { "text-anchor": "middle", fill: C.ink, "font-weight": q === 2 ? 700 : 400, "font-size": narrow(W) ? 10.5 : 12 });
      });
      txt(svg, L + gw * (k + 0.5), bot + 20, K + " frames", { "text-anchor": "middle", fill: C.ink, "font-weight": K === 4 ? 700 : 400, "font-size": 13 });
    });
    txt(svg, L + 10, top - 8, "+12.5 vs. Uniform", { fill: "#027d72", "font-weight": 700, "font-size": narrow(W) ? 12.5 : 14 });
  }
  drawBud();

  /* ---------- 6. token compression (UniComp, MLVU all videos) ---------- */
  function drawTok() {
    const box = $("tokChart"); if (!box) return; box.innerHTML = "";
    const R_ = ["25%", "20%", "15%", "10%"], U = [64.2, 64.5, 64.4, 62.1], O = [65.1, 65.3, 66.0, 64.5];
    const W = cw(box, 500, 290), H = 300, L = 34, R = W - 6, top = 30, bot = 250;
    const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": "Token compression accuracy" }, box);
    const Y = yAxis(svg, L, R, top, bot, 60, 67, [60, 62, 64, 66]);
    const gw = (R - L) / 4, gp = narrow(W) ? 4 : 6, bw = Math.min(38, (gw - 14 - gp) / 2);
    R_.forEach((r, k) => {
      const x0 = L + gw * (k + 0.5) - (2 * bw + gp) / 2;
      [[U[k], "#c9d1d5", "UniComp"], [O[k], C.ours, "+ Swift Sampling"]].forEach(([v, col, n], q) => {
        const x = x0 + q * (bw + gp);
        const b = el("rect", { x, y: Y(v), width: bw, height: bot - Y(v), fill: col, rx: 3 }, svg);
        hover(b, `${r} tokens kept · ${n}<br><b>${v.toFixed(1)}%</b>`);
      });
      txt(svg, L + gw * (k + 0.5), Y(O[k]) - 9, "+" + (O[k] - U[k]).toFixed(1), { "text-anchor": "middle", fill: "#027d72", "font-weight": 700, "font-size": 13 });
      txt(svg, L + gw * (k + 0.5), bot + 20, r, { "text-anchor": "middle", fill: C.ink });
    });
    txt(svg, (L + R) / 2, bot + 40, "Visual tokens kept", { "text-anchor": "middle", fill: C.ink, "font-size": 12.5 });
  }
  drawTok();

  /* ---------- 7. full tables ---------- */
  const MAIN = [
    ["LLaVA-OneVision"],
    ["+ Uniform", "1.00×", 69.9, 56.4, 48.8, 58.3, 45.2, 47.5, 48.1, 55.3, 61.4, 54.4, 50.0, 64.7],
    ["+ Cosine Uniqueness", "1.60×", 65.3, 54.7, 47.0, 55.7, 47.0, 47.1, 46.3, 52.5, 63.6, 61.1, 47.9, 65.4],
    ["+ Swift Sampling (Ours)", "1.02×", 71.0, 56.9, 49.2, 59.0, 51.6, 54.3, 50.9, 57.9, 62.2, 58.2, 54.2, 65.6],
    ["LLaVA-Video"],
    ["+ Uniform", "1.00×", 74.0, 59.0, 51.3, 61.4, 50.7, 53.3, 54.6, 56.8, 56.7, 54.4, 50.0, 64.2],
    ["+ Cosine Uniqueness", "1.60×", 69.2, 54.4, 50.1, 57.9, 50.7, 52.5, 54.6, 56.5, 61.2, 57.0, 50.0, 66.5],
    ["+ Swift Sampling (Ours)", "1.02×", 74.9, 59.1, 51.6, 61.9, 52.1, 56.2, 57.4, 58.6, 60.0, 55.0, 52.1, 67.2],
  ];
  function table(id, title, head1, head2, rows) {
    const box = $(id); if (!box) return;
    // best value per column within each group
    const groups = []; let cur = null;
    rows.forEach((r) => { if (r.length === 1) { cur = []; groups.push({ name: r[0], rows: cur }); } else cur.push(r); });
    let h = `<p class="sub" style="margin:14px 0 6px"><b>${title}</b></p><table class="res"><thead><tr>${head1}</tr><tr>${head2}</tr></thead><tbody>`;
    groups.forEach((g) => {
      if (g.name) h += `<tr class="group"><td colspan="20">${g.name}</td></tr>`;
      const nc = g.rows[0].length, best = [];
      for (let c = 2; c < nc; c++) best[c] = Math.max(...g.rows.map((r) => r[c]));
      g.rows.forEach((r) => {
        const ours = r[0].includes("Ours");
        h += `<tr class="${ours ? "ours" : ""}">` + r.map((v, c) => `<td class="${c >= 2 && v === best[c] ? "best" : ""}">${typeof v === "number" ? v.toFixed(1) : v}</td>`).join("") + "</tr>";
      });
    });
    box.innerHTML = h + "</tbody></table>";
  }
  table("mainTable", "Accuracy (%) by video length, 128 → 32 frames",
    '<th></th><th></th><th colspan="4" style="text-align:center">Video-MME</th><th colspan="4" style="text-align:center">LongVideoBench</th><th colspan="4" style="text-align:center">MLVU</th>',
    "<th>Method</th><th>FLOPs</th><th>Short</th><th>Medium</th><th>Long</th><th>Overall</th><th>≥10m</th><th>≥20m</th><th>≥30m</th><th>Overall</th><th>≥10m</th><th>≥15m</th><th>≥30m</th><th>Overall</th>",
    MAIN);
  table("baseTable", "More query-agnostic methods, LLaVA-OneVision, 128 → 32 frames",
    "<th></th><th></th><th colspan=\"3\" style=\"text-align:center\">Overall accuracy (%)</th>",
    "<th>Method</th><th>FLOPs</th><th>Video-MME</th><th>LongVideoBench</th><th>MLVU</th>",
    [[""]].concat(BASE.map(([n, f, a, b, c]) => [n, f.toFixed(2) + "×", a, b, c])));

  /* ---------- 8. qualitative gallery, grouped by frame budget ---------- */
  // the question and each method's answer are printed inside every figure, so the page only adds the setting
  const EX = [
    [8, "Polar bear", "fig3_polarbear.png", "Video-MME"],
    [8, "Painting", "fig4_painting.png", "Video-MME"],
    [8, "Cruise", "fig8_cruise.png", "MLVU"],
    [8, "Trolley", "fig9_trolley.png", "MLVU"],
    [8, "Advertisement", "fig_ads.png", "Video-MME"],
    [8, "Magic trick", "fig_magician.png", "Video-MME · Uniform vs. Swift Sampling"],
    [8, "Surveillance", "fig6_arson.png", "MLVU"],
    [16, "Street", "fig7_street.png", "LongVideoBench"],
    [32, "Goals", "fig_soccer.png", "Video-MME"],
    [32, "Top list", "fig_art.png", "Video-MME"],
  ];
  const tabs = $("exTabs");
  function showEx(k) {
    const [K, name, img, meta] = EX[k];
    $("exImg").src = "assets/figures/" + img; $("exImg").alt = name + " example: frames selected by each method, with the question and answers";
    $("exLink").href = "assets/figures/" + img;
    $("exMeta").textContent = `${K} of 128 frames · ${meta} · click the figure to enlarge`;
    tabs.querySelectorAll("button").forEach((b) => b.classList.toggle("on", +b.dataset.k === k));
  }
  if (tabs) {
    [8, 16, 32].forEach((K) => {
      const row = document.createElement("div"); row.className = "tabgroup";
      const lab = document.createElement("span"); lab.className = "tablabel"; lab.textContent = `${K} of 128 frames`; row.appendChild(lab);
      EX.forEach((e, k) => { if (e[0] !== K) return; const b = document.createElement("button"); b.textContent = e[1]; b.dataset.k = k; b.addEventListener("click", () => showEx(k)); row.appendChild(b); });
      tabs.appendChild(row);
    });
    showEx(0);
  }

  /* ---------- 8b. controlled test (synthetic video pairs) ---------- */
  const CTRL = {
    // arrows: direction the triangle moved since the previous tile (measured from the figure; 45 = down-right, 225 = up-left)
    dir: { offs: [-32, -16, 0, 16, 32], moves: { ev: [null, 45, 45, 225, 225], co: [null, 45, 45, 45, 45] },
      text: "At frame 0, the top triangle reverses and retraces its path. The bottom triangle keeps going. Optical flow and pixel difference scores are nearly identical, but prediction error jumps only in the event video." },
    cut: { offs: [-16, -8, 0, 8, 16],
      text: "At frame 0, the background and triangle change in the top video. Prediction error jumps at the cut; it stays flat in the video without an event." },
  };
  const ctg = $("ctrlToggle");
  function showCtrl(c) {
    const d = CTRL[c], sgn = (o) => (o > 0 ? "+" + o : o < 0 ? "\u2212" + -o : "0");
    let h = '<span></span>' + d.offs.map((o) => `<span class="hd${o === 0 ? " zero" : ""}">${sgn(o)}</span>`).join("");
    [["ev", "With an event"], ["co", "No event"]].forEach(([r, lab]) => {
      h += `<span class="rl ${r}"><i></i>${lab}</span>`;
      h += d.offs.map((o, k) => {
        const m = d.moves && d.moves[r][k];
        const arrow = m == null ? "" : `<svg class="mv${m === 225 ? " back" : ""}" viewBox="-12 -12 24 24" aria-hidden="true"><circle r="11"/><g transform="rotate(${m})"><path d="M-6 0H5M1-4L5 0L1 4"/></g></svg>`;
        return `<span class="tile${o === 0 ? " zero" : ""}"><img src="assets/figures/ctrl_${c}_${r}${k}.jpg" alt="${lab}, frame ${sgn(o)}">${arrow}</span>`;
      }).join("");
    });
    $("ctrlTiles").innerHTML = h;
    $("ctrlPlot").src = `assets/figures/ctrl_${c}_plot.png`;
    $("ctrlVerdict").innerHTML = d.text;
    $("ctrlArrowNote").hidden = !d.moves;
    ctg.querySelectorAll("button").forEach((b) => b.classList.toggle("on", b.dataset.c === c));
  }
  if (ctg) {
    ctg.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => showCtrl(b.dataset.c)));
    showCtrl("dir");
  }

  /* ---------- 8d. Taylor residual by encoder layer (values read from the paper's vector figure; mean over 100 videos) ---------- */
  const LAYER = [
    ["Attention keys · averaged (used)", C.ours, "", 2.6, [0.343, 0.414, 0.296, 0.316, 0.372, 0.35, 0.387, 0.354, 0.392, 0.397, 0.383, 0.422, 0.429, 0.405, 0.43, 0.434, 0.434, 0.479, 0.508, 0.547, 0.566, 0.553, 0.544, 0.548, 0.538, 0.485]],
    ["Attention keys · all regions", C.ours, "6 4", 1.8, [1.005, 1.175, 0.958, 0.94, 1.402, 1.125, 1.368, 1.309, 1.427, 1.526, 1.567, 1.65, 1.693, 1.773, 1.813, 1.84, 1.825, 1.878, 1.901, 1.98, 1.987, 1.973, 1.961, 1.991, 1.996, 1.944]],
    ["Layer output · averaged", "#8a959c", "", 1.8, [1.058, 1.175, 1.485, 1.575, 1.549, 1.577, 1.564, 1.591, 1.579, 1.567, 1.559, 1.559, 1.418, 1.422, 1.353, 1.334, 1.296, 1.217, 1.125, 1.021, 0.976, 0.885, 0.822, 0.797, 0.786, 0.83]],
    ["Layer output · all regions", "#8a959c", "6 4", 1.8, [1.387, 1.473, 1.57, 1.615, 1.641, 1.667, 1.705, 1.723, 1.739, 1.75, 1.764, 1.782, 1.813, 1.835, 1.884, 1.918, 1.968, 2.006, 2.035, 2.044, 2.058, 2.037, 2.022, 2.026, 2.066, 2.164]],
  ];
  function drawLayer() {
    const box = $("layerChart"); if (!box) return; box.innerHTML = "";
    const W = cw(box, 500, 290), H = 300, L = 40, R = W - 12, top = 34, bot = 250;
    const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": "Prediction error by vision encoder layer for four feature types" }, box);
    const Y = yAxis(svg, L, R, top, bot, 0, 2.5, [0, 0.5, 1, 1.5, 2, 2.5], (t) => t.toFixed(1));
    const X = (l) => L + 6 + (R - L - 12) * l / 25;
    [0, 5, 10, 15, 20, 25].forEach((l) => txt(svg, X(l), bot + 18, String(l), { "text-anchor": "middle" }));
    txt(svg, (L + R) / 2, bot + 38, "Vision encoder layer", { "text-anchor": "middle", fill: C.ink, "font-size": 12.5 });
    txt(svg, L - 32, top - 20, "Prediction error ↓", { fill: C.ink, "font-size": 12.5 });
    LAYER.slice().reverse().forEach(([n, col, dash, w, v]) => {
      el("path", { d: v.map((y, l) => (l ? "L" : "M") + X(l).toFixed(1) + " " + Y(y).toFixed(1)).join(" "), fill: "none", stroke: col, "stroke-width": w, "stroke-dasharray": dash, "stroke-linejoin": "round" }, svg);
    });
    const k0 = LAYER[0][4][0];
    el("circle", { cx: X(0), cy: Y(k0), r: 5.5, fill: C.ours, stroke: "#fff", "stroke-width": 2 }, svg);
    txt(svg, X(0) + 10, Y(k0) + 20, "Layer 0", { fill: "#027d72", "font-weight": 700, "font-size": 12.5 });
    // hover: one column per layer
    const cwid = (R - L) / 26;
    for (let l = 0; l <= 25; l++) {
      const hit = el("rect", { x: X(l) - cwid / 2, y: top, width: cwid, height: bot - top, fill: "transparent" }, svg);
      hover(hit, `<b>Layer ${l}</b><br>` + LAYER.map(([n, , , , v]) => `${n}: ${v[l].toFixed(2)}`).join("<br>"));
    }
  }
  drawLayer();

  /* ---------- 8c. redraw charts when the width changes ---------- */
  let lastW = window.innerWidth, rt;
  window.addEventListener("resize", () => {
    clearTimeout(rt);
    rt = setTimeout(() => {
      if (window.innerWidth === lastW) return; lastW = window.innerWidth;
      const on = document.querySelector("#bbToggle button.on");
      drawAcc(on ? on.dataset.bb : "ov"); drawFlop(); drawBud(); drawTok(); drawLayer();
    }, 150);
  });

  /* ---------- 9. BibTeX ---------- */
  const cp = $("copyBib");
  if (cp) cp.addEventListener("click", () => {
    navigator.clipboard.writeText($("bibText").textContent).then(() => { cp.textContent = "Copied"; setTimeout(() => (cp.textContent = "Copy"), 1500); });
  });
})();
