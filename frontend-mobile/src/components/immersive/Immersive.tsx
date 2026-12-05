import type React from "react";

/* Briques de la direction immersive : cercles en traits fins, jauge, grand chiffre léger, courbes décoratives. */

/** Quatre encres qui vont avec les dégradés (menthe, turquoise, rose, ciel), assez foncées pour se lire sur blanc. */
export const INKS = ["var(--ink-leaf)", "var(--ink-teal)", "var(--ink-rose)", "var(--ink-sky)"] as const;

const fmt = (value: number) => value.toLocaleString("fr-FR", { maximumFractionDigits: 1 });

/** Anneaux concentriques : un anneau par valeur (0 à 100), du plus grand au plus petit. */
export function FineRings({ items, size = 120, label }: { items: Array<{ label: string; value: number; ink: string }>; size?: number; label: string }) {
  const c = size / 2;
  const gap = (size / 2 - 10) / Math.max(items.length, 1);
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label} className="shrink-0">
      {items.map((item, i) => {
        const r = c - 4 - i * gap;
        const length = 2 * Math.PI * r;
        const arc = Math.max(0, Math.min(100, item.value)) / 100 * length;
        return (
          <g key={item.label}>
            <circle cx={c} cy={c} r={r} fill="none" stroke="var(--border)" strokeWidth="1" />
            <circle cx={c} cy={c} r={r} fill="none" stroke={item.ink} strokeWidth="2" strokeLinecap="round" strokeDasharray={`${arc} ${length}`} transform={`rotate(-90 ${c} ${c})`} />
          </g>
        );
      })}
    </svg>
  );
}

/** Jauge circulaire fine avec le chiffre au centre. */
export function ArcGauge({ value, label, size = 76, ink = "currentColor" }: { value: number; label: string; size?: number; ink?: string }) {
  const c = size / 2;
  const r = c - 3;
  const length = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(100, value));
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} role="img" aria-label={`${label} : ${fmt(v)} %`}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden className="absolute inset-0">
        <circle cx={c} cy={c} r={r} fill="none" stroke={ink} strokeOpacity="0.16" strokeWidth="1" />
        <circle cx={c} cy={c} r={r - 7} fill="none" stroke={ink} strokeOpacity="0.14" strokeWidth="0.8" strokeDasharray="2 4" />
        <circle cx={c} cy={c} r={r} fill="none" stroke={ink} strokeWidth="1.6" strokeLinecap="round" strokeDasharray={`${(v / 100) * length} ${length}`} transform={`rotate(-90 ${c} ${c})`} />
      </svg>
      <div aria-hidden className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="numeral" style={{ fontSize: size * 0.27 }}>{fmt(v)}</span>
        <span className="mt-0.5 text-[9px] leading-none opacity-75">{label.toLowerCase()}</span>
      </div>
    </div>
  );
}

/* Grain très fin posé sur le noir : donne une matière, évite l'effet « aplat numérique ». */
const GRAIN = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 .55 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";

/** Lumières de la carte noire : halos flous bleu, violet et corail, grain, liseré de lumière. À poser dans un conteneur « night-card ». */
export function NightGlows() {
  return (
    <>
      <span aria-hidden className="night-glow absolute -right-16 -top-20 h-64 w-64 rounded-full bg-[oklch(0.6_0.2_265)]" />
      <span aria-hidden className="night-glow absolute -top-10 right-24 h-40 w-40 rounded-full bg-[oklch(0.62_0.22_305)] opacity-70" />
      <span aria-hidden className="night-glow absolute -bottom-28 -left-20 h-56 w-56 rounded-full bg-[oklch(0.74_0.15_35)] opacity-50" />
      <span aria-hidden className="pointer-events-none absolute inset-0 opacity-[0.07] mix-blend-overlay" style={{ backgroundImage: GRAIN }} />
      <span aria-hidden className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-white/40 to-transparent" />
    </>
  );
}

/** Carte noire des moments importants (une décision, une action, un prix) : réservée à l'essentiel. */
export function NightCard({ label, children, className, aside }: { label: string; children: React.ReactNode; className?: string; aside?: React.ReactNode }) {
  return (
    <section aria-label={label} className={`night-card relative isolate overflow-hidden rounded-[28px] p-5 text-white ${className ?? ""}`}>
      <NightGlows />
      <div className="relative flex items-start justify-between gap-4">
        <p className="pt-1 text-[11px] font-medium uppercase tracking-[0.14em] text-white/55">{label}</p>
        {aside}
      </div>
      <div className="relative">{children}</div>
    </section>
  );
}

/** Courbes fines décoratives (aucune donnée) pour animer une carte en dégradé. */
export function FlowLines({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 140 48" preserveAspectRatio="none" aria-hidden className={className}>
      <path d="M2 40 C 30 40, 36 8, 70 10 S 112 30, 138 4" fill="none" stroke="currentColor" strokeWidth="1.2" vectorEffect="non-scaling-stroke" />
      <path d="M2 46 C 34 46, 44 22, 74 24 S 116 38, 138 18" fill="none" stroke="currentColor" strokeOpacity="0.35" strokeWidth="0.8" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
