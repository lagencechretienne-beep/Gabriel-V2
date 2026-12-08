/* Problème 32 : le résumé téléphone lisait des clés que le serveur n'envoie pas. */
import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import MobileResult from '../MobileResult.jsx';

describe('Résumé téléphone : clés réelles du serveur', () => {
  it('affiche métier, émotion mesurée et polarisation', () => {
    const data = {
      meta: { total_commentaires: 10 }, dashboard: { positions: {} }, brief: {},
      kpis: { polarisation: { score: 40 }, engagement: { score: 62 } },
      personas: [{ nom: 'Paul', age: 52, metier: 'Artisan', emotion_dominante_mesuree: 'méfiance', poids: '27%' }],
    };
    render(<MobileResult data={data} onDetail={() => {}} onReset={() => {}} onGoToStratege={() => {}} />);
    expect(screen.getByText('Polarisation')).toBeInTheDocument();
    expect(screen.getByText(/Artisan/)).toBeInTheDocument();
    expect(screen.getByText('méfiance')).toBeInTheDocument();
    expect(screen.getByText('27 %')).toBeInTheDocument();
  });
});
