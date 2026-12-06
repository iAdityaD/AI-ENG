/* Minimal SVG charts with hover tooltips and a table view. Colors come from CSS series tokens, assigned in fixed order. */
(function () {
  const esc = (s) => ATLAS.esc(s);
  const C = (window.C = {});
  let seq = 0;
  const fmtNum = (v) => {
    const a = Math.abs(v);
    if (a >= 1e12) return (v / 1e12).toFixed(a >= 1e13 ? 0 : 1) + "T";
    if (a >= 1e9) return (v / 1e9).toFixed(a >= 1e10 ? 0 : 1) + "B";
    if (a >= 1e6) return (v / 1e6).toFixed(a >= 1e7 ? 0 : 1) + "M";
    if (a >= 1e3) return (v / 1e3).toFixed(a >= 1e4 ? 0 : 1) + "K";
    return String(+v.toPrecision(3));
  };
  const sci = (v) => { const e = Math.floor(Math.log10(v)); return "1e" + e; };
  C.fmtNum = fmtNum;

  function tableHtml(cols, rows) {
    return `<div class="table-wrap" hidden><table><thead><tr>${cols.map((c) => `<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  }

  /* Line / dot chart. series: [{name, points:[{x, y, label, note}]}]. x is a year (number). */
  C.line = function (o) {
    const id = "ch" + seq++;
    const W = 720, H = o.height || 320, m = { l: 62, r: 120, t: 14, b: 36 };
    const all = o.series.flatMap((s) => s.points);
    const xmin = o.xmin ?? Math.min(...all.map((p) => p.x)), xmax = o.xmax ?? Math.max(...all.map((p) => p.x));
    const ys = all.map((p) => p.y);
    let ymin = o.ymin ?? Math.min(...ys), ymax = o.ymax ?? Math.max(...ys);
    const log = !!o.logY;
    const fx = o.fmtX || ((x) => (Number.isInteger(x) ? String(x) : String(Math.floor(x))));
    if (log) { ymin = Math.pow(10, Math.floor(Math.log10(ymin))); ymax = Math.pow(10, Math.ceil(Math.log10(ymax))); }
    else { ymin = Math.min(0, ymin); ymax = ymax * 1.08; }
    const X = (x) => m.l + ((x - xmin) / (xmax - xmin || 1)) * (W - m.l - m.r);
    const Y = (y) => log ? H - m.b - ((Math.log10(y) - Math.log10(ymin)) / (Math.log10(ymax) - Math.log10(ymin))) * (H - m.t - m.b)
                         : H - m.b - ((y - ymin) / (ymax - ymin)) * (H - m.t - m.b);
    let g = `<g class="ax">`;
    // y grid
    const yt = [];
    if (log) { const step = Math.max(1, Math.round((Math.log10(ymax) - Math.log10(ymin)) / 6)); for (let e = Math.log10(ymin); e <= Math.log10(ymax) + 1e-9; e += step) yt.push(Math.pow(10, e)); }
    else for (let i = 0; i <= 5; i++) yt.push(ymin + ((ymax - ymin) * i) / 5);
    yt.forEach((v) => { g += `<line x1="${m.l}" x2="${W - m.r}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${m.l - 8}" y="${Y(v)}" text-anchor="end" dominant-baseline="middle">${esc(o.fmtY ? o.fmtY(v) : log ? sci(v) : fmtNum(v))}</text>`; });
    const xstep = o.xstep || Math.max(1, Math.round((xmax - xmin) / 8));
    for (let x = Math.ceil(xmin / xstep) * xstep; x <= xmax; x += xstep) g += `<text x="${X(x)}" y="${H - m.b + 18}" text-anchor="middle">${esc(fx(x))}</text>`;
    if (o.yLabel) g += `<text x="${14}" y="${(H - m.b + m.t) / 2}" transform="rotate(-90 14 ${(H - m.b + m.t) / 2})" text-anchor="middle">${esc(o.yLabel)}</text>`;
    g += `</g>`;
    let marks = "", hits = "";
    o.series.forEach((s, si) => {
      const col = `var(--series-${si + 1})`;
      const pts = [...s.points].sort((a, b) => a.x - b.x);
      if (o.connect !== false && pts.length > 1) marks += `<path d="${pts.map((p, i) => (i ? "L" : "M") + X(p.x).toFixed(1) + "," + Y(p.y).toFixed(1)).join(" ")}" fill="none" stroke="${col}" stroke-width="2" stroke-linejoin="round"/>`;
      pts.forEach((p) => {
        marks += `<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="4.5" fill="${col}" stroke="var(--surface-1)" stroke-width="2"/>`;
        const tt = `<b>${esc(p.label || s.name)}</b>${esc(fx(p.x))} · ${esc(o.fmtY ? o.fmtY(p.y) : fmtNum(p.y))}${p.note ? " · " + esc(p.note) : ""}`;
        hits += `<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="12" fill="transparent" data-tt="${esc(tt)}" style="cursor:pointer"/>`;
        if (p.tag) marks += `<text x="${X(p.x) + 8}" y="${Y(p.y) - 8}" class="dg-sub" style="font-size:10.5px">${esc(p.tag)}</text>`;
      });
      if (o.series.length <= 4 && o.series.length > 1) { const lp = pts[pts.length - 1]; marks += `<text x="${X(lp.x) + 10}" y="${Y(lp.y)}" dominant-baseline="middle" class="dg-sub">${esc(s.name)}</text>`; }
    });
    const legend = o.series.length > 1 ? `<div class="legend">${o.series.map((s, i) => `<span><i style="background:var(--series-${i + 1})"></i>${esc(s.name)}</span>`).join("")}</div>` : "";
    const rows = o.series.flatMap((s) => s.points.map((p) => [s.name, p.label || "", fx(p.x), o.fmtY ? o.fmtY(p.y) : fmtNum(p.y), p.note || ""]));
    return `<div class="chart-card" id="${id}"><button class="tbl-toggle">Table</button><h4>${esc(o.title)}</h4>${o.sub ? `<div class="sub">${o.sub}</div>` : ""}${legend}<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.title)}">${g}${marks}${hits}</svg>${tableHtml(["Series", "Point", "Year", "Value", "Note"], rows)}</div>`;
  };

  /* Horizontal bar chart. items: [{label, value, note}] */
  C.bar = function (o) {
    const id = "ch" + seq++;
    const W = 720, rowH = 30, m = { l: o.labelW || 190, r: 70, t: 6, b: 10 };
    const H = m.t + m.b + o.items.length * rowH;
    const max = o.max || Math.max(...o.items.map((i) => i.value));
    const X = (v) => ((W - m.l - m.r) * v) / max;
    let s = "";
    o.items.forEach((it, i) => {
      const y = m.t + i * rowH;
      const col = it.color || `var(--series-${o.colorBy ? (o.colorBy(it) || 1) : 1})`;
      const w = Math.max(2, X(it.value));
      const val = o.fmt ? o.fmt(it.value) : fmtNum(it.value);
      s += `<text x="${m.l - 8}" y="${y + rowH / 2}" text-anchor="end" dominant-baseline="middle" class="dg-sub" style="font-size:12px;fill:var(--text-primary)">${esc(it.label)}</text>`;
      s += `<path d="M${m.l},${y + 6} h${w - 4} a4,4 0 0 1 4,4 v${rowH - 20} a4,4 0 0 1 -4,4 h${-(w - 4)} z" fill="${col}"/>`;
      s += `<text x="${m.l + w + 6}" y="${y + rowH / 2}" dominant-baseline="middle" class="dg-sub">${esc(val)}</text>`;
      s += `<rect x="0" y="${y}" width="${W}" height="${rowH}" fill="transparent" data-tt="${esc(`<b>${esc(it.label)}</b>${esc(val)}${it.note ? " · " + esc(it.note) : ""}`)}"/>`;
    });
    const legend = o.legend ? `<div class="legend">${o.legend.map(([n, i]) => `<span><i style="background:var(--series-${i})"></i>${esc(n)}</span>`).join("")}</div>` : "";
    return `<div class="chart-card" id="${id}"><button class="tbl-toggle">Table</button><h4>${esc(o.title)}</h4>${o.sub ? `<div class="sub">${o.sub}</div>` : ""}${legend}<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.title)}">${s}</svg>${tableHtml(["Item", "Value", "Note"], o.items.map((i) => [i.label, o.fmt ? o.fmt(i.value) : fmtNum(i.value), i.note || ""]))}</div>`;
  };

  /* Global hover + table toggle wiring (delegated, works for charts injected at any time). */
  document.addEventListener("mouseover", (e) => {
    const t = e.target.closest && e.target.closest("[data-tt]");
    const card = e.target.closest && e.target.closest(".chart-card");
    if (!card) return;
    let tt = card.querySelector(".tt");
    if (!t) { if (tt) tt.remove(); return; }
    if (!tt) { tt = document.createElement("div"); tt.className = "tt"; card.appendChild(tt); }
    tt.innerHTML = t.getAttribute("data-tt");
    const r = card.getBoundingClientRect(), tr = t.getBoundingClientRect();
    let left = tr.left - r.left + tr.width / 2 + 12, top = tr.top - r.top - 10;
    if (left > r.width - 240) left = tr.left - r.left - 230;
    tt.style.left = left + "px"; tt.style.top = Math.max(0, top) + "px";
  });
  document.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest(".tbl-toggle");
    if (!b) return;
    const w = b.parentElement.querySelector(".table-wrap");
    w.hidden = !w.hidden; b.textContent = w.hidden ? "Table" : "Chart only";
  });
})();
