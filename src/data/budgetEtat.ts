import { Transaction, UserProfile } from '../types';

// État du budget du mois, partagé par l'Accueil et l'onglet Apprendre (qui
// propose la leçon « découvert » quand le mois est dans le rouge).
export interface EtatBudget {
  revenus: number;
  depenses: number;
  reste: number;
  nonRenseigne: boolean;
  serre: boolean;
  depasse: boolean;
}

export function etatBudget(profile: UserProfile | null, transactions: Transaction[]): EtatBudget {
  const revenusSaisis = transactions.filter((t) => t.type === 'Revenu').reduce((s, t) => s + t.amount, 0);
  const depensesSaisies = transactions.filter((t) => t.type === 'Dépense').reduce((s, t) => s + t.amount, 0);
  const revenus = transactions.length > 0 ? revenusSaisis : (profile?.monthlySalary ?? 0);
  const depenses = transactions.length > 0
    ? depensesSaisies
    : (profile ? Object.values(profile.expenses).reduce((a, b) => a + b, 0) : 0);
  const reste = revenus - depenses;
  // Sans aucun revenu saisi, le « reste à vivre » n'a pas de sens : ce n'est
  // pas un découvert, c'est un budget pas encore rempli.
  const nonRenseigne = revenus === 0;
  return {
    revenus,
    depenses,
    reste,
    nonRenseigne,
    serre: !nonRenseigne && reste >= 0 && reste < 100,
    depasse: !nonRenseigne && reste < 0,
  };
}
