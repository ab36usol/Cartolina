// Kleine Helfer, die SVG-Pfad-Strings erzeugen (Koordinatensystem 0–100).

const n = (v: number) => (Math.round(v * 100) / 100).toString();
type P = [number, number];

export function circ(cx: number, cy: number, r: number): string {
  return `M${n(cx - r)},${n(cy)}a${n(r)},${n(r)} 0 1,0 ${n(2 * r)},0a${n(r)},${n(r)} 0 1,0 ${n(-2 * r)},0Z`;
}

export function ell(cx: number, cy: number, rx: number, ry: number): string {
  return `M${n(cx - rx)},${n(cy)}a${n(rx)},${n(ry)} 0 1,0 ${n(2 * rx)},0a${n(rx)},${n(ry)} 0 1,0 ${n(-2 * rx)},0Z`;
}

export function rect(x: number, y: number, w: number, h: number): string {
  return `M${n(x)},${n(y)}h${n(w)}v${n(h)}h${n(-w)}Z`;
}

export function rr(x: number, y: number, w: number, h: number, r: number): string {
  r = Math.min(r, w / 2, h / 2);
  return `M${n(x + r)},${n(y)}H${n(x + w - r)}Q${n(x + w)},${n(y)} ${n(x + w)},${n(y + r)}V${n(y + h - r)}Q${n(x + w)},${n(y + h)} ${n(x + w - r)},${n(y + h)}H${n(x + r)}Q${n(x)},${n(y + h)} ${n(x)},${n(y + h - r)}V${n(y + r)}Q${n(x)},${n(y)} ${n(x + r)},${n(y)}Z`;
}

export function poly(pts: P[], close = true): string {
  return pts.map((p, i) => `${i ? 'L' : 'M'}${n(p[0])},${n(p[1])}`).join('') + (close ? 'Z' : '');
}

export function line(x1: number, y1: number, x2: number, y2: number): string {
  return `M${n(x1)},${n(y1)}L${n(x2)},${n(y2)}`;
}

/** Glatte Kurve durch Punkte (Catmull-Rom → kubische Bézier). */
export function spline(pts: P[], closed = false, tension = 0.5): string {
  if (pts.length < 2) return '';
  const p = closed ? [pts[pts.length - 1], ...pts, pts[0], pts[1]] : [pts[0], ...pts, pts[pts.length - 1]];
  let d = `M${n(p[1][0])},${n(p[1][1])}`;
  const t = tension / 3 * 2;
  for (let i = 1; i < p.length - 2; i++) {
    const p0 = p[i - 1], p1 = p[i], p2 = p[i + 1], p3 = p[i + 2];
    const c1: P = [p1[0] + (p2[0] - p0[0]) * t / 2, p1[1] + (p2[1] - p0[1]) * t / 2];
    const c2: P = [p2[0] - (p3[0] - p1[0]) * t / 2, p2[1] - (p3[1] - p1[1]) * t / 2];
    d += `C${n(c1[0])},${n(c1[1])} ${n(c2[0])},${n(c2[1])} ${n(p2[0])},${n(p2[1])}`;
  }
  return d + (closed ? 'Z' : '');
}

/** Deterministischer Pseudozufall für leicht unregelmäßige Formen. */
export function prng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Unregelmäßiger, weicher Stein/Klecks. */
export function blob(cx: number, cy: number, rx: number, ry: number, seed = 1, amp = 0.12, pts = 9): string {
  const r = prng(seed);
  const arr: P[] = [];
  for (let i = 0; i < pts; i++) {
    const a = (i / pts) * Math.PI * 2;
    const k = 1 + (r() - 0.5) * 2 * amp;
    arr.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
  }
  return spline(arr, true);
}

/** Wellenlinie aus Halbbögen. */
export function wave(x0: number, y: number, seg: number, amp: number, count: number): string {
  let d = `M${n(x0)},${n(y)}q${n(seg / 2)},${n(-amp)} ${n(seg)},0`;
  for (let i = 1; i < count; i++) d += `t${n(seg)},0`;
  return d;
}

/** Punkt auf quadratischer Bézier-Kurve + Tangente */
export function quadAt(a: P, c: P, b: P, t: number): { p: P; ang: number } {
  const mt = 1 - t;
  const p: P = [mt * mt * a[0] + 2 * mt * t * c[0] + t * t * b[0], mt * mt * a[1] + 2 * mt * t * c[1] + t * t * b[1]];
  const dx = 2 * mt * (c[0] - a[0]) + 2 * t * (b[0] - c[0]);
  const dy = 2 * mt * (c[1] - a[1]) + 2 * t * (b[1] - c[1]);
  return { p, ang: Math.atan2(dy, dx) };
}

/** Blattform (Spitze in Richtung ang) ab Punkt p. */
export function leaf(p: P, ang: number, len: number, width: number): string {
  const ca = Math.cos(ang), sa = Math.sin(ang);
  const tx = (x: number, y: number): string => `${n(p[0] + x * ca - y * sa)},${n(p[1] + x * sa + y * ca)}`;
  return `M${tx(0, 0)}Q${tx(len * 0.45, -width)} ${tx(len, 0)}Q${tx(len * 0.45, width)} ${tx(0, 0)}Z`;
}

/** Linie (Blattrippe) in Richtung ang */
export function ray(p: P, ang: number, r0: number, r1: number): string {
  return line(p[0] + Math.cos(ang) * r0, p[1] + Math.sin(ang) * r0, p[0] + Math.cos(ang) * r1, p[1] + Math.sin(ang) * r1);
}
