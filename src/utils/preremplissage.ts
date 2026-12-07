// Réponses du mini-simulateur de la landing page, passées à l'app après le « # » de l'adresse
// (/#depuis=simulateur&statut=…&logement=…&revenu=…&loyer=…). Cette partie de l'adresse
// n'est jamais envoyée au serveur : les réponses restent dans le navigateur.
import type { HousingType, UserStatus } from '../types';

export interface Preremplissage {
  status?: UserStatus;
  housingType?: HousingType;
  revenu?: number;
  loyer?: number;
}

const STATUTS: Record<string, UserStatus> = {
  etudiant: 'etudiant', apprenti: 'apprenti', salarie: 'salarie', recherche: 'recherche_emploi',
};
const LOGEMENTS: Record<string, HousingType> = {
  seul: 'seul', coloc: 'coloc', crous: 'crous', parents: 'parents',
};

function nombre(v: string | null, max: number): number | undefined {
  if (v === null || v.trim() === '') return undefined;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 && n <= max ? Math.round(n) : undefined;
}

/** Lit le fragment d'adresse ; null s'il ne vient pas du simulateur. Valeurs inconnues ignorées. */
export function lirePreremplissage(fragment: string): Preremplissage | null {
  const q = new URLSearchParams(fragment.replace(/^#/, ''));
  if (q.get('depuis') !== 'simulateur') return null;
  const p: Preremplissage = {};
  const statut = q.get('statut'); if (statut && STATUTS[statut]) p.status = STATUTS[statut];
  const logement = q.get('logement'); if (logement && LOGEMENTS[logement]) p.housingType = LOGEMENTS[logement];
  const revenu = nombre(q.get('revenu'), 10000); if (revenu !== undefined) p.revenu = revenu;
  const loyer = nombre(q.get('loyer'), 5000); if (loyer !== undefined && p.housingType !== 'parents') p.loyer = loyer;
  return p;
}

// Lu une seule fois au chargement, sur le web seulement, puis effacé de l'adresse.
let enAttente: Preremplissage | null = null;
try {
  const loc = (globalThis as { location?: { hash?: string; pathname?: string; search?: string } }).location;
  if (loc?.hash) {
    enAttente = lirePreremplissage(loc.hash);
    const hist = (globalThis as { history?: { replaceState?: (a: unknown, b: string, c: string) => void } }).history;
    if (enAttente && hist?.replaceState) hist.replaceState(null, '', `${loc.pathname ?? '/'}${loc.search ?? ''}`);
  }
} catch {
  enAttente = null;
}

/** Rend les réponses du simulateur (une seule fois), ou null. */
export function prendrePreremplissage(): Preremplissage | null {
  const p = enAttente;
  enAttente = null;
  return p;
}
