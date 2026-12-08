import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Linking,
} from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { UserProfile, RootStackParamList } from '../types';
import { loadProfile, saveProfile, loadChecklist } from '../utils/storage';
import { simulerAides, AideResult, DERNIERE_MAJ_BAREMES, baremesPerimes, decomposerTotal, formatEuros, rangAide } from '../data/aidesData';
import { MARCHE_DE_L_AIDE } from '../data/marches';
import { Ionicons } from '@expo/vector-icons';
import { getAidesDomicileEtEtudes, AideLocale } from '../data/aidesLocales';
import BoutonSignaler from '../components/BoutonSignaler';
import InscriptionLettre from '../components/InscriptionLettre';
import Icone from '../components/Icone';
import { colors, fonts, radius, spacing } from '../theme';

// Mapping aide nationale ID → guide ID
const AIDE_TO_GUIDE: Record<string, string> = {
  apl: 'demander-apl',
  css: 'css-mutuelle-gratuite',
  visale: 'premier-appart-demarches',
  bourse: 'declaration-impots',
};

/**
 * Écran Aides « V4.1 » (déc. 2026), même logique que l'accueil :
 *   - en grand, seulement la somme probable (jamais le maximum : un gros total
 *     fait croire qu'on l'a déjà) ; le « à vérifier » reste en petit ;
 *   - une seule aide mise en avant, avec un seul bouton ;
 *   - chaque aide porte son état : à demander, à vérifier, envoyée, reçue.
 */

// Extrait le montant principal d'une string "~150 €/mois" → 150
function parseMontant(str?: string): number {
  if (!str) return 0;
  const m = str.match(/(\d+)/);
  return m ? parseInt(m[1]) : 0;
}

// Élision française : "de APL" → "d'APL", "de Bourse" reste "de Bourse"
function deElision(name: string): string {
  const firstChar = name.charAt(0).toUpperCase();
  return ['A', 'E', 'I', 'O', 'U'].includes(firstChar) ? `d'${name}` : `de ${name}`;
}

// Documents courants par aide
const AIDE_DOCS: Record<string, string[]> = {
  apl: ['Bail signé', 'RIB', 'Revenus N-1 (avis d\'imposition ou attestation)'],
  bourse: ['Avis fiscal des parents', 'Certificat de scolarité'],
  prime_activite: ['Bulletins de salaire (3 derniers)', 'RIB', 'Justificatif de domicile'],
  visale: ['Pièce d\'identité', 'Contrat de travail ou convention de stage', 'Bail à signer'],
};

