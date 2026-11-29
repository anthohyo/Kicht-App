// Mini-leçons « Fais-le grandir » : comprendre l'argent en 2 minutes.
//
// RÈGLE ABSOLUE : de l'information générale, jamais du conseil personnalisé.
// Conseiller un placement en fonction de la situation de quelqu'un est un métier
// réglementé (conseiller en investissements financiers, contrôlé par l'AMF).
// Donc ici : on explique comment un produit marche, ses chiffres datés et ses
// risques. Jamais « toi, mets ton argent dans… », aucun nom de banque, de courtier
// ou de fonds, aucun lien affilié. Les tests vérifient une partie de ces règles.

export const MAJ_TAUX_LECONS = '1er août 2026';
export const MENTION_LECONS = 'Information générale, pas un conseil personnalisé.';

export interface CarteLecon {
  titre: string;
  texte: string;
}

export interface QuestionLecon {
  texte: string;
  choix: string[];
  bonne: number;
  explication: string;
}

export interface Lecon {
  id: string;
  titre: string;
  accroche: string;
  icone: string; // nom Ionicons
  minutes: number;
  cartes: CarteLecon[];
  question: QuestionLecon;
  source: string;
}

export const LECONS: Lecon[] = [
  {
    id: 'comptes',
    titre: 'Compte courant ou compte épargne',
    accroche: 'Deux comptes, deux métiers différents',
    icone: 'swap-horizontal-outline',
    minutes: 2,
    cartes: [
      {
        titre: 'Le compte courant, c\'est ton porte-monnaie',
        texte: 'Ton salaire, ta bourse et tes aides arrivent dessus. Ton loyer et ta carte bancaire partent de dessus. Il ne rapporte rien : il sert à faire circuler l\'argent.',
      },
      {
        titre: 'Le compte épargne, c\'est ta réserve',
        texte: 'Un livret d\'épargne (comme le Livret A) garde l\'argent que tu ne dépenses pas tout de suite, et il te verse des intérêts. Tu ne peux pas payer avec directement : tu fais un virement vers ton compte courant quand tu en as besoin.',
      },
      {
        titre: 'Le réflexe simple',
        texte: 'Beaucoup de gens programment un petit virement automatique vers leur épargne le jour où l\'argent arrive. Même 10 € par mois créent l\'habitude. Le montant, c\'est à toi de voir selon ton budget.',
      },
    ],
    question: {
      texte: 'Ton compte courant te rapporte des intérêts ?',
      choix: ['Oui, un peu chaque mois', 'Non, il sert à payer et à recevoir', 'Seulement s\'il y a plus de 1 000 €'],
      bonne: 1,
      explication: 'Le compte courant sert à faire circuler l\'argent. Ce sont les livrets d\'épargne qui rapportent des intérêts.',
    },
    source: 'Banque de France, « Mes questions d\'argent »',
  },
  {
    id: 'livret-a',
    titre: 'Le Livret A',
    accroche: 'Le livret que presque tout le monde a',
    icone: 'leaf-outline',
    minutes: 2,
    cartes: [
      {
        titre: 'C\'est quoi ?',
        texte: 'Un livret d\'épargne réglementé : c\'est l\'État qui fixe son taux, le même dans toutes les banques. Une seule personne ne peut en avoir qu\'un.',
      },
      {
        titre: 'Ce qu\'il rapporte',
        texte: `1,7 % par an depuis le ${MAJ_TAUX_LECONS}. Exemple : 1 000 € laissés un an rapportent environ 17 €. Les intérêts ne sont pas imposés. Le taux est revu en février et en août.`,
      },
      {
        titre: 'Ses points forts',
        texte: 'Ton argent reste disponible à tout moment et tu ne peux pas perdre ce que tu as mis. Tu peux y mettre jusqu\'à 22 950 €. C\'est pour ça qu\'il sert souvent de réserve pour les imprévus.',
      },
      {
        titre: 'Sa limite',
        texte: 'Quand les prix augmentent plus vite que son taux, ton argent perd un peu de pouvoir d\'achat. Il protège, il ne fait pas fortune.',
      },
    ],
    question: {
      texte: 'Si tu laisses 1 000 € un an sur un Livret A à 1,7 %, tu gagnes environ…',
      choix: ['1,70 €', '17 €', '170 €'],
      bonne: 1,
      explication: '1,7 % de 1 000 €, c\'est 17 € sur un an, sans impôt dessus.',
    },
    source: 'Gouvernement, taux de l\'épargne réglementée au 1er août 2026 ; service-public.fr',
  },
  {
    id: 'lep',
    titre: 'Le LEP',
    accroche: 'Mieux payé que le Livret A, mais pas pour tout le monde',
    icone: 'shield-checkmark-outline',
    minutes: 2,
    cartes: [
      {
        titre: 'C\'est quoi ?',
        texte: 'Le Livret d\'épargne populaire est un livret réglementé réservé aux personnes dont les revenus sont sous un plafond. Comme le Livret A, ton argent reste disponible et tu ne peux pas le perdre.',
      },
      {
        titre: 'Ce qu\'il rapporte',
        texte: `2,5 % par an depuis le ${MAJ_TAUX_LECONS}, sans impôt sur les intérêts. Tu peux y mettre jusqu'à 10 000 €.`,
      },
      {
        titre: 'Qui peut l\'ouvrir ?',
        texte: 'La banque regarde ton revenu fiscal de référence, écrit sur ton avis d\'impôt. Si tu es encore rattaché·e au foyer fiscal de tes parents, ce sont leurs revenus qui comptent, et les règles sont plus strictes. Demande à ta banque avec ton avis d\'impôt.',
      },
    ],
    question: {
      texte: 'Qu\'est-ce que la banque vérifie avant d\'ouvrir un LEP ?',
      choix: ['Ton âge', 'Ton revenu fiscal de référence', 'Ton solde sur ton compte courant'],
      bonne: 1,
      explication: 'Le LEP est réservé aux revenus sous un plafond : la banque regarde le revenu fiscal de référence de ton avis d\'impôt.',
    },
    source: 'service-public.fr, Livret d\'épargne populaire',
  },
  {
    id: 'decouvert',
    titre: 'Le découvert et les agios',
    accroche: 'Pourquoi un compte à -50 € coûte de l\'argent',
    icone: 'trending-down-outline',
    minutes: 2,
    cartes: [
      {
        titre: 'Être à découvert',
        texte: 'C\'est quand ton compte passe sous 0 €. La banque avance l\'argent, mais ce n\'est pas gratuit : c\'est un petit crédit.',
      },
      {
        titre: 'Les agios',
        texte: 'Ce sont les intérêts que la banque te fait payer sur ce découvert, calculés selon le montant et le nombre de jours. Plus tu restes longtemps dans le rouge, plus ça coûte.',
      },
      {
        titre: 'Autorisé ou pas',
        texte: 'Le découvert autorisé est prévu dans ta convention de compte, avec un plafond. Au-delà, c\'est un découvert non autorisé : frais d\'incident en plus, et parfois des paiements refusés.',
      },
      {
        titre: 'Le bon réflexe',
        texte: 'Lis la ligne « découvert » de ta convention de compte et active les alertes de solde dans l\'app de ta banque. Ça ne coûte rien et ça évite les mauvaises surprises.',
      },
    ],
    question: {
      texte: 'Les agios, c\'est…',
      choix: ['Une prime quand tu épargnes', 'Les intérêts que tu paies quand ton compte est à découvert', 'Les frais de ta carte bancaire'],
      bonne: 1,
      explication: 'Les agios sont le prix du découvert : la banque te prête l\'argent qui manque, et ça se paie.',
    },
    source: 'Banque de France, « Mes questions d\'argent » ; convention de compte de ta banque',
  },
  {
    id: 'credit',
    titre: 'Le crédit et le paiement en plusieurs fois',
    accroche: 'Payer plus tard, c\'est toujours payer',
    icone: 'card-outline',
    minutes: 2,
    cartes: [
      {
        titre: 'Un crédit, c\'est de l\'argent emprunté',
        texte: 'Tu reçois une somme maintenant et tu rembourses plus tard, en général avec des intérêts. La loi impose cette phrase sur les pubs : « Un crédit vous engage et doit être remboursé. »',
      },
      {
        titre: 'Le paiement en 3 ou 4 fois',
        texte: 'Il paraît gratuit et indolore. Mais plusieurs achats fractionnés en même temps s\'additionnent vite, et un prélèvement refusé peut entraîner des frais.',
      },
      {
        titre: 'Ce qu\'on regarde avant de signer',
        texte: 'Le TAEG (le coût total du crédit en pourcentage), le montant total remboursé et la durée. Tu as aussi 14 jours pour changer d\'avis sur un crédit à la consommation.',
      },
    ],
    question: {
      texte: 'Quel chiffre donne le coût total d\'un crédit ?',
      choix: ['Le TAEG', 'Le plafond', 'Le taux du Livret A'],
      bonne: 0,
      explication: 'Le TAEG (taux annuel effectif global) inclut les intérêts et les frais : c\'est lui qu\'on compare.',
    },
    source: 'Code de la consommation ; Banque de France, « Mes questions d\'argent »',
  },
  {
    id: 'precaution',
    titre: 'L\'épargne de précaution',
    accroche: 'Ton coussin de sécurité pour les imprévus',
    icone: 'umbrella-outline',
    minutes: 2,
    cartes: [
      {
        titre: 'À quoi ça sert ?',
        texte: 'Une machine à laver en panne, un billet de train de dernière minute, un mois sans job : l\'épargne de précaution évite de tomber dans le découvert ou de devoir emprunter.',
      },
      {
        titre: 'Combien ?',
        texte: 'Beaucoup de guides parlent de 3 à 6 mois de dépenses. Quand on démarre, viser d\'abord l\'équivalent d\'un mois de dépenses, c\'est déjà un vrai cap.',
      },
      {
        titre: 'Où la ranger ?',
        texte: 'Sur un support disponible tout de suite et sans risque de perte, comme un livret d\'épargne réglementé. Pas sur un placement qui peut baisser au mauvais moment.',
      },
    ],
    question: {
      texte: 'L\'épargne de précaution doit surtout être…',
      choix: ['Disponible tout de suite et sans risque', 'Placée là où ça rapporte le plus', 'Bloquée pour ne pas y toucher'],
      bonne: 0,
      explication: 'Elle sert aux imprévus : il faut pouvoir la récupérer vite, sans avoir perdu de l\'argent.',
    },
    source: 'Banque de France, « Mes questions d\'argent »',
  },
  {
    id: 'interets-composes',
    titre: 'Les intérêts composés',
    accroche: 'Quand tes intérêts rapportent eux aussi',
    icone: 'git-merge-outline',
    minutes: 2,
    cartes: [
      {
        titre: 'Le principe',
        texte: 'Les intérêts gagnés une année s\'ajoutent à ton épargne. L\'année suivante, ils rapportent à leur tour des intérêts. C\'est un effet boule de neige.',
      },
      {
        titre: 'Un exemple, avec ses hypothèses',
        texte: 'Hypothèse : 50 € mis de côté chaque mois pendant 10 ans, à un taux fixe de 3 % par an. Tu as versé 6 000 €, tu termines avec environ 6 990 €. Exemple théorique : les taux réels changent.',
      },
      {
        titre: 'Ce qu\'il faut retenir',
        texte: 'Le temps compte autant que le montant. Commencer tôt avec un petit montant peut peser plus lourd que commencer tard avec un gros.',
      },
    ],
    question: {
      texte: 'Avec les intérêts composés, qu\'est-ce qui rapporte des intérêts ?',
      choix: ['Seulement l\'argent que tu as versé', 'L\'argent versé et les intérêts déjà gagnés', 'Seulement les intérêts'],
      bonne: 1,
      explication: 'Les intérêts s\'ajoutent au capital, puis rapportent à leur tour : c\'est l\'effet boule de neige.',
    },
    source: 'Calcul KichtApp : versements mensuels, taux de 3 % par an capitalisé chaque mois',
  },
  {
    id: 'pel',
    titre: 'Le PEL',
    accroche: 'L\'épargne pensée pour un futur projet logement',
    icone: 'home-outline',
    minutes: 2,
    cartes: [
      {
        titre: 'C\'est quoi ?',
        texte: 'Le Plan d\'épargne logement est un placement sans risque de perte, avec un taux fixé à l\'ouverture et garanti pendant toute la vie du plan.',
      },
      {
        titre: 'Ce qu\'il rapporte',
        texte: 'Pour un PEL ouvert en 2026 : 2 % par an avant impôt, soit environ 1,4 % après le prélèvement de 30 % sur les intérêts.',
      },
      {
        titre: 'Ses contraintes',
        texte: 'Il faut verser au moins 225 € à l\'ouverture, puis au moins 540 € par an. L\'argent n\'est pas disponible comme sur un livret : retirer, c\'est fermer le plan, et le fermer avant 2 ans fait fortement baisser le taux.',
      },
    ],
    question: {
      texte: 'Que se passe-t-il si tu retires de l\'argent de ton PEL ?',
      choix: ['Rien, c\'est comme un livret', 'Ça ferme le plan', 'Tu paies une amende de 30 %'],
      bonne: 1,
      explication: 'Un retrait entraîne la fermeture du PEL. C\'est pour ça que ce n\'est pas une épargne pour les imprévus.',
    },
    source: 'Avis publié au Journal officiel du 20 décembre 2025 ; service-public.fr, Plan d\'épargne logement',
  },
  {
    id: 'assurance-vie',
    titre: 'L\'assurance vie',
    accroche: 'Rien à voir avec un décès : c\'est surtout une enveloppe d\'épargne',
    icone: 'briefcase-outline',
    minutes: 2,
    cartes: [
      {
        titre: 'Une enveloppe, pas un produit',
        texte: 'L\'assurance vie est un contrat dans lequel tu ranges ton épargne, réparti entre différents supports. Malgré son nom, la plupart des gens s\'en servent pour épargner à long terme.',
      },
      {
        titre: 'Deux grandes familles de supports',
        texte: 'Le fonds en euros : en général, le capital versé est garanti par l\'assureur. Les unités de compte (actions, immobilier…) : elles peuvent rapporter plus, mais elles peuvent aussi baisser. Tu peux perdre une partie de l\'argent investi.',
      },
      {
        titre: 'Le temps compte',
        texte: 'La fiscalité devient plus douce après 8 ans de contrat. Il y a souvent des frais (sur les versements, sur la gestion) : ils sont écrits dans le contrat et réduisent ce que tu gagnes.',
      },
    ],
    question: {
      texte: 'Sur une assurance vie, les unités de compte…',
      choix: ['Sont garanties par l\'État', 'Peuvent baisser : on peut perdre de l\'argent', 'Rapportent toujours plus que le fonds en euros'],
      bonne: 1,
      explication: 'Les unités de compte suivent des marchés qui montent et qui descendent : le capital n\'est pas garanti.',
    },
    source: 'AMF, « Assurance vie » ; Banque de France, « Mes questions d\'argent »',
  },
  {
    id: 'pea-bourse',
    titre: 'Le PEA et la Bourse',
    accroche: 'Le risque, le long terme, et pourquoi on ne met pas tout au même endroit',
    icone: 'stats-chart-outline',
    minutes: 3,
    cartes: [
      {
        titre: 'Acheter une action',
        texte: 'C\'est acheter un petit morceau d\'une entreprise. Son prix monte et descend tous les jours. Sur une courte période, on peut perdre beaucoup.',
      },
      {
        titre: 'Le PEA',
        texte: 'Le Plan d\'épargne en actions est une enveloppe pour investir en actions européennes. Après 5 ans, les gains ne sont plus soumis à l\'impôt sur le revenu (les prélèvements sociaux restent dus). Tu peux y mettre jusqu\'à 150 000 €.',
      },
      {
        titre: 'Les trois idées à connaître',
        texte: 'Le risque : on peut perdre une partie de ce qu\'on a investi. Le long terme : plus on garde longtemps, plus les hauts et les bas ont le temps de se compenser, sans aucune garantie. La diversification : ne pas tout mettre sur une seule entreprise.',
      },
      {
        titre: 'Avant même d\'y penser',
        texte: 'On n\'investit en Bourse que de l\'argent dont on n\'aura pas besoin avant longtemps, et après avoir constitué son épargne de précaution.',
      },
    ],
    question: {
      texte: 'Investir en actions, c\'est…',
      choix: ['Sans risque si on choisit une grande entreprise', 'Risqué : on peut perdre une partie de son argent', 'Garanti après 5 ans de PEA'],
      bonne: 1,
      explication: 'Aucune action n\'est sans risque. Les 5 ans du PEA donnent un avantage fiscal, pas une garantie.',
    },
    source: 'AMF, « Le PEA » ; service-public.fr, Plan d\'épargne en actions',
  },
  {
    id: 'arnaques',
    titre: 'Repérer une arnaque au placement',
    accroche: 'Ce que les faux « traders » sur les réseaux ne te disent pas',
    icone: 'warning-outline',
    minutes: 2,
    cartes: [
      {
        titre: 'Le signal n° 1',
        texte: 'Un rendement élevé ET garanti, sans risque. Ça n\'existe pas : plus un placement peut rapporter, plus il peut faire perdre.',
      },
      {
        titre: 'Les autres signaux',
        texte: 'On te presse de décider vite. On te contacte en message privé. On te demande de payer en crypto, par carte cadeau ou vers un compte à l\'étranger. On te promet de « doubler » ta mise.',
      },
      {
        titre: 'Le réflexe qui protège',
        texte: 'Avant de verser un euro, vérifie le nom sur les listes noires de l\'AMF et sur le registre officiel des professionnels autorisés (REGAFI, ORIAS). En cas de doute : Info Escroqueries, 0 805 805 817 (appel gratuit).',
      },
    ],
    question: {
      texte: '« 10 % par mois, garanti, sans risque. » C\'est…',
      choix: ['Une bonne affaire à saisir vite', 'Très probablement une arnaque', 'Normal pour la crypto'],
      bonne: 1,
      explication: 'Rendement élevé + garanti + sans risque : c\'est la signature des arnaques. Vérifie toujours sur les listes de l\'AMF.',
    },
    source: 'AMF, listes noires et alertes ; Info Escroqueries (ministère de l\'Intérieur)',
  },
];

