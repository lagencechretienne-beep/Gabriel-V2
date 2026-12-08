/* Problème 18 : quand la synthèse arrive pendant la lecture, l'écran ne change pas d'onglet tout seul. */
import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { PsychoResultFull, CrossEvidence } from '../PsychologueView.jsx';

const base = { meta: { total_commentaires: 10 }, dashboard: { positions: {} }, brief: {} };
const complet = { ...base, recommandations: { verite_de_l_audience: "Ils veulent des preuves." } };
const noop = () => {};

describe("Onglet actif pendant le chargement", () => {
  it("reste sur le tableau de bord quand la synthèse arrive après coup", () => {
    const { rerender } = render(<PsychoResultFull data={base} partial onReset={noop} onGoToStratege={noop} />);
    rerender(<PsychoResultFull data={complet} onReset={noop} onGoToStratege={noop} />);
    expect(screen.getByRole('tab', { name: 'Tableau de bord' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: 'Synthèse' })).toHaveAttribute('aria-selected', 'false');
  });

  it("ouvre la synthèse quand elle est déjà là au premier affichage", () => {
    render(<PsychoResultFull data={complet} onReset={noop} onGoToStratege={noop} />);
    expect(screen.getByRole('tab', { name: 'Synthèse' })).toHaveAttribute('aria-selected', 'true');
  });
});

describe("Courants de pensée (problèmes 27-28)", () => {
  it("affiche les courants mesurés avec leurs exemples lisibles", async () => {
    const data = { ...base, courants_de_pensee: { commentaires_lus: 120, pct_sans_opinion: 30,
      courants: [{ nom: "Défiance envers les élites", pct: 42.5, nb_commentaires: 51,
                   these: "Les élus ne représentent plus le peuple.", exemples: ["Ils se servent, point."] }] } };
    render(<PsychoResultFull data={data} onReset={noop} onGoToStratege={noop} />);
    screen.getByRole('tab', { name: 'Psychologie' }).click();
    expect(await screen.findByText('Courants de pensée')).toBeInTheDocument();
    expect(screen.getByText('Défiance envers les élites')).toBeInTheDocument();
    expect(screen.getByText('« Ils se servent, point. »')).toBeInTheDocument();
  });
});

describe("Persona : pas de code interne à l'écran (problème 31)", () => {
  it("traduit aucun_cluster_mesure", async () => {
    const data = { ...base, personas: [{ nom: "Paul", cluster_grounding_reason: "aucun_cluster_mesure" }] };
    render(<PsychoResultFull data={data} onReset={noop} onGoToStratege={noop} />);
    screen.getByRole('tab', { name: /Personas/ }).click();
    expect(await screen.findByText(/Aucun groupe mesuré pour cette vidéo/)).toBeInTheDocument();
    expect(screen.queryByText('aucun_cluster_mesure')).not.toBeInTheDocument();
  });
});

describe("Cross Analyse : commentaires-preuves affichés (problème 33)", () => {
  it("montre un commentaire par audience, avec la mise en garde du serveur", () => {
    const byId = { s1: { source_id: 's1', index: 0, letter: 'A', title: 'Vidéo A' }, s2: { source_id: 's2', index: 1, letter: 'B', title: 'Vidéo B' } };
    const entry = { representative_source_evidence: [
      { source_id: 's1', comments: [{ text: "On veut des preuves.", likes: 12 }] },
      { source_id: 's2', comments: [{ text: "Toujours les mêmes promesses." }] },
      { source_id: 'inconnue', comments: [{ text: "ignoré" }] },
    ] };
    render(<CrossEvidence entry={entry} byId={byId} />);
    expect(screen.getByText(/pas forcément liés à ce signal/)).toBeInTheDocument();
    expect(screen.getByText(/« On veut des preuves. »/)).toBeInTheDocument();
    expect(screen.getByText(/« Toujours les mêmes promesses. »/)).toBeInTheDocument();
    expect(screen.queryByText(/ignoré/)).not.toBeInTheDocument();
  });

  it("n'affiche rien sans preuve", () => {
    const { container } = render(<CrossEvidence entry={undefined} byId={{}} />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe("Indicateur non mesuré (problème 10)", () => {
  it("affiche « Non mesuré » au lieu de cacher la carte ou d'écrire 0", async () => {
    const data = { ...base, kpis: { alignement: { score: null, label: "Non mesuré", description: "Lecture du sens indisponible." },
                                    engagement: { score: 62, label: "Fort" } } };
    render(<PsychoResultFull data={data} onReset={noop} onGoToStratege={noop} />);
    expect(await screen.findByText('Non mesuré')).toBeInTheDocument();
    expect(screen.getByText('—')).toBeInTheDocument();
  });
});

describe("Part sans émotion (problème 6)", () => {
  it("dit quelle part des commentaires n'exprime aucune émotion", async () => {
    const data = { ...base, dashboard: { positions: {}, emotion_distribution: { colere: 40, admiration: 60 }, no_emotion_pct: 24 } };
    render(<PsychoResultFull data={data} onReset={noop} onGoToStratege={noop} />);
    expect(await screen.findByText(/24% n'en expriment aucune/)).toBeInTheDocument();
  });
});
