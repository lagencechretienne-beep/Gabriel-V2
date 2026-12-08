import { useEffect, useRef } from "react";

/**
 * Cerveau numérique de l'accueil mobile : nuage de points + fils entre voisins, encre sur blanc, à plat.
 * Dessiné seulement quand il est visible (téléphone, scène au repos) : aucune boucle sur ordinateur.
 */
type Pt = { x: number; y: number; z: number; g: number };

function buildBrain() {
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const P: Pt[] = [];
  const phi = Math.PI * (3 - Math.sqrt(5));
  const N1 = 560;
  for (let i = 0; i < N1; i++) {
    const dy = 1 - (i / (N1 - 1)) * 2, r = Math.sqrt(1 - dy * dy), t = phi * i;
    const dx = Math.cos(t) * r, dz = Math.sin(t) * r;
    let x = dx * 1.22, y = dy * 0.8, z = dz * 0.78;
    if (dy < 0) y *= 0.62;
    if (dy < -0.15 && dx > -0.2) { y -= 0.1 * Math.min(1, (-dy - 0.15) * 3) * (dx + 0.3); z *= 1.07; }
    const ridge = Math.abs(Math.sin(7 * x + 3 * y + 2 * Math.sin(5 * z))) * Math.abs(Math.sin(6 * z - 2 * y + 1.5 * x));
    const gain = 1 + 0.085 * ridge; x *= gain; y *= gain; z *= gain;
    if (y > 0) { const d = Math.abs(z); if (d < 0.2) y -= (0.2 - d) * 0.75; }
    P.push({ x, y, z, g: 0 });
  }
  for (let i = 0; i < 130; i++) {
    const dy = 1 - (i / 129) * 2, r = Math.sqrt(1 - dy * dy), t = phi * i;
    P.push({ x: -0.86 + Math.cos(t) * r * 0.36, y: -0.56 + Math.round(dy * 5) / 5 * 0.2, z: Math.sin(t) * r * 0.4, g: 1 });
  }
  for (let i = 0; i < 40; i++) {
    const a = i * 2.4, h = (i % 10) / 9;
    P.push({ x: -0.3 + Math.cos(a) * 0.1 - h * 0.12, y: -0.62 - h * 0.5, z: Math.sin(a) * 0.1, g: 2 });
  }
  const E: Array<[number, number, number]> = [];
  for (let i = 0; i < P.length; i++) {
    const d: Array<[number, number]> = [];
    for (let j = 0; j < P.length; j++) {
      if (j === i || P[j].g !== P[i].g) continue;
      const dx = P[i].x - P[j].x, dy = P[i].y - P[j].y, dz = P[i].z - P[j].z;
      d.push([dx * dx + dy * dy + dz * dz, j]);
    }
    d.sort((a, b) => a[0] - b[0]);
    for (let n = 0; n < 3 && n < d.length; n++) if (d[n][1] > i) E.push([i, d[n][1], rnd()]);
  }
  return { P, E };
}

let cache: ReturnType<typeof buildBrain> | null = null;

export default function BrainMark({ active = true }: { active?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = ref.current;
    if (!cv || !active) return undefined;
    const cx = cv.getContext("2d");
    if (!cx) return undefined;
    cache = cache || buildBrain();
    const { P, E } = cache;
    const reduce = typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let W = 0, H = 0, raf = 0, stopped = false;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const size = () => {
      const r = cv.getBoundingClientRect();
      W = r.width; H = r.height;
      cv.width = Math.max(1, W * dpr); cv.height = Math.max(1, H * dpr);
      cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(cv);
    const t0 = performance.now();
    const frame = (now: number) => {
      if (stopped) return;
      if (document.hidden || W < 10) { raf = requestAnimationFrame(frame); return; }
      const t = (now - t0) / 1000;
      const yaw = reduce ? 0.3 : Math.sin(t * 0.3) * 0.3, cyw = Math.cos(yaw), syw = Math.sin(yaw);
      const S = Math.min(W * 0.25, H * 0.3), cX = W / 2, cY = H * 0.5 + 0.02 * S;
      cx.clearRect(0, 0, W, H);
      const Q = P.map((p) => ({ x: cX + (p.x * cyw + p.z * syw) * S, y: cY - p.y * S }));
      cx.lineWidth = 0.6;
      cx.strokeStyle = "rgba(19,18,17,.13)";
      cx.beginPath();
      for (const [a, b] of E) { cx.moveTo(Q[a].x, Q[a].y); cx.lineTo(Q[b].x, Q[b].y); }
      cx.stroke();
      cx.fillStyle = "rgba(19,18,17,.45)";
      const r = S > 90 ? 1 : 0.75;
      for (const q of Q) { cx.beginPath(); cx.arc(q.x, q.y, r, 0, 6.3); cx.fill(); }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => { stopped = true; cancelAnimationFrame(raf); ro.disconnect(); };
  }, [active]);

  return <canvas ref={ref} className="gv2-brain" aria-hidden="true" />;
}
