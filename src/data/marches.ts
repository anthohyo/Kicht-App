/** Les marches de l'escalier qui font tomber de l'argent (bouton doré, pièce, haptique). */
export const MARCHES_ARGENT = ['apl', 'crous'];

/** Aide → marche de l'escalier où l'on dépose la demande. */
export const MARCHE_DE_L_AIDE: Record<string, string> = { apl: 'apl', bourse: 'crous' };

// Une ligne d'aide sous la prochaine marche (au plus une phrase).
export const AIDE_MARCHE: Record<string, string> = {
  visale: 'Gratuit, elle remplace le garant. À faire avant les visites.',
  dossier: 'Identité, garant, revenus : en PDF, prêts à envoyer.',
  caf: '5 min sur caf.fr, avec ton numéro de Sécu.',
  crous: 'Sur messervices.etudiant.gouv.fr, avant le 15 mai.',
  banque: 'Une banque en ligne gratuite suffit.',
  assurance: 'Obligatoire pour signer. Compte 5 à 12 € par mois.',
  'etat-lieux': 'Photographie tout, même ce qui te semble sans importance.',
  apl: '10 min sur caf.fr, avec ton bail et ton RIB.',
  secu: '5 min sur ameli.fr.',
  mutuelle: 'Compare 2 offres, ou demande la CSS si tes revenus sont bas.',
  adresse: 'Banque, Sécu, impôts, La Poste.',
  budget: '3 minutes dans « Mon mois ».',
  impots: 'Une fiche pas à pas dans les guides.',
  'fiche-paie': '2 minutes dans « Apprendre ».',
};

// Libellés de la checklist raccourcis pour la carte (« ma » → « ta »).
export function libelleMarche(label: string): string {
  return label
    .split(' — ')[0]
    .replace(/\(.*?\)/g, '')
    .replace(/\bje dois\b/g, 'tu dois').replace(/\bmon\b/g, 'ton').replace(/\bma\b/g, 'ta').replace(/\bmes\b/g, 'tes')
    .trim();
}
