/* SVG diagram builders. Every builder returns an SVG string themed through CSS classes. */
(function () {
  const esc = (s) => ATLAS.esc(s);
  let seq = 0;
  const defs = (id) => `<defs><marker id="ah${id}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="currentColor" style="fill:var(--text-muted)"/></marker></defs>`;
  const norm = (it) => (typeof it === "string" ? { t: it } : it);
  const text = (x, y, t, cls = "dg-text", anchor = "middle", maxW) => {
    let style = "";
    if (maxW) { const base = cls === "dg-sub" ? 11 : 13, est = String(t).length * base * 0.56; if (est > maxW) style = ` style="font-size:${Math.max(8, (base * maxW) / est).toFixed(1)}px"`; }
    return `<text x="${x}" y="${y}" class="${cls}" text-anchor="${anchor}" dominant-baseline="middle"${style}>${esc(t)}</text>`;
  };
  function box(x, y, w, h, it) {
    let s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" class="dg-box ${it.c || ""}"/>`;
    if (it.s) s += text(x + w / 2, y + h / 2 - 8, it.t, "dg-text", "middle", w - 14) + text(x + w / 2, y + h / 2 + 10, it.s, "dg-sub", "middle", w - 12);
    else s += text(x + w / 2, y + h / 2, it.t, "dg-text", "middle", w - 14);
    return s;
  }
  const arrow = (x1, y1, x2, y2, id, cls = "") => `<path d="M${x1},${y1} L${x2},${y2}" class="dg-arrow ${cls}" marker-end="url(#ah${id})"/>`;

  const D = (window.D = {});

  /* Vertical stack, bottom-to-top data flow (like model papers draw it). opts.repeat = [from,to,label] brackets layers. */
  D.stack = function (items, opts = {}) {
    const id = seq++; items = items.map(norm);
    const w = opts.w || 360, bh = 46, gap = 22, pad = 20, left = opts.repeat ? 70 : 20;
    const H = pad * 2 + items.length * bh + (items.length - 1) * gap;
    const W = left + w + 40;
    let s = `<svg viewBox="0 0 ${W} ${H}" style="max-width:${Math.round(W * 1.25)}px;margin:0 auto" role="img" aria-label="${esc(opts.label || "stack diagram")}">${defs(id)}`;
    items.forEach((it, i) => {
      const y = H - pad - (i + 1) * bh - i * gap;
      s += box(left, y, w, bh, it);
      if (i < items.length - 1) s += arrow(left + w / 2, y, left + w / 2, y - gap + 2, id);
    });
    if (opts.repeat) {
      const [a, b, lab] = opts.repeat;
      const yb = H - pad - a * (bh + gap) + 6, yt = H - pad - (b + 1) * bh - b * gap - 6;
      s += `<path d="M${left - 14},${yb} L${left - 22},${yb} L${left - 22},${yt} L${left - 14},${yt}" class="dg-arrow acc"/>` + text(left - 40, (yb + yt) / 2, lab, "dg-text");
    }
    if (opts.residual) opts.residual.forEach(([a, b]) => {
      const ya = H - pad - a * (bh + gap) - bh / 2, yb2 = H - pad - b * (bh + gap) - bh / 2;
      s += `<path d="M${left + w},${ya} C${left + w + 34},${ya} ${left + w + 34},${yb2} ${left + w},${yb2}" class="dg-arrow hi" marker-end="url(#ah${id})"/>`;
    });
    return s + "</svg>";
  };

  /* Horizontal flow, left to right; items may be arrays (parallel branch drawn as a column). */
  D.flow = function (items, opts = {}) {
    const id = seq++;
    const bw = opts.bw || 128, bh = opts.bh || 54, gap = opts.gap || 34, pad = 14;
    const cols = items.map((c) => (Array.isArray(c) ? c.map(norm) : [norm(c)]));
    const maxRows = Math.max(...cols.map((c) => c.length));
    const H = pad * 2 + maxRows * bh + (maxRows - 1) * 12;
    const W = pad * 2 + cols.length * bw + (cols.length - 1) * gap;
    let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(opts.label || "flow diagram")}">${defs(id)}`;
    const centers = [];
    cols.forEach((col, ci) => {
      const x = pad + ci * (bw + gap);
      const colH = col.length * bh + (col.length - 1) * 12;
      const y0 = (H - colH) / 2;
      centers.push(col.map((_, ri) => [x, y0 + ri * (bh + 12) + bh / 2]));
      col.forEach((it, ri) => (s += box(x, y0 + ri * (bh + 12), bw, bh, it)));
    });
    for (let ci = 0; ci < cols.length - 1; ci++) {
      centers[ci].forEach(([x1, y1]) => centers[ci + 1].forEach(([x2, y2]) => {
        if (centers[ci].length > 1 && centers[ci + 1].length > 1 && y1 !== y2) return;
        s += arrow(x1 + bw, y1, x2 - 3, y2, id);
      }));
    }
    if (opts.loop) { // feedback arrow from last back to first
      const yb = H - 4;
      const x1 = pad + (cols.length - 1) * (bw + gap) + bw / 2, x2 = pad + bw / 2;
      s = s.replace(`viewBox="0 0 ${W} ${H}"`, `viewBox="0 0 ${W} ${H + 30}"`);
      s += `<path d="M${x1},${H - pad} L${x1},${yb + 18} L${x2},${yb + 18} L${x2},${H - pad + 2}" class="dg-arrow hi" marker-end="url(#ah${id})"/>` + text((x1 + x2) / 2, yb + 10, opts.loop, "dg-sub");
    }
    return s + "</svg>";
  };

  /* Fully connected network drawing. layers = [3,4,4,2]; labels optional. */
  D.net = function (layers, opts = {}) {
    const W = 520, H = 260, padX = 60, padY = 30;
    const xs = layers.map((_, i) => padX + (i * (W - 2 * padX)) / (layers.length - 1));
    const pos = layers.map((n, i) => Array.from({ length: n }, (_, j) => [xs[i], padY + ((j + 0.5) * (H - 2 * padY)) / n]));
    let s = `<svg viewBox="0 0 ${W} ${H + (opts.labels ? 24 : 0)}" role="img" aria-label="neural network">`;
    for (let i = 0; i < pos.length - 1; i++) pos[i].forEach(([x1, y1]) => pos[i + 1].forEach(([x2, y2]) => (s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="dg-edge"/>`)));
    pos.forEach((col) => col.forEach(([x, y]) => (s += `<circle cx="${x}" cy="${y}" r="13" class="dg-node"/>`)));
    if (opts.labels) opts.labels.forEach((l, i) => (s += text(xs[i], H + 10, l, "dg-sub")));
    return s + "</svg>";
  };

  /* Cycle of nodes around a center label (agent loops, RL loops). */
  D.cycle = function (items, center, opts = {}) {
    const id = seq++; items = items.map(norm);
    const W = 560, H = 380, cx = W / 2, cy = H / 2, rx = 200, ry = 135, bw = 140, bh = 48;
    let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(opts.label || "cycle diagram")}">${defs(id)}`;
    const pts = items.map((_, i) => { const a = -Math.PI / 2 + (2 * Math.PI * i) / items.length; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; });
    pts.forEach(([x, y], i) => {
      const [x2, y2] = pts[(i + 1) % pts.length];
      const dx = x2 - x, dy = y2 - y, L = Math.hypot(dx, dy);
      const sx = x + (dx / L) * 62, sy = y + (dy / L) * 30, ex = x2 - (dx / L) * 66, ey = y2 - (dy / L) * 32;
      s += arrow(sx, sy, ex, ey, id, "acc");
    });
    items.forEach((it, i) => (s += box(pts[i][0] - bw / 2, pts[i][1] - bh / 2, bw, bh, it)));
    if (center) s += `<circle cx="${cx}" cy="${cy}" r="54" class="dg-box hi"/>` + text(cx, cy, center);
    return s + "</svg>";
  };

  /* Raw: lets content files hand-draw with helpers. */
  D.raw = (W, H, inner, label = "diagram") => { if (typeof W === "string") return W; const id = seq++; return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}">${defs(id)}${inner(id)}</svg>`; };

  /* Row of cells with indices above (0..n-1) and negative indices below; opts.hl = indices to highlight, opts.label = left label. */
  D.cells = function (vals, opts = {}) {
    const cw = opts.cw || 62, h = 42, lw = opts.label ? 96 : 0, pad = 16, W = lw + vals.length * cw + pad * 2, H = h + 64;
    const hl = new Set(opts.hl || []);
    return D.raw(W, H, () => {
      let o = opts.label ? text(pad + lw / 2 - 8, 32 + h / 2, opts.label, "dg-text", "middle", lw - 10) : "";
      vals.forEach((v, i) => {
        const x = pad + lw + i * cw;
        o += box(x, 32, cw - 6, h, { t: String(v), c: hl.has(i) ? "acc" : "" });
        o += text(x + (cw - 6) / 2, 18, String(i), "dg-sub");
        if (opts.neg !== false) o += text(x + (cw - 6) / 2, 32 + h + 16, String(i - vals.length), "dg-sub");
      });
      return o;
    }, opts.aria || "indexed cells");
  };
  D.box = box; D.text = text; D.arrow = arrow;
})();
