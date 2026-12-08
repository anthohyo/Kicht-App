import { montantPrimeActivite, plafondRevenusPrimeActivite } from './primeActivite';
import { UserProfile } from '../types';

/**
 * Date de dernière vérification des barèmes.
 * Les montants des aides sociales changent au moins une fois par an (souvent en janvier
 * et en octobre). Cette date est affichée à l'utilisateur : passé 12 mois, l'app doit
 * prévenir que ses estimations peuvent être périmées plutôt que de les présenter
 * comme à jour. Mettre à jour cette constante à CHAQUE révision des montants.
 */
export const DERNIERE_MAJ_BAREMES = '2026-09-17';

/** Vrai si les barèmes n'ont pas été revus depuis plus de 12 mois. */
export function baremesPerimes(aujourdhui: Date = new Date()): boolean {
  const maj = new Date(DERNIERE_MAJ_BAREMES);
  const moisEcoules =
    (aujourdhui.getFullYear() - maj.getFullYear()) * 12 + (aujourdhui.getMonth() - maj.getMonth());
  return moisEcoules >= 12;
}

/**
 * Transforme une estimation ponctuelle en fourchette honnête.
 *
 * Nos formules ne connaissent ni la zone géographique (l'APL varie fortement entre
 * zone 1, 2 et 3) ni la composition exacte du foyer. Afficher "225 €" laisse croire
 * à un calcul officiel ; afficher "170 à 280 €" dit la vérité sur ce qu'on sait.
 */
export function fourchette(
  estimation: number,
  plafond?: number,
  marge = 0.25,
): { min: number; max: number; label: string } {
  const min = Math.max(0, Math.round((estimation * (1 - marge)) / 5) * 5);
  // Le plafond de l'aide est une borne dure : une fourchette qui le dépasse
  // promettrait plus que ce que l'aide peut verser.
  const brut = Math.round((estimation * (1 + marge)) / 5) * 5;
  const max = plafond !== undefined ? Math.min(brut, Math.round(plafond)) : brut;
  return { min: Math.min(min, max), max, label: `${Math.min(min, max)} à ${max} €/mois` };
}

export interface AideResult {
  id: string;
  name: string;
  emoji: string;
  eligible: 'oui' | 'peut-etre' | 'non';
  montantEstime?: string;        // Label affiché (ex: "~250 €/mois")
  montantMensuelMin?: number;    // Pour calcul du total cumulé (borne basse, en €/mois)
  montantMensuelMax?: number;    // Pour calcul du total cumulé (borne haute, en €/mois)
  description: string;
  conditions: string[];
  commentFaire: string[];
  lien: string;
  lienLabel: string;
  /**
   * Nuance l'affichage quand `eligible` ne suffit pas : « probable » remplace
   * le badge « Éligible » (on ne connaît pas tous les critères), « peu-probable »
   * signale une aide qu'on ne doit pas promettre (revenus trop hauts).
   */
  certitude?: 'probable' | 'peu-probable';
}

/**
 * APL : on ne dit jamais « éligible ». La CAF regarde les revenus des 12 derniers
 * mois (recalculés chaque trimestre depuis 2021), la zone, la composition du
 * foyer — on n'a qu'une partie de tout ça.
 * Seuils volontairement prudents pour une personne seule : au-dessus de
 * ~1 500 €/mois, l'APL est faible ou nulle dans la plupart des villes.
 */
export const SEUIL_APL_PROBABLE = 1000;
export const SEUIL_APL_PEU_PROBABLE = 1500;
// Lien vers l'accueil : les adresses profondes de caf.fr changent souvent ; le chemin est donné dans l'étape.
export const LIEN_SIMULATEUR_CAF = 'https://www.caf.fr';
const ETAPE_SIMULATION_CAF =
  'D\'abord, fais la simulation officielle sur caf.fr (Mes services en ligne → Faire une simulation → Le logement) : 5 minutes, et tu sais si tu y as droit et combien.';

/**
 * Salaire d'apprenti : la CAF ne le compte qu'au-delà d'un abattement proche du
 * SMIC annuel. Valeur prudente : SMIC net mensuel (1 144 € = 78 % du SMIC net,
 * donc SMIC net ≈ 1 467 €). Sans ça, un alternant à 1 700 €/mois se voyait
 * annoncer « peu probable » alors que ses ressources retenues sont faibles.
 */
export const ABATTEMENT_APPRENTI_APL = 1467;

export function revenuRetenuAPL(status: string | undefined, salaireMensuel: number): number {
  return status === 'apprenti' ? Math.max(0, salaireMensuel - ABATTEMENT_APPRENTI_APL) : salaireMensuel;
}

const PHRASE_APL_APPRENTI =
  ' Bon à savoir : la CAF ne compte ton salaire d\'apprenti qu\'au-delà d\'environ 1 470 € par mois.';

export type NiveauAPL = 'probable' | 'a-verifier' | 'peu-probable';

export function evaluerAPL(
  revenuMensuel: number,
  loyer: number,
): { niveau: NiveauAPL; f: { min: number; max: number; label: string } | null } {
  if (revenuMensuel >= SEUIL_APL_PEU_PROBABLE) return { niveau: 'peu-probable', f: null };
  const niveau: NiveauAPL = revenuMensuel < SEUIL_APL_PROBABLE ? 'probable' : 'a-verifier';
  if (loyer <= 0) {
    // Sans loyer, on ne donne une fourchette que si les revenus sont bas.
    return { niveau, f: niveau === 'probable' ? { min: 100, max: 300, label: '100 à 300 €/mois' } : null };
  }
  let plafond: number;
  let estimation: number;
  if (revenuMensuel < 500) { plafond = 300; estimation = Math.min(loyer * 0.6, plafond); }
  else if (revenuMensuel < SEUIL_APL_PROBABLE) { plafond = 250; estimation = Math.min(loyer * 0.45, plafond); }
  else { plafond = 150; estimation = Math.min(loyer * 0.2, plafond); }
  return { niveau, f: fourchette(Math.round(estimation), plafond) };
}

