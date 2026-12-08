/**
 * Parcourt TOUT l'affichage ordinateur des résultats (PsychoResultDesk) comme
 * un lecteur minutieux : chaque espace, chaque vue du Dashboard, chaque
 * chapitre et chaque rapport au monde, chaque persona et chaque compartiment,
 * la comparaison, puis le panneau « Sources & méthode ».
 * Renvoie tout le texte vu, et les textes vus par espace.
 *
 * Sert aux tests « tout est affiché » et « rien d'interdit n'est affiché » :
 * un test négatif qui ne regarderait qu'une vue passerait sans rien prouver.
 */
import { screen, within } from '@testing-library/react';

export const normaliser = (t) => String(t).replace(/\s+/g, ' ').trim();

export async function parcourirDesk(user) {
  const racine = () => document.querySelector('.gv2-pdesk');
  const parEspace = {};
  let espaceCourant = '';
  let texte = '';
  const lire = () => {
    const t = ' ' + normaliser(racine().textContent);
    texte += t;
    parEspace[espaceCourant] = (parEspace[espaceCourant] || '') + t;
  };
  const cliquerDans = async (role, nom, i) => {
    const zone = screen.getByRole(role, { name: nom });
    await user.click(within(zone).getAllByRole('button')[i]);
  };
  const nombreDans = (role, nom) => {
    const zone = screen.queryByRole(role, { name: nom });
    return zone ? within(zone).getAllByRole('button').length : 0;
  };
  const espaces = () => within(screen.getByRole('tablist', { name: 'Espaces du Psychologue' })).getAllByRole('tab');

  for (const nom of espaces().map((t) => t.textContent)) {
    espaceCourant = nom.replace(/ \(\d+\)$/, '');
    await user.click(espaces().find((t) => t.textContent === nom));
    lire();
    for (let i = 0; i < nombreDans('group', 'Vues du Dashboard'); i++) {
      await cliquerDans('group', 'Vues du Dashboard', i); lire();
    }
    for (let i = 0; i < nombreDans('navigation', 'Chapitres de psychologie'); i++) {
      await cliquerDans('navigation', 'Chapitres de psychologie', i); lire();
      for (let j = 0; j < nombreDans('group', 'Rapports au monde'); j++) {
        await cliquerDans('group', 'Rapports au monde', j); lire();
      }
    }
    const profils = screen.queryAllByRole('button', { name: /Explorer le profil/ }).length;
    for (let i = 0; i < profils; i++) {
      await user.click(screen.getAllByRole('button', { name: /Explorer le profil/ })[i]);
      for (let j = 0; j < nombreDans('group', 'Compartiments du persona'); j++) {
        await cliquerDans('group', 'Compartiments du persona', j); lire();
      }
      await user.click(screen.getByRole('button', { name: /Tous les profils/ }));
    }
    const comparer = screen.queryByRole('button', { name: 'Comparer les personas' });
    if (comparer) {
      await user.click(comparer);
      for (let j = 0; j < nombreDans('group', 'Dimensions de comparaison'); j++) {
        await cliquerDans('group', 'Dimensions de comparaison', j); lire();
      }
      await user.click(screen.getByRole('button', { name: 'Retour aux profils' }));
    }
  }
  espaceCourant = 'Sources & méthode';
  await user.click(screen.getByRole('button', { name: /Sources & méthode/ }));
  lire();
  return { texte, parEspace };
}
