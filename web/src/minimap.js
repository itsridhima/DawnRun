// Minimap and full map, drawn like a hospital floor plan: pale corridors, teal wards, red guide line.
// The plan is painted once from the level's walls; each frame only copies a window of it around the player.

const X0 = -122, X1 = 86, Y0 = -47, Y1 = 47;   // campus bounds in game metres
const PPM = 6;                                  // plan pixels per metre

// Rooms and grounds (game coords: x east, y north), painted under the walls.
const ZONES = [
  ['#18201d', X0, Y0, X1, Y1],                                  // grounds
  ['#262a2e', -94, -44.5, -82, 44.5], ['#262a2e', -40, 28, 40, 42], ['#262a2e', -40, -42, 40, -28], // roads
  ['#30363a', -76, -20, -40, 20], ['#30363a', 40, -25, 82, 25], // yard, east lot
  ['#7f8b8d', 57, -20, 80, 20],                                 // roof deck
  ['#b7c4c3', -40, -25, 40, 25],                                // hospital floor
  ['#d9e3e2', -40, -3, 40, 3],                                  // corridor
  ['#5a9d97', -40, 3, -20, 25], ['#5a9d97', -40, -25, -20, -3], // wards
  ['#c3cfce', -20, 3, 0, 25], ['#c3cfce', -20, -25, 0, -3],     // offices, pharmacy
  ['#8fbdb8', 0, 3, 20, 25], ['#8fbdb8', 0, -25, 20, -3],       // labs
  ['#a9b4b3', 20, 3, 40, 25], ['#a9b4b3', 20, -25, 40, -3],     // stores
];
const LABELS = [
  ['WARD A', -30, 19], ['WARD B', -30, -19], ['OFFICES', -10, 19], ['PHARMACY', -10, -19],
  ['LAB A', 10, 19], ['LAB B', 10, -19], ['STORES', 30, 19], ['STORES', 30, -19],
  ['CRASH SITE', -60, -17], ['ROOF', 68, -16], ['STREET', -88, 40], ['LIFT', 46, 20], ['STAIRS', 49, -20],
];

const px = (x) => (x - X0) * PPM;
const py = (y) => (Y1 - y) * PPM;