/** Champs communs à toutes les fiches APL selon le niveau estimé. */
function champsAPL(niveau: NiveauAPL): Pick<AideResult, 'eligible' | 'certitude'> {
  if (niveau === 'probable') return { eligible: 'oui', certitude: 'probable' };
  if (niveau === 'peu-probable') return { eligible: 'peut-etre', certitude: 'peu-probable' };
  return { eligible: 'peut-etre' };
}

const PHRASE_APL_PEU_PROBABLE =
  'Avec tes revenus, l\'APL sera sans doute faible ou nulle : elle est calculée pour les revenus modestes. ' +
  'Ça vaut quand même 5 minutes de simulation sur caf.fr, surtout si ton loyer est élevé ou si tes revenus ont baissé.';
const PHRASE_APL_A_VERIFIER =
  'Avec tes revenus, l\'APL est possible mais plus faible : seule la simulation de la CAF te donnera le vrai chiffre.';

/** Ordre d'affichage : sûres d'abord, puis à vérifier, puis peu probables, puis non. */
export function rangAide(a: AideResult): number {
  if (a.eligible === 'non') return 3;
  if (a.certitude === 'peu-probable') return 2;
  return a.eligible === 'oui' ? 0 : 1;
}

export function simulerAides(profile: UserProfile): AideResult[] {
  const aides: AideResult[] = [];
  const totalExpenses = Object.values(profile.expenses).reduce((a, b) => a + b, 0);
  const reste = profile.monthlySalary - totalExpenses;

  // --- APL ---
  // Une seule règle pour tous les logements (voir evaluerAPL) : jamais « éligible »,
  // une estimation qui baisse avec les revenus, et toujours la simulation CAF en premier.
  const loyer = profile.expenses.loyer;
  const resteSur = (l: number, f: { min: number; max: number }) =>
    ` Sur un loyer de ${l} €, il te resterait environ ${Math.max(0, l - f.max)} à ${Math.max(0, l - f.min)} € à payer.`;
  const montantsAPL = (f: { min: number; max: number; label: string } | null) => ({
    montantEstime: f ? `~${f.label}` : undefined,
    montantMensuelMin: f ? f.min : undefined,
    montantMensuelMax: f ? f.max : undefined,
  });
  const noteApprenti = profile.status === 'apprenti' && profile.monthlySalary > 0 ? PHRASE_APL_APPRENTI : '';
  const nuanceRevenus = (niveau: NiveauAPL) =>
    (niveau === 'peu-probable' ? ` ${PHRASE_APL_PEU_PROBABLE}` : niveau === 'a-verifier' ? ` ${PHRASE_APL_A_VERIFIER}` : '') + noteApprenti;

  if (profile.housingType === 'futur') {
    // Emménagement à venir : l'APL n'est pas "non", elle est "pas encore".
    // Ce qui compte ici c'est le calendrier — la demande se fait dès le bail signé,
    // et le montant estimé aide à choisir un loyer soutenable AVANT de s'engager.
    const { niveau, f } = evaluerAPL(revenuRetenuAPL(profile.status, profile.monthlySalary), loyer);
    const resteACharge = f && loyer > 0 ? resteSur(loyer, f) : '';
    const debut = niveau === 'probable'
      ? `Tu devrais y avoir droit dès que tu auras un bail à ton nom.${resteACharge}${noteApprenti}`
      : `Elle se demande dès que tu auras un bail à ton nom.${resteACharge}${nuanceRevenus(niveau)}`;

    aides.push({
      id: 'apl',
      name: 'APL (Aide au logement)',
      emoji: 'home-outline',
      ...champsAPL(niveau),
      ...montantsAPL(f),
      description:
        `${debut} ` +
        'La demande se fait le mois de ton emménagement — pas avant, pas après : ' +
        'l\'APL n\'est jamais versée rétroactivement, chaque mois de retard est perdu.',
      conditions: [
        'Avoir un bail à ton nom (ou être colocataire déclaré)',
        'Le logement doit être ta résidence principale',
        'Avoir des revenus modestes (la CAF regarde tes revenus des 12 derniers mois)',
        'Faire la demande le mois de l\'emménagement — aucun rattrapage possible',
        'Le logement doit être conventionné ou décent (la plupart le sont)',
      ],
      commentFaire: [
        'AVANT de chercher : demande ta garantie Visale (caution gratuite d\'Action Logement)',
        ETAPE_SIMULATION_CAF,
        'Crée ton compte sur caf.fr dès maintenant, ça prend 10 minutes',
        'Garde sous la main : pièce d\'identité, RIB, et le bail dès signature',
        'Le mois de l\'emménagement : fais la demande d\'aide au logement sur caf.fr',
        'Compte environ 2 mois avant le premier versement — prévois ta trésorerie',
      ],
      lien: LIEN_SIMULATEUR_CAF,
      lienLabel: 'Simuler mon APL sur caf.fr',
    });
  } else if (profile.housingType === 'parents') {
    aides.push({
      id: 'apl',
      name: 'APL (Aide au logement)',
      emoji: 'home-outline',
      eligible: 'non',
      description: 'Tu habites chez tes parents — l\'APL est réservée aux locataires. En revanche, tu peux toujours toucher la bourse CROUS selon les revenus de tes parents.',
      conditions: ['Être locataire avec un bail à ton nom'],
      commentFaire: ['Fais la demande dès que tu signes un bail'],
      lien: 'https://www.caf.fr',
      lienLabel: 'En savoir plus sur caf.fr',
    });
  } else {
    // Locataire (seul, coloc, foyer, résidence CROUS) — même calcul partout :
    // le loyer d'une résidence CROUS est un vrai loyer.
    const enCrous = profile.housingType === 'crous';
    const { niveau, f } = evaluerAPL(revenuRetenuAPL(profile.status, profile.monthlySalary), loyer);
    const base = enCrous
      ? 'En résidence CROUS, l\'APL fonctionne comme ailleurs.'
      : 'Aide mensuelle pour réduire ton loyer, versée par la CAF.';
    const detail = f && loyer > 0
      ? resteSur(loyer, f)
      : loyer > 0 || niveau !== 'probable'
        ? ''
        : ' Renseigne ton loyer dans ton profil pour affiner l\'estimation.';
    const fin = ' Le montant exact dépend aussi de ta ville et de tes revenus des 12 derniers mois — la simulation de la CAF te donne le vrai chiffre. Elle n\'est pas rétroactive : demande-la dès ton entrée dans le logement.';

    aides.push({
      id: 'apl',
      name: 'APL (Aide au logement)',
      emoji: 'home-outline',
      ...champsAPL(niveau),
      ...montantsAPL(f),
      description: `${base}${detail}${nuanceRevenus(niveau)}${fin}`,
      conditions: [
        'Être locataire (ou colocataire)',
        'Le logement doit être ta résidence principale',
        'Avoir des revenus modestes (la CAF regarde tes revenus des 12 derniers mois)',
        'Avoir un bail à ton nom',
      ],
      commentFaire: [
        ETAPE_SIMULATION_CAF,
        'Crée ton compte sur caf.fr',
        'Va dans "Faire une demande de prestation"',
        'Sélectionne "Aide au logement"',
        'Remplis le formulaire (bail, RIB, revenus)',
        'Délai : environ 2 mois pour le 1er versement',
      ],
      lien: LIEN_SIMULATEUR_CAF,
      lienLabel: 'Simuler mon APL sur caf.fr',
    });
  }

  // --- Restriction APL des étudiants internationaux ---
  // Loi de finances 2026 (art. 67) et décret n° 2026-552 du 27 juin 2026, en
  // vigueur depuis le 1er juillet 2026 : les étudiants de nationalité hors
  // UE/EEE/Suisse non boursiers n'ont plus droit à l'APL. L'app ne demande pas
  // la nationalité — donnée sensible qu'on refuse de collecter — donc on
  // prévient dans la fiche au lieu de trier en silence.
  if (profile.status === 'etudiant') {
    const apl = aides.find((a) => a.id === 'apl' && a.eligible !== 'non');
    if (apl) {
      apl.description +=
        ' Attention si tu n\'as pas la nationalité d\'un pays de l\'Union européenne, de l\'EEE ou de la Suisse : ' +
        'depuis le 1er juillet 2026, l\'APL est réservée aux étudiants boursiers — sauf si tu travailles, ' +
        'es en alternance ou bénéficies d\'une protection internationale. Vérifie ta situation sur caf.fr.';
      apl.conditions = [
        ...apl.conditions,
        'Étudiant·e hors UE/EEE/Suisse : être boursier, en emploi, en alternance ou protégé·e (depuis le 1er juillet 2026)',
      ];
    }
  }

  // --- Bourse CROUS ---
  // L'éligibilité dépend du type d'établissement, pas seulement du statut étudiant.
  // Les écoles privées non conventionnées ne donnent pas accès à la bourse.
  // Ailleurs, on ne peut jamais dire « éligible » : le droit dépend des revenus
  // des PARENTS, que l'app ne demande pas. Donc « à vérifier », jamais « oui ».
  if (profile.status === 'etudiant') {
    const school = profile.schoolType ?? 'inconnu';
    const bourseEligible: AideResult['eligible'] =
      school === 'prive_non_reconnu' ? 'non' : 'peut-etre';

    const parentsNote = profile.housingType === 'parents'
      ? ' Les revenus de tes parents sont pris en compte pour le calcul — ce n\'est pas parce que tu vis chez eux que tu n\'y as pas droit.'
      : '';

    const bourseDesc =
      school === 'prive_non_reconnu'
        ? 'Ton école n\'a pas de convention avec le CROUS. La bourse nationale n\'est pas accessible, mais renseigne-toi sur les aides propres à ton établissement.'
        : school === 'prive_reconnu'
        ? 'Certaines écoles privées reconnues ont une convention CROUS — vérifie auprès de ton école ou directement sur messervices.etudiant.gouv.fr.' + parentsNote
        : 'Aide financière versée sur 10 mois. Le montant dépend uniquement des revenus de tes parents et du nombre d\'enfants à charge — c\'est ce qui décide de ton échelon, de 0 bis à 7. Le dossier (DSE) se remplit normalement entre janvier et mai pour la rentrée suivante ; si tu es hors délai, fais-le quand même, les demandes tardives sont étudiées. Si tu es boursier et que tu as eu la mention Très Bien au bac, un complément au mérite de 900 € par an s\'ajoute.' + parentsNote;

    aides.push({
      id: 'bourse',
      name: 'Bourse CROUS',
      emoji: 'school-outline',
      eligible: bourseEligible,
      // Converti en mensuel (versée sur 10 mois) pour cohérence avec les autres aides
      montantEstime: bourseEligible !== 'non' ? '~120 à 630 €/mois (10 mois)' : undefined,
      montantMensuelMin: bourseEligible !== 'non' ? 120 : undefined,
      montantMensuelMax: bourseEligible !== 'non' ? 630 : undefined,
      description: bourseDesc,
      conditions: bourseEligible === 'non'
        ? [
            'Réservée aux établissements conventionnés avec le CROUS',
            'Ton école privée ne fait pas partie de la liste',
            'Renseigne-toi sur les aides internes à ton école',
          ]
        : [
            'Être inscrit·e dans un établissement d\'enseignement supérieur conventionné',
            'Avoir moins de 28 ans',
            'Revenus des parents sous un certain plafond',
            'Être assidu·e en cours et aux examens',
          ],
      commentFaire: bourseEligible === 'non'
        ? [
            'Consulte le service des bourses de ton école',
            'Renseigne-toi sur les aides régionales (certaines régions financent les étudiants en école privée)',
            'Vérifie l\'éligibilité à la CSS (mutuelle gratuite) et au FAJ',
          ]
        : [
            'D\'abord, simule ta bourse sur le simulateur officiel du CROUS (2 minutes) : il te faut le revenu brut global de tes parents (sur leur avis d\'impôt) et le nombre d\'enfants à charge. Tu sauras si tu y as droit et à quel échelon.',
            'Va sur messervices.etudiant.gouv.fr',
            'Crée ton compte (ou connecte-toi)',
            'Remplis le DSE (Dossier Social Étudiant)',
            'Période : entre janvier et mai',
            'Prépare : avis d\'imposition des parents, relevé de notes',
          ],
      // Tant qu'on ne connaît pas les revenus des parents, la vraie réponse est
      // le simulateur officiel : c'est lui qui dit « oui / non / quel échelon ».
      lien: bourseEligible === 'peut-etre' ? 'https://simulateur.lescrous.fr' : 'https://www.messervices.etudiant.gouv.fr',
      lienLabel: bourseEligible === 'non' ? 'En savoir plus' : bourseEligible === 'peut-etre' ? 'Simuler ma bourse (site officiel)' : 'Faire mon DSE',
    });
  } else {
    aides.push({
      id: 'bourse',
      name: 'Bourse CROUS',
      emoji: 'school-outline',
      eligible: 'non',
      description: 'Réservée aux étudiants. Si tu reprends des études, tu pourras en bénéficier.',
      conditions: ['Être étudiant·e inscrit·e dans le supérieur'],
      commentFaire: ['Change ton statut en "Étudiant" si tu reprends des études'],
      lien: 'https://www.messervices.etudiant.gouv.fr',
      lienLabel: 'En savoir plus',
    });
  }

  // --- Prime d'activité ---
  // Requiert un revenu d'ACTIVITÉ PROFESSIONNELLE réelle.
  // Les indemnités service civique, allocs chômage et bourses CROUS ne comptent PAS.
  {
    // Revenu d'activité minimum pour un étudiant ou apprenti (78 % du SMIC net).
    // 1 144,21 € depuis la revalorisation du SMIC du 1er juin 2026
    // (service-public.gouv.fr/particuliers/vosdroits/F33375, vérifié le 17/09/2026).
    const SEUIL_APPRENTI = 1144;
    const salary = profile.monthlySalary;
    const COMMENT_FAIRE_PRIME = [
      'Va sur caf.fr',
      'Clique "Simuler mes droits"',
      'Remplis le simulateur prime d\'activité',
      'Si éligible, fais ta demande en ligne',
      'Déclare tes revenus chaque trimestre',
    ];
    /**
 * Chiffre de non-recours, affiché UNIQUEMENT quand la personne peut prétendre à
 * l'aide. Sur une aide hors de portée, un tel chiffre ne motive personne : il
 * décrit l'argent que quelqu'un d'autre laisse sur la table.
 * Source : DREES, Études et Résultats n° 1379, 8 juillet 2026 — « Non-recours à
 * la prime d'activité : la moitié des foyers éligibles ne la perçoivent pas fin
 * 2021 » (3,4 millions de foyers sur 6,6 millions éligibles, soit 48 à 52 %).
 */
const NON_RECOURS_PRIME =
  ' La moitié des foyers qui y ont droit ne la demandent pas (DREES, juillet 2026) : ' +
  'quelques minutes de simulation peuvent valoir plusieurs centaines d\'euros sur l\'année.';

const CONDITIONS_PRIME = [
      'Avoir plus de 18 ans',
      'Exercer une activité professionnelle (salarié, apprenti, auto-entrepreneur)',
      `Revenus d'activité jusqu'à environ ${(Math.round(plafondRevenusPrimeActivite() / 10) * 10).toLocaleString('fr-FR')} €/mois (personne seule sans enfant)`,
      'Résider en France de manière stable',
    ];
    const LIEN_PRIME = 'https://www.caf.fr/allocataires/mes-services-en-ligne/faire-une-simulation';

    // Calcul officiel (voir primeActivite.ts). Pas de prime avant 18 ans.
    const calcMontant = (s: number): number => (profile.age >= 18 ? montantPrimeActivite(s) : 0);

    if (profile.status === 'service_civique' || profile.status === 'recherche_emploi') {
      // Ces revenus ne sont pas des revenus d'activité — non éligible
      aides.push({
        id: 'prime-activite',
        name: 'Prime d\'activité',
        emoji: 'cash-outline',
        eligible: 'non',
        description: profile.status === 'recherche_emploi'
          ? 'Les allocations chômage (ARE) ne sont pas des revenus d\'activité. Si tu reprends un emploi, tu pourras y avoir droit selon ton salaire.'
          : 'L\'indemnité de service civique ne compte pas comme revenu d\'activité pour la Prime d\'activité.',
        conditions: CONDITIONS_PRIME,
        commentFaire: ['Reviens vérifier si tu reprends une activité professionnelle'],
        lien: LIEN_PRIME,
        lienLabel: 'En savoir plus',
      });
    } else if (profile.status === 'etudiant') {
      // Étudiant : éligible uniquement si le revenu vient d'un job, pas de la bourse CROUS
      // On ne peut pas savoir avec certitude → peut-être si dans la tranche
      const montant = salary >= SEUIL_APPRENTI ? calcMontant(salary) : 0;
      const inRange = montant > 0;
      aides.push({
        id: 'prime-activite',
        name: 'Prime d\'activité',
        emoji: 'cash-outline',
        eligible: inRange ? 'peut-etre' : 'non',
        montantEstime: montant > 0 ? `~${montant} €/mois` : undefined,
        montantMensuelMin: montant > 0 ? montant : undefined,
        montantMensuelMax: montant > 0 ? montant : undefined,
        description: inRange
          ? 'Si tes revenus viennent d\'un job étudiant (pas de la bourse CROUS), tu pourrais y avoir droit. La bourse seule ne donne pas accès à cette aide.' +
            NON_RECOURS_PRIME
          : 'Accessible uniquement si tu as un job étudiant rapportant plus de 1 144 €/mois. La bourse CROUS ne compte pas comme revenu d\'activité.',
        conditions: [...CONDITIONS_PRIME, 'Pour les étudiants : revenu issu d\'un emploi (> 1 144 €/mois), pas de la bourse'],
        commentFaire: COMMENT_FAIRE_PRIME,
        lien: LIEN_PRIME,
        lienLabel: 'Simuler sur caf.fr',
      });
    } else if (
      profile.status === 'salarie' ||
      profile.status === 'apprenti' ||
      profile.status === 'auto_entrepreneur'
    ) {
      // Travailleurs — éligibilité directe selon le salaire
      const seuilMin = profile.status === 'apprenti' ? SEUIL_APPRENTI : 0;
      const montant = salary > 0 && salary >= seuilMin ? calcMontant(salary) : 0;
      const eligible = montant > 0;
      aides.push({
        id: 'prime-activite',
        name: 'Prime d\'activité',
        emoji: 'cash-outline',
        eligible: eligible ? 'oui' : 'non',
        montantEstime: montant > 0 ? `~${montant} €/mois` : undefined,
        montantMensuelMin: montant > 0 ? montant : undefined,
        montantMensuelMax: montant > 0 ? montant : undefined,
        description: 'Complément de revenus pour les travailleurs à revenus modestes. Versée par la CAF tous les mois.' +
          (eligible ? NON_RECOURS_PRIME : ''),
        conditions: CONDITIONS_PRIME,
        commentFaire: COMMENT_FAIRE_PRIME,
        lien: LIEN_PRIME,
        lienLabel: 'Simuler sur caf.fr',
      });
    } else {
      // Statut 'autre' ou inconnu — on oriente vers le simulateur
      const montant = calcMontant(salary);
      const probablyEligible = montant > 0;
      aides.push({
        id: 'prime-activite',
        name: 'Prime d\'activité',
        emoji: 'cash-outline',
        eligible: probablyEligible ? 'peut-etre' : 'non',
        montantEstime: montant > 0 ? `~${montant} €/mois` : undefined,
        montantMensuelMin: montant > 0 ? montant : undefined,
        montantMensuelMax: montant > 0 ? montant : undefined,
        description: 'Si tu exerces une activité professionnelle (salarié, auto-entrepreneur...), tu pourrais y avoir droit selon tes revenus.',
        conditions: CONDITIONS_PRIME,
        commentFaire: COMMENT_FAIRE_PRIME,
        lien: LIEN_PRIME,
        lienLabel: 'Simuler sur caf.fr',
      });
    }
  }

  // --- CSS (Complémentaire Santé Solidaire) ---
  const cssEligible = profile.monthlySalary < 1000;
  aides.push({
    id: 'css',
    name: 'CSS (Mutuelle gratuite)',
    emoji: 'medkit-outline',
    eligible: cssEligible ? 'oui' : profile.monthlySalary < 1500 ? 'peut-etre' : 'non',
    montantEstime: cssEligible ? 'Gratuit (0 €/mois)' : undefined,
    description: 'Complémentaire santé gratuite ou à moins de 1 €/jour. Couvre ce que la sécu ne rembourse pas.',
    conditions: [
      'Résider en France depuis plus de 3 mois',
      'Revenus sous un plafond (~800 €/mois pour 1 personne pour la gratuite)',
      'Jusqu\'à ~1 100 €/mois pour la version à 1 €/jour',
    ],
    commentFaire: [
      'Va sur ameli.fr > Mon compte',
      'Ou passe par caf.fr si tu es allocataire',
      'Remplis le formulaire de demande CSS',
      'Fournis tes justificatifs de revenus',
      'Réponse sous 2 mois environ',
    ],
    lien: 'https://www.ameli.fr/assure/droits-demarches/difficultes-acces-droits-soins/complementaire-sante-solidaire',
    lienLabel: 'Demander la CSS sur ameli.fr',
  });

  // --- Garantie Visale ---
  if (profile.age < 31) {
    // Chez les parents sans projet de départ, Visale n'est pas actionnable
    // aujourd'hui : la présenter comme « éligible » encombre la liste d'une
    // aide sans usage immédiat. On la garde, mais on la situe dans le temps.
    const chercheUnLogement = profile.housingType !== 'parents';
    aides.push({
      id: 'visale',
      name: 'Garantie Visale',
      emoji: 'shield-checkmark-outline',
      eligible: chercheUnLogement ? 'oui' : 'peut-etre',
      montantEstime: 'Caution gratuite',
      description: chercheUnLogement
        ? 'Caution GRATUITE d\'Action Logement pour ton logement. Remplace le garant parental.'
        : 'À retenir pour le jour où tu chercheras un logement : c\'est une caution gratuite d\'Action Logement qui remplace le garant parental. Elle se demande AVANT les visites — un dossier avec Visale passe devant les autres.',
      conditions: [
        'Avoir entre 18 et 30 ans',
        'Chercher un logement dans le parc privé',
        'Loyer < 1 500 € (ou 1 300 € en Île-de-France)',
      ],
      commentFaire: [
        'Inscris-toi sur visale.fr',
        'Remplis ta demande en ligne (10 min)',
        'Tu reçois un visa certifié',
        'Transmets-le à ton futur propriétaire',
        'C\'est GRATUIT et accepté par la majorité des proprios',
      ],
      lien: 'https://www.visale.fr',
      lienLabel: 'S\'inscrire sur Visale.fr',
    });
  }

  // --- Avance Loca-Pass ---
  // Le dépôt de garantie est le vrai mur d'un premier emménagement : un ou deux
  // mois de loyer à sortir d'un coup, avant même le premier salaire. Cette avance
  // est un prêt à 0 %, mais elle exige un lien à l'emploi — y compris un stage
  // rémunéré ou une alternance, ce que beaucoup de jeunes ignorent.
  if (profile.age < 30 && profile.housingType !== 'parents') {
    const enEmploi = ['salarie', 'apprenti', 'auto_entrepreneur', 'service_civique'].includes(profile.status);
    aides.push({
      id: 'loca-pass',
      name: 'Avance Loca-Pass',
      emoji: 'key-outline',
      eligible: enEmploi ? 'oui' : 'peut-etre',
      montantEstime: "jusqu'à 1 200 €",
      description:
        'Action Logement avance ton dépôt de garantie, jusqu\'à 1 200 €. C\'est un prêt à 0 % : ' +
        'aucun intérêt, aucun frais de dossier, remboursable sur 25 mois maximum avec 3 mois de ' +
        'différé et des mensualités à partir de 20 €. ' +
        (enEmploi
          ? 'Ta situation professionnelle y donne accès.'
          : 'Attention : il faut un lien à l\'emploi. Un stage rémunéré, une alternance ou un CDD comptent — un statut purement étudiant, non.'),
      conditions: [
        'Avoir moins de 30 ans',
        'Être en emploi : CDI, CDD, intérim, apprentissage ou stage rémunéré',
        'Demander AVANT la remise des clés, et au plus tard 2 mois après la signature du bail',
        'Le logement doit devenir ta résidence principale',
      ],
      commentFaire: [
        'Fais ta demande sur actionlogement.fr, avant de récupérer les clés',
        'Prépare ton bail, ta pièce d\'identité et ton justificatif d\'emploi',
        'Le versement se fait au bailleur ou à toi selon les cas',
        'Le remboursement démarre 3 mois après — le temps de te retourner',
        'Cumulable avec la garantie Visale : l\'une couvre la caution, l\'autre le garant',
      ],
      lien: 'https://www.actionlogement.fr',
      lienLabel: 'Demander sur actionlogement.fr',
    });
  }

  // --- Contrat d'Engagement Jeune ---
  // Le dispositif le plus puissant pour un jeune sans emploi ni formation, et
  // le plus méconnu : il ne se demande pas en ligne mais en mission locale.
  // Placé avant les autres pour un profil sans ressources : c'est sa priorité.
  if (profile.age >= 16 && profile.age <= 25 &&
      ['recherche_emploi', 'autre'].includes(profile.status) &&
      profile.monthlySalary < 300) {
    aides.push({
      id: 'cej',
      name: 'Contrat d\'Engagement Jeune',
      emoji: 'people-outline',
      eligible: 'oui',
      montantEstime: "jusqu'à 566 €/mois",
      montantMensuelMin: 340,
      montantMensuelMax: 566,
      description:
        'Un accompagnement intensif de 15 à 20 h par semaine avec un conseiller dédié, pendant 6 à 18 mois, ' +
        'ET une allocation mensuelle. Jusqu\'à 566,17 €/mois si ton foyer fiscal n\'est pas imposable, ' +
        '339,70 € s\'il l\'est dans la première tranche. L\'allocation n\'est pas imposable, et tu peux la ' +
        'cumuler avec jusqu\'à 300 € nets de revenus d\'activité par mois. C\'est le dispositif le plus ' +
        'important pour toi aujourd\'hui — et il ne se demande pas en ligne.',
      conditions: [
        'Avoir entre 16 et 25 ans (29 ans en situation de handicap)',
        'Être sans emploi, sans études et sans formation',
        'S\'engager sur 15 à 20 h d\'activité par semaine — ce n\'est pas une aide passive',
        'Le montant dépend du caractère imposable de ton foyer fiscal',
      ],
      commentFaire: [
        'Prends rendez-vous avec ta mission locale — c\'est le point d\'entrée principal',
        'Si tu es inscrit à France Travail, ton conseiller peut aussi te le proposer',
        'Tu peux amorcer la démarche sur 1jeune1solution.gouv.fr',
        'Apporte pièce d\'identité, RIB et l\'avis d\'imposition de ton foyer',
        'Le contrat démarre après un premier entretien de diagnostic',
      ],
      lien: 'https://www.1jeune1solution.gouv.fr',
      lienLabel: 'Trouver ma mission locale',
    });
  }

  // --- Mobili-Jeune (alternants) ---
  // Subvention, pas un prêt : elle ne se rembourse pas. C'est l'aide la plus
  // rentable d'un alternant, et la fenêtre de demande est étroite — 3 mois avant
  // le contrat, 6 mois après, pas au-delà.
  if (profile.status === 'apprenti' && profile.age < 30 && profile.housingType !== 'parents') {
    const loyerM = profile.expenses.loyer;
    // 120 % du SMIC brut mensuel. SMIC à 1 867,02 € depuis le 1er juin 2026
    // (service-public.gouv.fr/particuliers/vosdroits/F2300, vérifié le 17/09/2026).
    // À recalculer à chaque revalorisation du SMIC.
    const plafondSmic = 2240;
    aides.push({
      id: 'mobili-jeune',
      name: 'Mobili-Jeune',
      emoji: 'home-outline',
      eligible: profile.monthlySalary <= plafondSmic ? 'oui' : 'non',
      montantEstime: "jusqu'à 100 €/mois",
      montantMensuelMin: 10,
      montantMensuelMax: 100,
      description:
        'Action Logement prend en charge une partie de ton loyer pendant ton alternance : de 10 à 100 € ' +
        'par mois, dans la limite de 1 100 €. C\'est une SUBVENTION, pas un prêt — tu ne rembourses rien. ' +
        'Et elle se cumule avec l\'APL, la garantie Visale et l\'avance Loca-Pass.' +
        (loyerM > 0 ? ` Sur ton loyer de ${loyerM} €, ça peut représenter jusqu'à 1 200 € sur l'année.` : ''),
      conditions: [
        'Être en contrat d\'apprentissage ou de professionnalisation',
        'Avoir moins de 30 ans au dépôt de la demande',
        'Entreprise du secteur privé non agricole',
        `Salaire brut mensuel ≤ 120 % du SMIC (${plafondSmic} € au 1er janvier 2026)`,
        'Ne pas avoir déjà un dossier Mobili-Jeune en cours',
      ],
      commentFaire: [
        'Fais ta demande sur actionlogement.fr',
        'Fenêtre stricte : au plus tôt 3 mois avant ton contrat, au plus tard 6 mois après son début',
        'Prépare ton contrat d\'alternance, ton bail et un RIB',
        'Passé les 6 mois, c\'est définitivement perdu pour ce contrat — ne traîne pas',
      ],
      lien: 'https://www.actionlogement.fr',
      lienLabel: 'Demander Mobili-Jeune',
    });
  }

  // --- Aide au permis ---
  if (profile.age >= 18 && profile.age <= 25) {
    aides.push({
      id: 'permis',
      name: 'Aide au permis de conduire',
      emoji: 'car-outline',
      eligible: 'peut-etre',
      montantEstime: 'Selon les dispositifs',
      // L'aide nationale de 500 € aux apprentis a été supprimée par la loi de
      // finances 2026 (publiée au JO le 20 février 2026). L'afficher encore
      // enverrait des alternants réclamer un droit qui n'existe plus.
      description:
        'Attention, l\'aide nationale de 500 € pour les apprentis a été SUPPRIMÉE en février 2026. ' +
        'Il reste d\'autres leviers, mais aucun n\'est automatique : il faut les demander un par un.',
      conditions: [
        'Permis à 1 €/jour : prêt à taux zéro pour les 15-25 ans, remboursé 30 €/mois',
        'France Travail : aide possible si le permis conditionne une embauche',
        'Ta région ou ton département : beaucoup ont maintenu une aide propre',
        'Apprenti : ton OPCO de branche peut avoir un fonds de solidarité (BTP, commerce, santé…)',
        'CPF : mobilisable pour le permis, dans la limite de 900 € depuis 2026',
      ],
      commentFaire: [
        'Commence par ta région : c\'est là que subsistent les aides les plus généreuses',
        'Permis à 1 €/jour : demande directement à une auto-école partenaire',
        'En apprentissage ? Interroge ton CFA sur le fonds de ton OPCO',
        'Inscrit à France Travail ? Parles-en à ton conseiller avant de t\'engager',
        'Vérifie le cumul possible sur 1jeune1solution.gouv.fr',
      ],
      lien: 'https://www.1jeune1solution.gouv.fr',
      lienLabel: 'Voir sur 1jeune1solution.gouv.fr',
    });
  }

  // --- ACRE (auto-entrepreneurs) ---
  // Ce n'est pas une aide versée mais des cotisations non payées — donc de
  // l'argent gardé. Deux changements de 2026 la rendent piégeuse : elle n'est
  // plus automatique, et le taux a été divisé par deux au 1er juillet.
  if (profile.status === 'auto_entrepreneur') {
    const moins26 = profile.age < 26;
    aides.push({
      id: 'acre',
      name: 'ACRE — exonération de cotisations',
      emoji: 'trending-down-outline',
      eligible: moins26 ? 'oui' : 'peut-etre',
      montantEstime: '25 % de cotisations en moins',
      description:
        'L\'ACRE allège tes cotisations sociales en début d\'activité : 25 % d\'exonération pour une ' +
        'micro-entreprise créée depuis le 1er juillet 2026 (50 % avant cette date), jusqu\'à la fin du ' +
        '3e trimestre civil qui suit ton démarrage. ' +
        (moins26
          ? 'Avoir moins de 26 ans y donne directement droit.'
          : 'Depuis janvier 2026 elle est réservée à certains profils — les moins de 26 ans notamment. Au-delà, vérifie si tu entres dans un autre cas (demandeur d\'emploi indemnisé, bénéficiaire du RSA, création en quartier prioritaire).') +
        ' Attention : elle n\'est PLUS attribuée automatiquement.',
      conditions: [
        'Créer ou reprendre une activité',
        'Avoir moins de 26 ans, ou relever d\'un autre cas d\'éligibilité',
        'Déposer la demande dans les 60 JOURS suivant le début d\'activité',
        'CSG-CRDS, retraite complémentaire et formation professionnelle restent dues',
      ],
      commentFaire: [
        'Fais la demande sur urssaf.fr — le formulaire est court',
        'Ne dépasse pas 60 jours après le début d\'activité : au-delà, c\'est perdu',
        'Depuis le 1er janvier 2026, plus aucune attribution automatique : sans demande, rien',
        'Garde l\'accusé de réception, il te servira en cas de contrôle',
      ],
      lien: 'https://www.urssaf.fr',
      lienLabel: 'Demander l\'ACRE sur urssaf.fr',
    });
  }

  // --- Majoration service civique ---
  // L'indemnité de base est versée d'office ; la majoration, non. Elle se
  // demande, et beaucoup de volontaires boursiers l'ignorent.
  if (profile.status === 'service_civique') {
    aides.push({
      id: 'majoration-service-civique',
      name: 'Majoration de ton indemnité',
      emoji: 'add-circle-outline',
      eligible: 'peut-etre',
      montantEstime: '+116 €/mois',
      montantMensuelMin: 116,
      montantMensuelMax: 116,
      description:
        'Ton indemnité de base est de 619,83 € nets par mois. Une majoration de 116,18 € nets s\'ajoute ' +
        'si tu es boursier de l\'enseignement supérieur à l\'échelon 5, 6 ou 7, bénéficiaire du RSA ' +
        '(ou rattaché à un foyer qui l\'est), ou titulaire de l\'AAH — soit environ 736 € au total. ' +
        'Elle n\'est pas versée d\'office : il faut la demander et fournir le justificatif. ' +
        'Bon à savoir : cette indemnité n\'est pas imposable et n\'a pas à être déclarée à la CAF, ' +
        'donc elle ne réduit pas ton APL.',
      conditions: [
        'Être boursier de l\'enseignement supérieur échelon 5, 6 ou 7',
        'ou bénéficiaire du RSA, ou rattaché à un foyer bénéficiaire',
        'ou titulaire de l\'AAH',
      ],
      commentFaire: [
        'Signale ta situation à ton organisme d\'accueil dès le début de mission',
        'Fournis ta notification de bourse, ton attestation RSA ou AAH',
        'Vérifie ensuite que la majoration apparaît bien sur ton versement',
      ],
      lien: 'https://www.service-civique.gouv.fr',
      lienLabel: 'En savoir plus sur service-civique.gouv.fr',
    });
  }

  // --- Aide au transport ---
  const aUnEmployeur = ['salarie', 'apprenti'].includes(profile.status);
  aides.push({
    id: 'transport',
    // Le remboursement à 50 % est une obligation de l'EMPLOYEUR. L'annoncer à
    // quelqu'un qui n'en a pas était du bruit trompeur : il n'a personne à qui
    // réclamer. Le message se scinde donc selon qu'il y a un employeur ou non.
    name: aUnEmployeur ? 'Remboursement transport par ton employeur' : 'Tarifs jeunes sur les transports',
    emoji: 'bus-outline',
    eligible: aUnEmployeur ? 'oui' : 'peut-etre',
    montantEstime: aUnEmployeur ? '50 % de ton abonnement' : 'Selon ta ville',
    description: aUnEmployeur
      ? 'Ton employeur DOIT te rembourser au moins 50 % de ton abonnement de transport en commun — c\'est une obligation légale, pas un geste commercial. Beaucoup de jeunes ne le demandent jamais. En stage ou en alternance aussi.'
      : 'Sans employeur, le remboursement à 50 % ne s\'applique pas. En revanche presque tous les réseaux ont un tarif jeune ou étudiant, parfois calculé sur le quotient familial — et quelques villes sont carrément gratuites. Regarde la section « aides dans ta ville » juste en dessous.',
    conditions: aUnEmployeur
      ? [
          'Avoir un abonnement de transport en commun pour aller travailler',
          'Le remboursement est de 50 % minimum, y compris en stage ou en alternance',
          'Il apparaît sur ta fiche de paie — vérifie qu\'il y est',
        ]
      : [
          'Tarif jeune ou étudiant selon le réseau de ta ville',
          'La plupart des tarifs jeunes s\'arrêtent à 25 ou 26 ans : vérifie la limite d\'âge de ton réseau',
          'Certains réseaux appliquent le quotient familial : l\'écart peut être important',
          'Quelques métropoles sont gratuites pour leurs habitants',
        ],
    commentFaire: aUnEmployeur
      ? [
          'Donne ton justificatif d\'abonnement au service RH ou à ton employeur',
          'Le remboursement est rétroactif sur l\'année en cours si tu ne l\'as jamais demandé',
          'Vérifie ensuite la ligne sur ta fiche de paie',
        ]
      : [
          'Regarde les aides de ta ville dans la section ci-dessous',
          'Fais calculer ton quotient familial avant de souscrire — beaucoup paient le tarif haut pour rien',
          'Si tu es boursier, signale-le : plusieurs réseaux appliquent une réduction supplémentaire',
        ],
    lien: 'https://www.1jeune1solution.gouv.fr',
    lienLabel: 'Voir les aides transport',
  });

  return aides;
}