// --- Progression ---------------------------------------------------------

export type LeconsFaites = Record<string, string>; // id → date ISO de fin

/** Lundi (00:00, heure locale) de la semaine qui contient `d`. */
export function debutSemaine(d: Date): Date {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const jour = (x.getDay() + 6) % 7; // lundi = 0
  x.setDate(x.getDate() - jour);
  return x;
}

/**
 * Série en semaines : nombre de semaines consécutives avec au moins une leçon.
 * Une série par semaine plutôt que par jour : une leçon suffit, et on ne
 * culpabilise personne pour un jour raté. La semaine en cours compte si une
 * leçon y est faite ; sinon la série continue tant que la semaine dernière
 * en a une (on a jusqu'à dimanche pour la prolonger).
 */
export function serieSemaines(faites: LeconsFaites, maintenant: Date = new Date()): number {
  const semaines = new Set(
    Object.values(faites).map((iso) => debutSemaine(new Date(iso)).getTime()),
  );
  const unJour = 24 * 3600 * 1000;
  let curseur = debutSemaine(maintenant);
  if (!semaines.has(curseur.getTime())) {
    curseur = debutSemaine(new Date(curseur.getTime() - unJour));
  }
  let serie = 0;
  while (semaines.has(curseur.getTime())) {
    serie += 1;
    curseur = debutSemaine(new Date(curseur.getTime() - unJour));
  }
  return serie;
}