function paintPlan(level) {
  const c = document.createElement('canvas');
  c.width = Math.ceil((X1 - X0) * PPM); c.height = Math.ceil((Y1 - Y0) * PPM);
  const g = c.getContext('2d');
  for (const [col, x0, y0, x1, y1] of ZONES) { g.fillStyle = col; g.fillRect(px(x0), py(y1), (x1 - x0) * PPM, (y1 - y0) * PPM); }
  // Red guide line down the corridor and through the stores to the east exits.
  g.strokeStyle = '#d8402f'; g.lineWidth = 0.35 * PPM; g.setLineDash([1.4 * PPM, 0.8 * PPM]);
  g.beginPath(); g.moveTo(px(-38), py(0)); g.lineTo(px(30), py(0)); g.stroke();
  g.setLineDash([]);
  for (const s of [1, -1]) { g.beginPath(); g.moveTo(px(30), py(0)); g.lineTo(px(30), py(15 * s)); g.lineTo(px(40), py(15 * s)); g.stroke(); }
  // Red cross in the lobby, helipad H on the roof.
  g.fillStyle = '#c23a2e';
  g.fillRect(px(-38.1), py(0.45), 3.2 * PPM, 0.9 * PPM); g.fillRect(px(-36.95), py(1.6), 0.9 * PPM, 3.2 * PPM);
  g.strokeStyle = '#e9c24a'; g.lineWidth = 0.4 * PPM;
  g.beginPath(); g.arc(px(72), py(0), 4 * PPM, 0, Math.PI * 2); g.stroke();
  g.fillStyle = '#e9c24a'; g.font = `800 ${5 * PPM}px "Segoe UI", Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('H', px(72), py(0));
  // Walls (tall, thin solids) dark; furniture and cars faint.
  for (const s of level.solids) {
    const h = s.z1 - s.z0, w = s.x1 - s.x0, d = s.y1 - s.y0;
    if (s.z0 > 7 || h < 0.3) continue;
    const wall = h > 2.5 && Math.min(w, d) < 0.6;
    if (!wall && Math.max(w, d) > 30) continue;                 // floors and roofs
    g.fillStyle = wall ? '#1c2526' : s.shoot === false ? 'rgba(200,210,210,0.35)' : 'rgba(40,52,54,0.55)';
    const t = wall ? 0.35 : 0;
    g.fillRect(px(s.x0 - (w < 0.6 ? t : 0)), py(s.y1 + (d < 0.6 ? t : 0)), Math.max((w + (w < 0.6 ? 2 * t : 0)) * PPM, 1), Math.max((d + (d < 0.6 ? 2 * t : 0)) * PPM, 1));
  }
  return c;
}

export class Minimap {
  constructor(level, root) {
    this.plan = paintPlan(level);
    this.el = document.createElement('div');
    this.el.id = 'minimap';
    this.el.innerHTML = '<canvas></canvas><b class="n">N</b>';
    this.cv = this.el.querySelector('canvas');
    this.big = document.createElement('div');
    this.big.id = 'bigmap';
    this.big.innerHTML = '<canvas></canvas><div class="hint">TAP TO CLOSE</div>';
    this.bigCv = this.big.querySelector('canvas');
    root.appendChild(this.el);
    root.appendChild(this.big);
    this.open = false;
    const toggle = (e) => { e.preventDefault(); e.stopPropagation(); this.open = !this.open; this.big.classList.toggle('on', this.open); };
    this.el.addEventListener('pointerdown', toggle);
    this.big.addEventListener('pointerdown', toggle);
    this.t = 0;
  }

  dispose() { this.el.remove(); this.big.remove(); }

  target(game) {
    const o = game.objective;
    return o ? (o.track ? o.track() : o.pos) : null;
  }

  fit(cv) {
    const r = cv.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    return { w, h, dpr };
  }

  // The minimap redraws ~20 times a second: plenty for a map, and it keeps the cost off the frame.
  update(dt, game) {
    this.t -= dt;
    if (this.t > 0) return;
    this.t = 0.05;
    const P = game.player, T = this.target(game);
    if (this.open) this.drawBig(P, T);
    const { w, h, dpr } = this.fit(this.cv);
    if (!w) return;
    const g = this.cv.getContext('2d');
    const span = 64;                       // metres across the minimap
    const k = w / (span * PPM);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = '#101614'; g.fillRect(0, 0, w, h);
    g.save();
    g.translate(w / 2, h / 2); g.scale(k, k);
    g.drawImage(this.plan, -px(P.pos.x), -py(P.pos.y));
    g.restore();
    if (T) this.marker(g, w / 2 + (T[0] - P.pos.x) * PPM * k, h / 2 - (T[1] - P.pos.y) * PPM * k, w, h, 7 * dpr, true);
    this.arrow(g, w / 2, h / 2, P.yaw, 8 * dpr);
  }

  drawBig(P, T) {
    const { w, h, dpr } = this.fit(this.bigCv);
    if (!w) return;
    const g = this.bigCv.getContext('2d');
    const k = Math.min(w / this.plan.width, h / this.plan.height);
    const ox = (w - this.plan.width * k) / 2, oy = (h - this.plan.height * k) / 2;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, w, h);
    g.drawImage(this.plan, ox, oy, this.plan.width * k, this.plan.height * k);
    g.fillStyle = 'rgba(255,255,255,0.8)'; g.font = `700 ${Math.round(11 * dpr)}px "Segoe UI", Arial, sans-serif`; g.textAlign = 'center';
    for (const [t, x, y] of LABELS) g.fillText(t, ox + px(x) * k, oy + py(y) * k);
    if (T) this.marker(g, ox + px(T[0]) * k, oy + py(T[1]) * k, w, h, 9 * dpr, false);
    this.arrow(g, ox + px(P.pos.x) * k, oy + py(P.pos.y) * k, P.yaw, 11 * dpr);
  }

  arrow(g, x, y, yaw, s) {
    g.save();
    g.translate(x, y); g.rotate(-yaw);
    g.beginPath(); g.moveTo(s * 1.2, 0); g.lineTo(-s * 0.8, s * 0.75); g.lineTo(-s * 0.35, 0); g.lineTo(-s * 0.8, -s * 0.75); g.closePath();
    g.fillStyle = '#ffffff'; g.strokeStyle = '#0b0f0e'; g.lineWidth = s * 0.25;
    g.stroke(); g.fill();
    g.restore();
  }

  // Objective diamond; on the minimap it sticks to the edge when the objective is off the map.
  marker(g, x, y, w, h, s, clamp) {
    if (clamp) { const m = s * 1.4; x = Math.max(m, Math.min(w - m, x)); y = Math.max(m, Math.min(h - m, y)); }
    g.save();
    g.translate(x, y); g.rotate(Math.PI / 4);
    g.fillStyle = '#ffcf8a'; g.strokeStyle = '#2a1a06'; g.lineWidth = s * 0.3;
    g.strokeRect(-s / 2, -s / 2, s, s); g.fillRect(-s / 2, -s / 2, s, s);
    g.restore();
  }
}