/**
 * Borne haute de ce qu'on peut toucher en un an, aides déjà obtenues exclues.
 * La bourse est versée sur 10 mois, les autres aides sur 12.
 */
export function totalAnnuelMax(aides: AideResult[], dejaObtenues: string[] = []): number {
  return aides
    .filter((a) => a.eligible !== 'non' && !dejaObtenues.includes(a.id))
    .reduce((sum, a) => sum + (a.montantMensuelMax ?? 0) * (a.id === 'bourse' ? 10 : 12), 0);
}

/**
 * Ce qui compose le total affiché sur l'Accueil. Un « 9 300 € » nu paraît trop
 * beau pour être vrai (retour des tests) : on montre la part probable, la part
 * à vérifier et l'aide qui pèse le plus, pour que le chiffre se justifie seul.
 */
export interface DecompositionTotal {
  probable: number;   // aides « oui », en €/an (borne haute)
  aVerifier: number;  // aides « peut-être », en €/an (borne haute)
  principale: { nom: string; min: number; max: number } | null; // en €/mois
}

export function decomposerTotal(aides: AideResult[], dejaObtenues: string[] = []): DecompositionTotal {
  const retenues = aides.filter((a) => a.eligible !== 'non' && !dejaObtenues.includes(a.id) && (a.montantMensuelMax ?? 0) > 0);
  const annuel = (a: AideResult) => (a.montantMensuelMax ?? 0) * (a.id === 'bourse' ? 10 : 12);
  let principale: DecompositionTotal['principale'] = null;
  let meilleur = 0;
  for (const a of retenues) {
    if (annuel(a) > meilleur) {
      meilleur = annuel(a);
      principale = { nom: a.name, min: a.montantMensuelMin ?? a.montantMensuelMax ?? 0, max: a.montantMensuelMax ?? 0 };
    }
  }
  return {
    probable: retenues.filter((a) => a.eligible === 'oui').reduce((s, a) => s + annuel(a), 0),
    aVerifier: retenues.filter((a) => a.eligible === 'peut-etre').reduce((s, a) => s + annuel(a), 0),
    principale,
  };
}

/** 9900 → « 9 900 » (espace fine insécable, comme en français). */
export function formatEuros(n: number): string {
  return String(Math.round(n / 10) * 10).replace(/\B(?=(\d{3})+(?!\d))/g, '\u202f');
}
