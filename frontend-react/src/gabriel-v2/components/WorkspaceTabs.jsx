import React, { useEffect, useRef, useState } from 'react';
import { Icon } from '../icons.jsx';
import { agents } from '../agent-registry.js';
import '../agent-capsule-desktop.css';

// Hiérarchie produit : le Psychologue d'abord (porte d'entrée), puis ses
// prolongements (stratégie, contenu), puis la conversation et le suivi.
const tabs = [
  { id: 'psychologue', label: 'Psychologue', agent: agents.psychologue, group: 'entree' },
  { id: 'stratege', label: 'Stratège', agent: agents.stratege, group: 'prolongements' },
  { id: 'createur', label: 'Créateur', agent: agents.createur, group: 'prolongements' },
  { id: 'conversation', label: 'Conversation', icon: 'message', group: 'suivi' },
  { id: 'activity', label: 'Activité', icon: 'activity', group: 'suivi' },
  { id: 'memory', label: 'Mémoire', icon: 'archive', group: 'suivi' },
];

// Sous-titre de chaque agent dans la liste (maquette « version verte »).
const ROLES = { psychologue: 'Comprendre l’audience', stratege: 'Choisir la décision', createur: 'Créer les contenus' };

export function WorkspaceTabs({ currentTab, onChange }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const close = event => { if (!wrapRef.current?.contains(event.target)) setOpen(false); };
    const onKey = event => { if (event.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', onKey); };
  }, [open]);
  const choose = id => { setOpen(false); onChange(id); };
  const agentTabs = tabs.filter(tab => tab.agent);
  return <>
  {/* Mobile : une capsule de visages qui ouvre la liste des agents et des sections. Masquée au-dessus de 640px. */}
  <div className="gv2-agent-nav" ref={wrapRef}>
    <button type="button" className="gv2-agent-capsule" onClick={() => setOpen(current => !current)} aria-haspopup="menu" aria-expanded={open} aria-label="Choisir un agent ou une section">
      {agentTabs.map(tab => <img key={tab.id} src={tab.agent.portrait} alt="" className={currentTab === tab.id ? 'is-on' : ''} />)}
      <Icon name="chevronDown" size={16} className="gv2-agent-capsule-chevron" />
    </button>
    {open && <div className="gv2-agent-list" role="menu" aria-label="Agents et sections">
      {agentTabs.map(tab => <button key={tab.id} type="button" role="menuitem" className={currentTab === tab.id ? 'is-on' : ''} onClick={() => choose(tab.id)}>
        <img src={tab.agent.portrait} alt="" /><span className="gv2-agent-list-text"><b>{tab.label}</b><small>{ROLES[tab.id]}</small></span>{currentTab === tab.id && <Icon name="check" size={16} />}
      </button>)}
    </div>}
  </div>
  <nav className="gv2-tabs" aria-label="Sections de l’espace de travail">
    {tabs.map((tab, index) => <React.Fragment key={tab.id}>
      {/* Un filet sépare les familles : comprendre, prolonger, acquérir, suivre. */}
      {index > 0 && tabs[index - 1].group !== tab.group && <span className="gv2-tabs-divider" aria-hidden="true" />}
      <button type="button" className={currentTab === tab.id ? 'is-active' : ''} onClick={() => onChange(tab.id)} aria-current={currentTab === tab.id ? 'page' : undefined} title={tab.label}>
        {tab.agent ? <img className="gv2-tab-agent-avatar" src={tab.agent.portrait} alt="" /> : <Icon name={tab.icon} size={18} />}<span>{tab.label}</span>
      </button>
    </React.Fragment>)}
  </nav>
  </>;
}

export const tabLabels = Object.fromEntries(tabs.map(tab => [tab.id, tab.label]));
