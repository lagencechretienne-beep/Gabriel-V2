import React, { useEffect, useMemo, useState } from 'react';
import { Icon } from '../icons.jsx';

/* Synthèse mobile du Psychologue : un tableau de bord graphique, personas d'abord.
   Elle ne calcule rien : tout vient du résultat de l'analyse. Le détail complet reste
   disponible derrière le bouton « Détail ». */

const clean = value => String(value ?? '').replace(/\*+/g, '').replace(/\s+/g, ' ').trim();
const clip = (value, max) => { const t = clean(value); return t.length > max ? `${t.slice(0, max - 1).trimEnd()}…` : t; };
const firstWord = value => (clean(value).match(/^[A-Za-zÀ-ÿ'’-]+/) || [''])[0];
const asList = value => (Array.isArray(value) ? value : value ? [value] : []).map(clean).filter(Boolean);
const num = value => { const n = parseFloat(String(value ?? '').replace(',', '.')); return Number.isFinite(n) ? n : null; };
const ACCENTS = { authenticite: 'Authenticité', opportunite: 'Opportunité', coherence: 'Cohérence' };
const label = key => { if (ACCENTS[String(key)]) return ACCENTS[String(key)]; const t = clean(key).replace(/_/g, ' '); return t.charAt(0).toUpperCase() + t.slice(1); };

/* Même graine que la fiche détaillée : un persona garde le même visage. */
function photoUrl(nom, index, genre) {
  let h = 5381;
  const graine = `${nom || ''}${index}`;
  for (let i = 0; i < graine.length; i += 1) h = ((h << 5) + h) ^ graine.charCodeAt(i);
  const femme = /femme|woman|^f$/i.test(String(genre || '').trim());
  return `https://randomuser.me/api/portraits/${femme ? 'women' : 'men'}/${Math.abs(h) % 70}.jpg`;
}

function Portrait({ nom, index, genre }) {
  const [fail, setFail] = useState(false);
  const initiales = clean(nom).split(' ').filter(w => w.length > 2).slice(0, 2).map(w => w[0].toUpperCase()).join('') || 'P';
  if (fail) return <span className="gv2-mr-portrait is-fallback">{initiales}</span>;
  return <img className="gv2-mr-portrait" alt="" src={photoUrl(nom, index, genre)} onError={() => setFail(true)} />;
}

function parseGender(persona) {
  const out = {};
  const text = String(persona?.genre || '');
  for (const m of text.matchAll(/(\d+)\s*%\s*(hommes?|femmes?)/gi)) out[/^f/i.test(m[2]) ? 'f' : 'h'] = Number(m[1]);
  return out;
}

const GREEN = '#43D98A';
const PALETTE = [GREEN, '#131211', '#6b6b68', '#a9a9a4', '#d6d6d1'];
/* Une seule couleur d'accent (le vert) : l'émotion dominante est verte, les autres en encre et en gris. */
const emoColor = (name, i = 0) => PALETTE[Math.min(i, PALETTE.length - 1)];
const tint = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };

/* Anneau en traits : 72 traits, répartis entre les émotions au prorata de leur part (plus grand reste). */
const TICKS = 72;
function allocate(items) {
  const total = items.reduce((t, i) => t + i.value, 0) || 1;
  const raw = items.map(i => (i.value / total) * TICKS);
  const base = raw.map(Math.floor);
  let left = TICKS - base.reduce((a, b) => a + b, 0);
  raw.map((r, i) => [r - base[i], i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (left > 0) { base[i] += 1; left -= 1; } });
  return base;
}

function TickRing({ items }) {
  const counts = allocate(items);
  const colors = [];
  counts.forEach((n, idx) => { for (let k = 0; k < n; k += 1) colors.push(items[idx].color); });
  return <svg viewBox="0 0 120 120" className="gv2-mr-donut" role="img" aria-label="Répartition des émotions">
    {colors.map((color, i) => {
      const a = (i / TICKS) * Math.PI * 2 - Math.PI / 2;
      const c = Math.cos(a), sn = Math.sin(a);
      return <line key={i} className="gv2-mr-tick" style={{ animationDelay: `${i * 12}ms` }} x1={60 + c * 44} y1={60 + sn * 44} x2={60 + c * 56} y2={60 + sn * 56} stroke={color} strokeWidth="2.6" strokeLinecap="round" />;
    })}
  </svg>;
}

/* Barre en segments (24) remplie jusqu'à une valeur 0-100. */
function Seg({ value, tone = 'green' }) {
  const on = Math.round((Math.min(100, Math.max(0, value)) / 100) * 24);
  return <div className={`gv2-mr-seg is-${tone}`} role="img" aria-label={`${Math.round(value)} %`}>{Array.from({ length: 24 }, (_, i) => <i key={i} className={i < on ? 'on' : ''} />)}</div>;
}

function Bar({ parts }) {
  return <div className="gv2-mr-bar" role="img">{parts.filter(p => p.value > 0).map(p => <i key={p.name} style={{ flex: p.value, background: p.color }} />)}</div>;
}

export default function MobileResult({ data, partial, onDetail, onReset, onGoToStratege }) {
  const db = data.dashboard || {};
  const meta = data.meta || {};
  const fib = db.fiabilite || {};
  const psy = data.psychologie || {};
  const asp = data.aspirations || {};
  const kpis = data.kpis || {};
  const personas = Array.isArray(data.personas) ? data.personas : [];
  const top = (Array.isArray(data.top_comments) ? data.top_comments : db.top_comments || []).filter(c => c && c.text).slice(0, 10);

  const emotions = useMemo(() => {
    const raw = Array.isArray(db.emotion_distribution)
      ? db.emotion_distribution.map(e => ({ name: label(e.emotion), value: num(e.pourcentage) || 0 }))
      : Object.entries(db.emotion_distribution || {}).map(([name, value]) => ({ name: label(name), value: num(value) || 0 }));
    const sorted = raw.filter(e => e.value > 0).sort((a, b) => b.value - a.value);
    const head = sorted.slice(0, 4);
    const rest = sorted.slice(4).reduce((t, e) => t + e.value, 0);
    const withRest = rest > 0 ? [...head, { name: 'Autres', value: rest }] : head;
    return withRest.map((e, i) => ({ ...e, color: emoColor(e.name, i) }));
  }, [db.emotion_distribution]);

  const sd = db.sentiment_distribution || {};
  const sentiment = [
    { name: 'Positif', value: num(sd.positive) || 0, color: GREEN },
    { name: 'Neutre', value: num(sd.neutral) || 0, color: '#d6d6d1' },
    { name: 'Négatif', value: num(sd.negative) || 0, color: '#131211' },
  ];
  const hasSentiment = sentiment.some(s => s.value > 0);

  const gender = useMemo(() => {
    let h = 0, f = 0, w = 0;
    personas.forEach(p => {
      const g = parseGender(p);
      if (g.h == null && g.f == null) return;
      const poids = num(p.poids) || 1;
      h += (g.h ?? (100 - (g.f ?? 0))) * poids; f += (g.f ?? (100 - (g.h ?? 0))) * poids; w += poids;
    });
    return w ? { h: Math.round(h / w), f: Math.round(f / w) } : null;
  }, [personas]);
  const ages = personas.map(p => num(p.age)).filter(Boolean);
  const age = ages.length ? Math.round(ages.reduce((a, b) => a + b, 0) / ages.length) : null;

  /* Qualité de l'audience : uniquement des mesures présentes dans l'analyse. */
  const CAMPS = { favorable: 'Favorables', neutre: 'Neutres', nuance: 'Nuancés', oppose: 'Opposés' };
  const camps = Object.entries(db.argument_density || {})
    .filter(([k, v]) => CAMPS[k] && v && num(v.avg_words) != null)
    .map(([k, v]) => ({ key: k, name: CAMPS[k], words: num(v.avg_words) }));
  const maxWords = Math.max(1, ...camps.map(c => c.words), 40);
  const topCamp = camps.length ? camps.reduce((a, b) => (b.words > a.words ? b : a)) : null;
  const avgWords = num((db.lexique || {}).moy_mots);
  const diversity = num((data.nlp_signals || {}).semantic_diversity);
  const diversityMeasured = diversity != null && diversity !== 0.5; // 0,5 = valeur par défaut quand le modèle n'a pas tourné
  const noise = num(fib.pct_hors_sujet);
  const hasQuality = camps.length > 0 || diversityMeasured || noise != null;
  const qualityLine = [
    avgWords != null ? (avgWords < 12 ? `Des commentaires courts (${String(avgWords).replace('.', ',')} mots en moyenne) : surtout des réactions rapides.` : `Des commentaires développés (${String(avgWords).replace('.', ',')} mots en moyenne).`) : '',
    topCamp ? `Les ${topCamp.name.toLowerCase()} écrivent les avis les plus longs (${Math.round(topCamp.words)} mots).` : '',
  ].filter(Boolean).join(' ');

  const fears = asList(psy.peurs_implicites).slice(0, 4);
  const wishes = asList(asp.ambitions).concat(asList(psy.desirs_caches)).slice(0, 4);
  const KPI_COLORS = {};
  // Problème 32 : « resonance » n'existe pas côté serveur ; les clés réelles sont celles de calculate_math_kpis.
  const kpiList = ['alignement', 'authenticite', 'polarisation', 'engagement'].map(k => [k, kpis[k]]).filter(([, v]) => v && num(v.score) != null).slice(0, 4);

  const [sheet, setSheet] = useState(null);
  const [allComments, setAllComments] = useState(false);
  const [slide, setSlide] = useState(0);
  useEffect(() => { document.body.classList.add('gv2-mr-open'); return () => document.body.classList.remove('gv2-mr-open'); }, []);

  const vc = typeof data.video_context === 'string' ? data.video_context : (data.video_context && data.video_context.title) || '';
  const title = clip(vc || data.source_label || 'Votre audience', 90);
  const metaLine = [
    (data.source_label ? clean(data.source_label) : ''), meta.total_commentaires != null ? `${meta.total_commentaires} commentaires` : '',
    meta.commentaires_analyses != null ? `${meta.commentaires_analyses} analysés` : '',
    fib.label_confiance ? clean(fib.label_confiance) : '',
  ].filter(Boolean).join(' · ');

  return <div className="gv2-mr">
    <header className="gv2-mr-head">
      <div><p className="gv2-mr-kicker">Synthèse</p><h2>{title}</h2><p className="gv2-mr-meta">{metaLine}</p></div>
      <button type="button" className="gv2-mr-ghost" onClick={onReset}>Nouvelle analyse</button>
    </header>
    {partial && <p className="gv2-mr-partial" role="status">La lecture se complète… les personas arrivent.</p>}

    {emotions.length > 0 && <section className="gv2-mr-sec">
      <h3>Émotions dominantes</h3>
      <div className="gv2-mr-card gv2-mr-emo" style={{ '--c': emotions[0].color }}>
        <div className="gv2-mr-donut-wrap"><TickRing items={emotions} /><div><b className="gv2-mr-big">{Math.round(emotions[0].value)}<span>%</span></b><small>{emotions[0].name}</small></div></div>
        <ul>{emotions.map((e, i) => <li key={e.name}><i style={{ background: e.color }} /><span>{e.name}</span><b>{Math.round(e.value)} %</b></li>)}</ul>
      </div>
      <p className="gv2-mr-note">Chaque trait pèse environ 1,4 % des commentaires analysés.</p>
    </section>}

    {(hasSentiment || gender) && <section className="gv2-mr-sec gv2-mr-two">
      {hasSentiment && <div className="gv2-mr-card"><h4><span className="gv2-mr-ico"><Icon name="activity" size={14} /></span>Tonalité</h4><Bar parts={sentiment} />
        <ul className="gv2-mr-legend">{sentiment.map(s => <li key={s.name}><i style={{ background: s.color }} />{s.name}<b>{Math.round(s.value)} %</b></li>)}</ul></div>}
      {gender && <div className="gv2-mr-card"><h4><span className="gv2-mr-ico"><Icon name="team" size={14} /></span>Audience</h4><Bar parts={[{ name: 'h', value: gender.h, color: '#131211' }, { name: 'f', value: gender.f, color: GREEN }]} />
        <ul className="gv2-mr-legend"><li><i style={{ background: '#131211' }} />Hommes<b>{gender.h} %</b></li><li><i style={{ background: GREEN }} />Femmes<b>{gender.f} %</b></li>{age && <li className="is-age">Âge moyen<b>{age} ans</b></li>}</ul></div>}
    </section>}

    {hasQuality && <section className="gv2-mr-sec">
      <div className="gv2-mr-card gv2-mr-quality">
        <h4><span className="gv2-mr-ico"><Icon name="knowledge" size={14} /></span>Qualité de l’audience</h4>
        <p className="gv2-mr-qsub">Les gens apportent-ils de la matière, ou seulement des réactions courtes ?</p>
        {camps.length > 0 && <div className="gv2-mr-qblock"><p className="gv2-mr-qtitle">Longueur des avis par camp</p>
          {camps.map(c => <div className="gv2-mr-qrow" key={c.key}><span>{c.name}</span><Seg value={(c.words / maxWords) * 100} /><b>{Math.round(c.words)} mots</b></div>)}</div>}
        {diversityMeasured && <div className="gv2-mr-qrow is-solo"><span>Diversité des idées</span><Seg value={diversity * 100} /><b>{Math.round(diversity * 100)} %</b></div>}
        {noise != null && <div className="gv2-mr-qrow is-solo"><span>Hors sujet</span><Seg value={noise} tone="dark" /><b>{String(noise).replace('.', ',')} %</b></div>}
        {qualityLine && <p className="gv2-mr-qread">{qualityLine}</p>}
      </div>
    </section>}

    {(fears.length > 0 || wishes.length > 0) && <section className="gv2-mr-sec">
      <h3>Peurs et aspirations</h3>
      <div className="gv2-mr-two is-lists">
        {fears.length > 0 && <div className="gv2-mr-card"><h4><span className="gv2-mr-ico"><Icon name="bell" size={14} /></span>Ce qu’ils craignent</h4><ul>{fears.map(f => <li key={f}>{clip(f, 70)}</li>)}</ul></div>}
        {wishes.length > 0 && <div className="gv2-mr-card"><h4><span className="gv2-mr-ico"><Icon name="sparkle" size={14} /></span>Ce qu’ils veulent</h4><ul>{wishes.map(f => <li key={f}>{clip(f, 70)}</li>)}</ul></div>}
      </div>
    </section>}

    {kpiList.length > 0 && <section className="gv2-mr-sec">
      <h3>Indicateurs</h3>
      <div className="gv2-mr-kpis">{kpiList.map(([k, v]) => <div className="gv2-mr-card gv2-mr-kpi" key={k} style={{ '--c': GREEN }}><small><span className="gv2-mr-ico"><Icon name="activity" size={14} /></span>{label(k)}</small><strong>{Math.round(num(v.score))}<span> / 100</span></strong><div className="gv2-mr-meter"><i style={{ width: `${Math.min(100, Math.max(0, num(v.score)))}%` }} /></div></div>)}</div>
    </section>}

    {personas.length > 0 && <section className="gv2-mr-sec">
      <h3>Les personas</h3>
      <div className="gv2-mr-car" onScroll={event => { const el = event.currentTarget; setSlide(Math.round(el.scrollLeft / (el.firstElementChild.offsetWidth + 10))); }}>
        {personas.map((p, i) => {
          const g = parseGender(p);
          const pc = GREEN;
          return <button type="button" className="gv2-mr-persona" key={i} onClick={() => setSheet(p)} style={{ '--c': pc }}>
            <div className="gv2-mr-persona-top"><Portrait nom={p.nom} index={i} genre={g.f > g.h ? 'femme' : 'homme'} />
              <div><strong>{clip(p.nom, 38)}</strong><span>{[p.age ? `${p.age} ans` : '', clip(String(p.metier || p['métier'] || '').split(/[(,]| ou /)[0], 34)].filter(Boolean).join(' · ')}</span></div>
            </div>
            <div className="gv2-mr-persona-chips">
              {p.poids != null && <em><b>{clean(p.poids).replace(/(\d)\s*%?$/, '$1 %')}</b> de l’audience</em>}
              {firstWord(p.emotion_dominante_mesuree) && <em>{firstWord(p.emotion_dominante_mesuree)}</em>}
            </div>
            {asList(p.peurs)[0] && <p><small>Peur</small>{clip(asList(p.peurs)[0], 86)}</p>}
            {asList(p.desirs)[0] && <p><small>Désir</small>{clip(asList(p.desirs)[0], 86)}</p>}
            <span className="gv2-mr-more">Voir la fiche <Icon name="chevronRight" size={14} /></span>
          </button>;
        })}
      </div>
      {personas.length > 1 && <div className="gv2-mr-dots">{personas.map((_, i) => <i key={i} className={i === slide ? 'on' : ''} />)}</div>}
    </section>}

    {top.length > 0 && <section className="gv2-mr-sec">
      <h3>Commentaires les plus likés</h3>
      <ol className="gv2-mr-comments">
        {(allComments ? top : top.slice(0, 3)).map((c, i) => <li key={c.comment_id || i}><span className="gv2-mr-rank">{i + 1}</span><div><p>{clip(c.text, allComments ? 220 : 130)}</p><small>{c.author ? `${c.author} · ` : ''}{Number(c.likes || 0).toLocaleString('fr-FR')} j’aime</small></div></li>)}
      </ol>
      {top.length > 3 && <button type="button" className="gv2-mr-link" onClick={() => setAllComments(v => !v)}>{allComments ? 'Réduire' : `Voir les ${top.length} commentaires`}</button>}
    </section>}

    <div className="gv2-mr-foot">
      <button type="button" className="gv2-mr-secondary" onClick={onDetail}>Détail</button>
      <button type="button" className="gv2-mr-primary" onClick={onGoToStratege}>Passer au Stratège <Icon name="chevronRight" size={16} /></button>
    </div>

    {sheet && <div className="gv2-mr-sheet-wrap" role="dialog" aria-modal="true" aria-label={clean(sheet.nom)} onClick={() => setSheet(null)}>
      <div className="gv2-mr-sheet" onClick={event => event.stopPropagation()}>
        <i className="gv2-mr-grab" />
        <h3>{clean(sheet.nom)}</h3>
        <p className="gv2-mr-sheet-sub">{[sheet.age ? `${sheet.age} ans` : '', clip(String(sheet.metier || sheet['métier'] || '').split(/[(,]/)[0], 60), clean(sheet.genre) && clip(String(sheet.genre).replace(/\(.*\)/, ''), 20)].filter(Boolean).join(' · ')}</p>
        {[['Peurs', sheet.peurs], ['Désirs', sheet.desirs], ['Frustrations', sheet.frustrations], ['Ce qui le ferait acheter', sheet.ce_qui_le_ferait_acheter], ['Ce qui le ferait fuir', sheet.ce_qui_le_ferait_fuir]]
          .map(([name, list]) => asList(list).length > 0 && <div key={name} className="gv2-mr-sheet-blk"><h4>{name}</h4><ul>{asList(list).slice(0, 3).map(t => <li key={t}>{clip(t, 150)}</li>)}</ul></div>)}
        {clean(sheet.objection_principale) && <div className="gv2-mr-sheet-blk"><h4>Objection principale</h4><p>{clip(sheet.objection_principale, 200)}</p></div>}
        {clean(sheet.message_a_lui_dire) && <div className="gv2-mr-sheet-blk"><h4>Message à lui dire</h4><p>{clip(sheet.message_a_lui_dire, 220)}</p></div>}
        <button type="button" className="gv2-mr-primary" onClick={() => setSheet(null)}>Fermer</button>
      </div>
    </div>}
  </div>;
}