/** La première leçon pas encore faite, dans l'ordre du parcours. */
export function prochaineLecon(faites: LeconsFaites): Lecon | null {
  return LECONS.find((l) => !faites[l.id]) ?? null;
}

// --- La bonne leçon au bon moment ----------------------------------------
// Retour des tests : une série hebdo fait « scolaire », mais on ouvre volontiers
// la leçon sur les agios le jour où on est à découvert. On relie donc les
// leçons à ce qui se passe dans l'app.

/** Démarche de la checklist cochée → leçon qui prolonge le geste. */
export const LECON_PAR_DEMARCHE: Record<string, string> = {
  banque: 'comptes',
  budget: 'precaution',
  'fiche-paie': 'livret-a',
};

const RAISON_PAR_DEMARCHE: Record<string, string> = {
  banque: 'Tu as ouvert ton compte',
  budget: 'Tu as fait ton budget',
  'fiche-paie': 'Tu touches un salaire',
};

export interface LeconDuMoment {
  lecon: Lecon;
  raison: string | null; // null = simplement la suivante du parcours
}

export function leconDuMoment(
  faites: LeconsFaites,
  contexte: { budgetDansLeRouge: boolean; demarchesFaites: string[] },
): LeconDuMoment | null {
  const parId = (id: string) => LECONS.find((l) => l.id === id);
  if (contexte.budgetDansLeRouge && !faites.decouvert) {
    const l = parId('decouvert');
    if (l) return { lecon: l, raison: 'Ton mois est dans le rouge' };
  }
  for (const demarche of Object.keys(LECON_PAR_DEMARCHE)) {
    const id = LECON_PAR_DEMARCHE[demarche];
    if (contexte.demarchesFaites.includes(demarche) && !faites[id]) {
      const l = parId(id);
      if (l) return { lecon: l, raison: RAISON_PAR_DEMARCHE[demarche] };
    }
  }
  const suivante = prochaineLecon(faites);
  return suivante ? { lecon: suivante, raison: null } : null;
}