export default function AidesScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [aides, setAides] = useState<AideResult[]>([]);
  const [aidesLocales, setAidesLocales] = useState<(AideLocale & { origine: 'domicile' | 'etudes' })[]>([]);
  const [marchesFaites, setMarchesFaites] = useState<string[]>([]);
  const [vedetteExpanded, setVedetteExpanded] = useState(false);
  const [descOuverte, setDescOuverte] = useState(false);
  const [expandedSecondaryId, setExpandedSecondaryId] = useState<string | null>(null);
  const [showAllAides, setShowAllAides] = useState(false);

  const trier = (results: AideResult[]) => [...results].sort((a, b) =>
    rangAide(a) - rangAide(b) || parseMontant(b.montantEstime) - parseMontant(a.montantEstime));

  useFocusEffect(
    useCallback(() => {
      Promise.all([loadProfile(), loadChecklist()]).then(([p, cl]) => {
        setMarchesFaites((cl ?? []).filter((c) => c.checked).map((c) => c.id));
        if (p) {
          setProfile(p);
          setAides(trier(simulerAides(p)));
          setAidesLocales(
            getAidesDomicileEtEtudes(
              { ville: p.ville, departement: p.departement, region: p.region },
              p.villeEtudes
                ? { ville: p.villeEtudes, departement: p.departementEtudes, region: p.regionEtudes }
                : null,
              p.status,
            ),
          );
        }
      });
    }, [])
  );

  const handleClaim = async (aideId: string) => {
    if (!profile) return;
    const updated = { ...profile, claimedAids: [...(profile.claimedAids ?? []), aideId] };
    await saveProfile(updated);
    setProfile(updated);
    setVedetteExpanded(false);
    setAides(trier(simulerAides(updated)));
  };

  if (!profile) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <Text style={{ color: colors.textMuted, fontSize: 15 }}>Chargement…</Text>
      </View>
    );
  }

  const claimedAids = profile.claimedAids ?? [];
  const actionables = aides
    .filter((a) => a.eligible !== 'non')
    .filter((a) => !claimedAids.includes(a.id));
  const recues = aides.filter((a) => claimedAids.includes(a.id));
  const nonEligible = aides.filter((a) => a.eligible === 'non');
  // Une aide « peu probable » ne doit jamais être présentée comme la bonne nouvelle du jour.
  const vedette = actionables.find((a) => a.certitude !== 'peu-probable');
  const secondaires = actionables.filter((a) => a !== vedette);

  // Le chiffre en grand : la même somme que sur l'accueil.
  const detail = decomposerTotal(aides, claimedAids);
  const sur = detail.probable > 0;
  const montant = detail.probable;

  const shortName = (a: AideResult) => a.name.split(' (')[0];
  const shortVedetteName = vedette ? shortName(vedette) : '';
  const mensuel = (a: AideResult) => (a.montantEstime ?? '').replace(/^~\s*/, '≈ ');

  // L'état de chaque aide, du point de vue de ce que la personne a fait.
  type Etat = { label: string; icone: keyof typeof Ionicons.glyphMap; fond: string; couleur: string };
  const etatDe = (a: AideResult): Etat => {
    if (claimedAids.includes(a.id)) return { label: 'Reçue', icone: 'checkmark', fond: colors.successBg, couleur: colors.success };
    if (MARCHE_DE_L_AIDE[a.id] && marchesFaites.includes(MARCHE_DE_L_AIDE[a.id]))
      return { label: 'Envoyée', icone: 'arrow-forward', fond: 'rgba(124,58,237,0.22)', couleur: '#C4B5FD' };
    if (a.certitude === 'peu-probable') return { label: 'Peu probable', icone: 'remove', fond: 'rgba(120,120,128,0.14)', couleur: colors.textMuted };
    if (a.eligible === 'oui') return { label: 'À demander', icone: 'arrow-down', fond: colors.goldBg, couleur: colors.goldText };
    return { label: 'À vérifier', icone: 'help', fond: 'rgba(255,255,255,0.07)', couleur: colors.textSecondary };
  };
  const Pastille = ({ aide }: { aide: AideResult }) => {
    const e = etatDe(aide);
    return (
      <View style={[styles.pastille, { backgroundColor: e.fond }]}>
        <Ionicons name={e.icone} size={12} color={e.couleur} />
        <Text style={[styles.pastilleTexte, { color: e.couleur }]}>{e.label}</Text>
      </View>
    );
  };

  const localAides = aidesLocales.filter((a) => a.eligibilite !== 'non-eligible');
  const allHiddenCount = nonEligible.length + localAides.length;

  // Fraîcheur des barèmes — affichée pour que l'utilisateur sache sur quoi il s'appuie
  const majFr = new Date(DERNIERE_MAJ_BAREMES).toLocaleDateString('fr-FR', {
    day: 'numeric', month: 'long', year: 'numeric',
  });

  const Etapes = ({ aide }: { aide: AideResult }) => (
    <View style={styles.section}>
      <Text style={styles.sectionLabel}>Comment l'obtenir</Text>
      {aide.commentFaire.map((step, i) => (
        <View key={i} style={styles.etape}>
          <View style={styles.etapeNum}><Text style={styles.etapeNumTexte}>{i + 1}</Text></View>
          <Text style={styles.etapeTexte}>{step}</Text>
        </View>
      ))}
    </View>
  );

  const Liens = ({ aide, fiche }: { aide: AideResult; fiche: string }) => (
    <View style={styles.liens}>
      <TouchableOpacity role="link" style={styles.lienPrincipal} onPress={() => Linking.openURL(aide.lien)} activeOpacity={0.85}>
        <Text style={styles.lienPrincipalTexte}>{aide.lienLabel}</Text>
        <Ionicons name="open-outline" size={15} color={colors.white} />
      </TouchableOpacity>
      {AIDE_TO_GUIDE[aide.id] && (
        <TouchableOpacity role="button" style={styles.lienSecondaire}
          onPress={() => navigation.navigate('GuideDetail', { guideId: AIDE_TO_GUIDE[aide.id] })}>
          <Text style={styles.lienSecondaireTexte}>{fiche}</Text>
        </TouchableOpacity>
      )}
    </View>
  );

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>

      {/* ── Le chiffre : la somme probable, comme sur l'accueil ── */}
      {/* Rien de probable → pas de montant en héros : un gros chiffre incertain
          fait croire qu'on l'a déjà (retour ChatGPT + Gemini, déc. 2026). */}
      {sur ? (
        <View style={styles.tete}>
          <Text style={styles.teteLabel}>Ce que tu peux demander, sur un an</Text>
          <Text style={styles.teteMontant} adjustsFontSizeToFit numberOfLines={1} maxFontSizeMultiplier={1.3}>
            {formatEuros(montant)}<Text style={styles.teteEuro}> €</Text>
          </Text>
          <Text style={styles.teteSous}>
            ≈ {formatEuros(Math.round(montant / 12))} €/mois
            {detail.aVerifier > 0 ? `  ·  + ${formatEuros(detail.aVerifier)} € à vérifier` : ''}
          </Text>
        </View>
      ) : detail.aVerifier > 0 ? (
        <View style={styles.tete}>
          <Text style={styles.teteTitre}>Des aides à vérifier</Text>
          <Text style={styles.teteSous}>
            Jusqu'à {formatEuros(detail.aVerifier)} € par an, mais rien de sûr. Regarde-les une par une.
          </Text>
        </View>
      ) : null}

      {/* ── États vides : rien d'évident, ou tout est déjà reçu ── */}
      {!vedette && secondaires.length === 0 && (
        <View style={styles.vide}>
          <View style={[styles.videRond, recues.length > 0 && { backgroundColor: colors.successBg }]}>
            <Ionicons
              name={recues.length > 0 ? 'checkmark-done-outline' : 'search-outline'}
              size={28}
              color={recues.length > 0 ? colors.success : colors.primaryLight}
            />
          </View>
          <Text style={styles.videTitre}>
            {recues.length > 0 ? 'Tu touches tout ce qu\'on a trouvé.' : 'Rien d\'évident pour l\'instant.'}
          </Text>
          <Text style={styles.videTexte}>
            {recues.length > 0
              ? 'Pense à déclarer tes revenus chaque trimestre à la CAF : c\'est ce qui garde tes aides à jour.'
              : 'Avec ce que tu nous as dit, aucune aide ne ressort. Ça bouge vite : un loyer, un job, une rentrée, et tout change.'}
          </Text>
          <TouchableOpacity role="button" style={styles.videBouton} onPress={() => navigation.navigate('Profile' as any)} activeOpacity={0.85}>
            <Text style={styles.videBoutonTexte}>Mettre à jour ma situation</Text>
          </TouchableOpacity>
          {recues.length === 0 && (
            <TouchableOpacity role="link" style={styles.videLien} onPress={() => Linking.openURL('https://www.mesdroitssociaux.gouv.fr')} hitSlop={8}>
              <Text style={styles.videLienTexte}>Vérifier sur mesdroitssociaux.gouv.fr</Text>
              <Ionicons name="open-outline" size={13} color={colors.primaryLight} />
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* Pas d'aide sûre, mais des pistes : on le dit avant la liste. */}
      {!vedette && secondaires.length > 0 && (
        <View style={styles.pistes}>
          <Ionicons name="compass-outline" size={18} color={colors.primaryLight} />
          <Text style={styles.pistesTexte}>Pas d'aide évidente pour toi, mais ces pistes valent une vérification.</Text>
        </View>
      )}

      {/* ── Une seule aide en avant, un seul bouton ── */}
      {vedette && (
        <View style={[styles.vedette, etatDe(vedette).label === 'À demander' && styles.vedetteOr]}>
          <Text style={styles.surTitre}>Commence par ça</Text>
          <View style={styles.vedetteTop}>
            <View style={styles.rond}><Icone name={vedette.emoji} size={22} color={colors.goldText} /></View>
            <View style={{ flex: 1 }}>
              <Text style={styles.vedetteNom} aria-label={vedette.name}>{shortVedetteName}</Text>
              <View style={styles.vedetteLigne}>
                {vedette.montantEstime && <Text style={styles.vedetteMontant}>{mensuel(vedette)}</Text>}
                <Pastille aide={vedette} />
              </View>
            </View>
          </View>

          {vedetteExpanded && (
            <>
              <Etapes aide={vedette} />
              {AIDE_DOCS[vedette.id] && (
                <View style={styles.section}>
                  <Text style={styles.sectionLabel}>À préparer</Text>
                  <View style={styles.docs}>
                    {AIDE_DOCS[vedette.id].map((doc, i) => (
                      <View key={i} style={styles.doc}>
                        <Ionicons name="document-text-outline" size={13} color={colors.textSecondary} />
                        <Text style={styles.docTexte}>{doc}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              )}
              <Liens aide={vedette} fiche="Fiche pratique" />
              <View style={styles.section}>
                <Text style={styles.sectionLabel}>Bon à savoir</Text>
                <Text style={styles.desc} numberOfLines={descOuverte ? undefined : 3}>{vedette.description}</Text>
                <TouchableOpacity role="button" onPress={() => setDescOuverte(!descOuverte)} hitSlop={8}>
                  <Text style={styles.lireSuite}>{descOuverte ? 'Réduire' : 'Lire la suite'}</Text>
                </TouchableOpacity>
              </View>
            </>
          )}

          <TouchableOpacity
            style={[styles.bouton, etatDe(vedette).label === 'À demander' ? styles.boutonOr : styles.boutonViolet, vedetteExpanded && styles.boutonDiscret]}
            onPress={() => setVedetteExpanded(!vedetteExpanded)}
            activeOpacity={0.85}
            role="button"
            aria-expanded={vedetteExpanded}
            aria-label={`Voir comment obtenir ${vedette.name}`}
          >
            <Text style={[styles.boutonTexte, etatDe(vedette).label === 'À demander' && !vedetteExpanded && { color: colors.onGold }]}>
              {vedetteExpanded ? 'Masquer' : 'Comment l\'obtenir'}
            </Text>
            <Ionicons
              name={vedetteExpanded ? 'chevron-up' : 'chevron-down'}
              size={16}
              color={etatDe(vedette).label === 'À demander' && !vedetteExpanded ? colors.onGold : colors.white}
            />
          </TouchableOpacity>

          <TouchableOpacity role="button" style={styles.dejaLa} onPress={() => handleClaim(vedette.id)} activeOpacity={0.7}>
            <Text style={styles.dejaLaTexte}>Je la touche déjà</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* ── Une question → le Parrain ── */}
      {vedette && (
        <TouchableOpacity role="button"
          style={styles.parrain}
          onPress={async () => {
            await AsyncStorage.setItem(
              '@kichtapp_pending_chat',
              `Je veux m'occuper ${deElision(shortVedetteName)}. Par où je commence concrètement ?`,
            );
            navigation.navigate('Main' as any, { screen: 'Chat' } as any);
          }}
          activeOpacity={0.85}
        >
          <Ionicons name="chatbubble-ellipses-outline" size={18} color={colors.primaryLight} />
          <Text style={styles.parrainTexte}>Une question ? Demande au Parrain</Text>
          <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
        </TouchableOpacity>
      )}

      {/* ── Les autres aides : une ligne chacune ── */}
      {secondaires.length > 0 && (
        <>
          <Text style={styles.titreSection}>{vedette ? 'Tes autres aides' : 'Les pistes'}</Text>
          {secondaires.map((aide) => {
            const isOpen = expandedSecondaryId === aide.id;
            return (
              // Le bouton de signalement est rendu HORS de la carte : imbriqué
              // dans la zone qui déplie, un appui dessus refermait la carte —
              // et le comportement des touchables imbriqués diffère entre le web
              // et le natif, donc autant ne pas en dépendre.
              <View key={aide.id}>
              <TouchableOpacity role="button"
                style={styles.ligne}
                onPress={() => setExpandedSecondaryId(isOpen ? null : aide.id)}
                activeOpacity={0.8}
                aria-expanded={isOpen}
              >
                <View style={styles.ligneTop}>
                  <View style={styles.rondPetit}><Icone name={aide.emoji} size={18} /></View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.ligneNom}>{shortName(aide)}</Text>
                    {aide.montantEstime && <Text style={styles.ligneMontant}>{mensuel(aide)}</Text>}
                  </View>
                  <Pastille aide={aide} />
                  <Ionicons name={isOpen ? 'chevron-up' : 'chevron-down'} size={16} color={colors.textMuted} />
                </View>

                {isOpen && (
                  <View style={styles.deplie}>
                    <Text style={styles.desc}>{aide.description}</Text>
                    <Etapes aide={aide} />
                    <Liens aide={aide} fiche="Fiche" />
                  </View>
                )}
              </TouchableOpacity>
              {isOpen && (
                <BoutonSignaler
                  aide={aide.name}
                  montantAffiche={aide.montantEstime}
                  profile={profile}
                />
              )}
              </View>
            );
          })}
        </>
      )}

      {/* ── Ce qui tombe déjà ── */}
      {recues.length > 0 && (
        <>
          <Text style={styles.titreSection}>Tu les touches déjà</Text>
          {recues.map((aide) => (
            <View key={aide.id} style={styles.ligne}>
              <View style={styles.ligneTop}>
                <View style={styles.rondPetit}><Icone name={aide.emoji} size={18} color={colors.success} /></View>
                <Text style={[styles.ligneNom, { flex: 1 }]}>{shortName(aide)}</Text>
                <Pastille aide={aide} />
              </View>
            </View>
          ))}
        </>
      )}

      {/* ── Tout le reste derrière un toggle ── */}
      {allHiddenCount > 0 && (
        <TouchableOpacity role="button"
          style={styles.showMoreBtn}
          onPress={() => setShowAllAides(!showAllAides)}
          activeOpacity={0.7}
          aria-expanded={showAllAides}
        >
          <Text style={styles.showMoreText}>
            {showAllAides ? 'Réduire' : `Voir toutes les aides (+${allHiddenCount})`}
          </Text>
          <Ionicons name={showAllAides ? 'chevron-up' : 'chevron-down'} size={14} color={colors.textMuted} />
        </TouchableOpacity>
      )}

      {showAllAides && (
        <>
          {/* Aides locales */}
          {localAides.length > 0 && (
            <>
              <Text style={styles.titreSection}>Dans ta ville</Text>
              {localAides.slice(0, 3).map((aide) => (
                <View key={aide.id}>
                <TouchableOpacity role="link"
                  style={styles.ligne}
                  onPress={() => {
                    const url = aide.demarche.startsWith('http') ? aide.demarche : 'https://' + aide.demarche;
                    Linking.openURL(url);
                  }}
                  activeOpacity={0.8}
                >
                  <View style={styles.ligneTop}>
                    <View style={styles.rondPetit}><Icone name={aide.emoji} size={18} /></View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.ligneNom}>{aide.nom}</Text>
                      {/* Sans cette mention, une aide de la ville d'études aurait
                          l'air d'être une aide du domicile — et inversement. */}
                      {aide.origine === 'etudes' && (
                        <Text style={styles.origineEtudes}>Dans ta ville d'études</Text>
                      )}
                      <Text style={styles.ligneMontant}>{aide.montant}</Text>
                      {/* Un montant sans source vérifiée ne doit pas être présenté
                          comme un fait : les tarifs locaux changent chaque année. */}
                      <Text style={aide.verifieLe ? styles.verifOk : styles.verifTodo}>
                        {aide.verifieLe
                          ? `Vérifié le ${new Date(aide.verifieLe).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })}`
                          : 'Montant indicatif, confirme sur le site'}
                      </Text>
                    </View>
                    <Ionicons name="open-outline" size={16} color={colors.textMuted} />
                  </View>
                </TouchableOpacity>
                <BoutonSignaler
                  aide={aide.nom}
                  montantAffiche={aide.montant}
                  verifieLe={aide.verifieLe}
                  profile={profile}
                />
                </View>
              ))}
            </>
          )}

          {/* Non éligibles */}
          {nonEligible.length > 0 && (
            <>
              <Text style={styles.titreSection}>Pas pour toi, pour l'instant</Text>
              {nonEligible.map((aide) => (
                <View key={aide.id} style={[styles.ligne, { opacity: 0.55 }]}>
                  <View style={styles.ligneTop}>
                    <View style={styles.rondPetit}><Icone name={aide.emoji} size={18} color={colors.textMuted} /></View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.ligneNom}>{shortName(aide)}</Text>
                      <Text style={styles.desc} numberOfLines={1}>{aide.description}</Text>
                    </View>
                  </View>
                </View>
              ))}
            </>
          )}
        </>
      )}

      <InscriptionLettre />

      {/* ── Disclaimer + fraîcheur des barèmes ── */}
      <View style={styles.disclaimer}>
        <Text style={styles.disclaimerText}>
          Ce sont des estimations, pas tes droits définitifs : le montant réel dépend aussi de ta ville
          et de ta situation exacte. Le chiffre officiel se calcule sur caf.fr ou mesdroitssociaux.gouv.fr.
        </Text>
        <Text style={[styles.disclaimerText, { marginTop: 6 }]}>
          {baremesPerimes()
            ? `Barèmes vérifiés le ${majFr}. Ils ont plus d'un an et peuvent avoir changé : vérifie sur le site officiel.`
            : `Barèmes vérifiés le ${majFr}.`}
        </Text>
      </View>

    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.md, paddingBottom: 48 },

  // Le chiffre
  tete: { alignItems: 'center', paddingTop: 8, paddingBottom: 22 },
  teteLabel: { fontSize: 14, color: colors.textSecondary, marginBottom: 2 },
  teteMontant: { fontFamily: fonts.display, fontSize: 60, color: colors.text, letterSpacing: -2 },
  teteEuro: { fontFamily: fonts.display, fontSize: 40, color: colors.primaryLight },
  teteSous: { fontSize: 14, color: colors.textSecondary, marginTop: 2, textAlign: 'center', lineHeight: 20 },
  teteTitre: { fontFamily: fonts.display, fontSize: 30, color: colors.text, textAlign: 'center', marginBottom: 4 },

  // La vedette
  vedette: {
    backgroundColor: colors.card, borderRadius: 24, padding: 18,
    borderWidth: 1, borderColor: colors.border, marginBottom: spacing.md,
  },
  vedetteOr: { borderColor: 'rgba(251,191,36,0.35)' },
  surTitre: { fontSize: 13, fontWeight: '700', color: colors.goldText, marginBottom: 12 },
  vedetteTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  rond: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.goldBg, alignItems: 'center', justifyContent: 'center' },
  vedetteNom: { fontFamily: fonts.displayBold, fontSize: 19, color: colors.text },
  vedetteMontant: { fontSize: 15, fontWeight: '700', color: colors.text },
  vedetteLigne: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginTop: 4 },

  pastille: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 999, paddingHorizontal: 9, paddingVertical: 4 },
  pastilleTexte: { fontSize: 12, fontWeight: '700' },

  section: { marginTop: 18 },
  sectionLabel: { fontSize: 13, fontWeight: '700', color: colors.text, marginBottom: 8 },
  etape: { flexDirection: 'row', gap: 10, marginBottom: 8, alignItems: 'flex-start' },
  etapeNum: { width: 22, height: 22, borderRadius: 11, backgroundColor: 'rgba(124,58,237,0.22)', alignItems: 'center', justifyContent: 'center', marginTop: 1 },
  etapeNumTexte: { fontSize: 12, fontWeight: '800', color: '#C4B5FD' },
  etapeTexte: { flex: 1, fontSize: 14, color: colors.textSecondary, lineHeight: 21 },
  docs: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  doc: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: colors.cardLight, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6 },
  docTexte: { fontSize: 12, color: colors.textSecondary },
  desc: { fontSize: 13, color: colors.textMuted, lineHeight: 19 },
  lireSuite: { fontSize: 13, color: colors.primaryLight, fontWeight: '600', marginTop: 4 },

  liens: { gap: spacing.sm, marginTop: 16 },
  lienPrincipal: {
    flexDirection: 'row', gap: 6, justifyContent: 'center', alignItems: 'center',
    backgroundColor: colors.primary, borderRadius: 14, paddingVertical: 12, paddingHorizontal: 12,
  },
  lienPrincipalTexte: { color: colors.white, fontWeight: '700', fontSize: 14 },
  lienSecondaire: {
    justifyContent: 'center', alignItems: 'center', borderRadius: 14, paddingVertical: 12, paddingHorizontal: 16,
    borderWidth: 1, borderColor: colors.border,
  },
  lienSecondaireTexte: { color: colors.text, fontWeight: '600', fontSize: 14 },

  bouton: { marginTop: 18, borderRadius: 16, paddingVertical: 15, flexDirection: 'row', gap: 6, justifyContent: 'center', alignItems: 'center' },
  boutonOr: { backgroundColor: colors.gold },
  boutonViolet: { backgroundColor: colors.primary },
  boutonDiscret: { backgroundColor: colors.cardLight },
  boutonTexte: { color: colors.white, fontWeight: '800', fontSize: 16 },
  dejaLa: { marginTop: 8, alignSelf: 'center', paddingVertical: 8, paddingHorizontal: 16 },
  dejaLaTexte: { fontSize: 13, color: colors.textMuted, fontWeight: '500', textDecorationLine: 'underline' },

  parrain: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: colors.card, borderRadius: 18, borderWidth: 1, borderColor: colors.border,
    paddingVertical: 14, paddingHorizontal: spacing.md,
  },
  parrainTexte: { flex: 1, fontSize: 14, fontWeight: '600', color: colors.text },

  // États vides
  vide: { alignItems: 'center', backgroundColor: colors.card, borderRadius: 24, borderWidth: 1, borderColor: colors.border, padding: 24, marginTop: 8 },
  videRond: { width: 60, height: 60, borderRadius: 30, backgroundColor: 'rgba(124,58,237,0.16)', alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  videTitre: { fontFamily: fonts.displayBold, fontSize: 21, color: colors.text, textAlign: 'center' },
  videTexte: { fontSize: 14, color: colors.textSecondary, textAlign: 'center', lineHeight: 20, marginTop: 8 },
  videBouton: { marginTop: 18, alignSelf: 'stretch', backgroundColor: colors.primary, borderRadius: 16, paddingVertical: 14, alignItems: 'center' },
  videBoutonTexte: { color: colors.white, fontWeight: '800', fontSize: 15 },
  videLien: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 14 },
  videLienTexte: { fontSize: 13, color: colors.primaryLight, fontWeight: '600' },
  pistes: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: 'rgba(124,58,237,0.08)', borderRadius: 16, padding: 14, marginTop: 4 },
  pistesTexte: { flex: 1, fontSize: 14, color: colors.textSecondary, lineHeight: 20 },

  // Listes
  titreSection: { fontFamily: fonts.displayBold, fontSize: 19, color: colors.text, marginTop: 28, marginBottom: 10 },
  ligne: {
    backgroundColor: colors.card, borderRadius: 18, borderWidth: 1, borderColor: colors.border,
    padding: 14, marginBottom: spacing.sm,
  },
  ligneTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  rondPetit: { width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(124,58,237,0.14)', alignItems: 'center', justifyContent: 'center' },
  ligneNom: { fontSize: 15, fontWeight: '700', color: colors.text },
  ligneMontant: { fontSize: 13, color: colors.textSecondary, marginTop: 2 },
  origineEtudes: { fontSize: 11, color: colors.primaryLight, marginTop: 1, marginBottom: 1 },
  verifOk:   { fontSize: 11, color: colors.textMuted, marginTop: 3 },
  verifTodo: { fontSize: 11, color: colors.warning, marginTop: 3, fontWeight: '500' },
  deplie: { marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.border },

  showMoreBtn: { flexDirection: 'row', gap: 6, justifyContent: 'center', alignItems: 'center', paddingVertical: spacing.md, marginTop: spacing.sm },
  showMoreText: { fontSize: 13, color: colors.textMuted, fontWeight: '600' },

  disclaimer: {
    backgroundColor: colors.cardLight, borderRadius: radius.md,
    padding: spacing.sm, marginTop: spacing.lg,
  },
  disclaimerText: { fontSize: 11, color: colors.textMuted, lineHeight: 16, textAlign: 'center' },
});
