import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { RootStackParamList, UserProfile, UserStatus, SchoolType, HousingType } from '../types';
import { saveProfile } from '../utils/storage';
import { colors, fonts, spacing } from '../theme';
import { Champ, Choix, Bouton } from '../components/ui';
import { detectGeo, Commune } from '../data/geoFrance';
import { prendrePreremplissage } from '../utils/preremplissage';

type Props = NativeStackScreenProps<RootStackParamList, 'Onboarding'>;

type Icon = keyof typeof Ionicons.glyphMap;

const STATUS_OPTIONS: { value: UserStatus; label: string; icone: Icon }[] = [
  { value: 'etudiant', label: 'Étudiant·e', icone: 'school-outline' },
  { value: 'apprenti', label: 'Alternant·e', icone: 'construct-outline' },
  { value: 'salarie', label: 'Salarié·e', icone: 'briefcase-outline' },
  { value: 'auto_entrepreneur', label: 'Freelance', icone: 'laptop-outline' },
  { value: 'service_civique', label: 'Service civique', icone: 'people-outline' },
  { value: 'recherche_emploi', label: 'Je cherche', icone: 'search-outline' },
  { value: 'autre', label: 'Autre', icone: 'ellipsis-horizontal' },
];

const HOUSING_OPTIONS: { value: HousingType; label: string; hint: string; icone: Icon }[] = [
  { value: 'futur',   label: 'Je vais emménager bientôt', hint: 'Des choses sont à faire avant de signer', icone: 'key-outline' },
  { value: 'seul',    label: 'Seul·e en appartement', hint: 'APL possible, loyer complet', icone: 'home-outline' },
  { value: 'coloc',   label: 'En colocation',         hint: 'APL sur ta part du loyer', icone: 'people-outline' },
  { value: 'crous',   label: 'Résidence CROUS',        hint: 'Loyer réduit, APL spécifique', icone: 'business-outline' },
  { value: 'parents', label: 'Chez mes parents',     hint: 'Pas d\'APL, bourse quand même possible', icone: 'heart-outline' },
  { value: 'foyer',   label: 'Foyer / hébergement social', hint: 'Aides d\'urgence prioritaires', icone: 'bed-outline' },
];

export default function OnboardingScreen({ navigation }: Props) {
  const [step, setStep] = useState(0);
  // Réponses déjà données dans le simulateur de la landing page : on ne les redemande pas.
  const [pre] = useState(prendrePreremplissage);

  // Étape 0 — identité + statut
  const [firstName, setFirstName] = useState('');
  // L'âge conditionne six aides (CEJ 16-25, Mobili-Jeune < 30, Visale < 31,
  // transports < 26…). Tant qu'il n'était pas demandé, tout le monde était
  // réputé avoir 20 ans : un jeune de 28 ans se voyait proposer des aides
  // auxquelles il n'a pas droit.
  const [age, setAge] = useState('');
  const [status, setStatus] = useState<UserStatus>(pre?.status ?? 'etudiant');

  // Étape 1 — logement + loyer + école + ville
  const [housingType, setHousingType] = useState<HousingType>(pre?.housingType ?? 'seul');
  const [loyer, setLoyer] = useState(pre?.loyer ? String(pre.loyer) : '');
  const [schoolType, setSchoolType] = useState<SchoolType>('public');
  const [villeInput, setVilleInput] = useState('');
  const [detectedGeo, setDetectedGeo] = useState<Commune | null>(null);
  // Beaucoup de jeunes dorment dans une commune et étudient dans une autre.
  // Le découpage administratif ne permet pas de le deviner : on le demande,
  // plutôt que de rattacher d'office à la grande ville voisine — ce qui
  // attribuerait des aides municipales auxquelles ils n'ont pas droit.
  const [etudieAilleurs, setEtudieAilleurs] = useState(false);
  const [villeEtudesInput, setVilleEtudesInput] = useState('');
  const [geoEtudes, setGeoEtudes] = useState<Commune | null>(null);

  // Étape 2 — revenus
  const [salary, setSalary] = useState(pre?.revenu !== undefined ? String(pre.revenu) : '');

  // La question « qu'est-ce qui t'aiderait le plus ? » a été retirée : elle
  // rallongeait l'entrée sans rien changer d'utile, puisque l'Accueil affiche
  // désormais le total des aides et la prochaine étape pour tout le monde.
  const totalSteps = 3;

  const handleVilleChange = (text: string) => {
    setVilleInput(text);
    const result = detectGeo(text);
    setDetectedGeo(result);
  };

  const handleFinish = async () => {
    const profile: UserProfile = {
      firstName: firstName.trim(),
      age: parseInt(age, 10),
      status,
      monthlySalary: parseFloat(salary) || 0,
      expenses: {
        loyer: parseFloat(loyer) || 0,
        abonnements: 0,
        electricite: 0,
        courses: 0,
        transport: 0,
        sorties: 0,
      },
      onboardingComplete: true,
      housingType,
      primaryGoal: 'aides',
      ...(status === 'etudiant' ? { schoolType } : {}),
      ...(detectedGeo ? {
        ville: detectedGeo.ville,
        departement: detectedGeo.departement,
        region: detectedGeo.region,
      } : {}),
      ...(etudieAilleurs && geoEtudes ? {
        villeEtudes: geoEtudes.ville,
        departementEtudes: geoEtudes.departement,
        regionEtudes: geoEtudes.region,
      } : {}),
    };
    await saveProfile(profile);
    // On atterrit sur l'Accueil : c'est lui qui montre le total des aides en grand,
    // puis la première démarche à cocher. La récompense arrive tout de suite.
    const landingIndex = 0;
    navigation.reset({
      index: 0,
      routes: [{
        name: 'Main',
        state: {
          index: landingIndex,
          routes: [
            { name: 'Home' },
            { name: 'Aides' },
            { name: 'MonParcours' },
            { name: 'Apprendre' },
            { name: 'Chat' },
          ],
        },
      }],
    });
  };

  const ageValide = () => {
    const n = parseInt(age, 10);
    return Number.isFinite(n) && n >= 14 && n <= 99;
  };

  const canNext = () => {
    if (step === 0) return firstName.trim().length > 0 && ageValide();
    return true;
  };

  const handleNext = () => {
    if (step < totalSteps - 1) setStep((s) => s + 1);
    else handleFinish();
  };

  const renderStep = () => {
    switch (step) {

      /* ── ÉTAPE 0 : Identité + Statut ── */
      case 0:
        return (
          <View>
            <Text style={styles.titre}>Salut. Tu t'appelles comment ?</Text>
            <Text style={styles.chapeau}>
              Ton prénom et ton âge, c'est tout. L'âge compte : beaucoup d'aides s'arrêtent à 25, 26 ou 30 ans.
            </Text>
            {pre && (
              <Text style={styles.repris} aria-live="polite">
                On a repris tes réponses du simulateur. Tu peux les changer.
              </Text>
            )}
            <View style={styles.duo}>
              <View style={{ flex: 2 }}>
                <Champ
                  etiquette="Prénom"
                  placeholder="Inès"
                  value={firstName}
                  onChangeText={setFirstName}
                  autoFocus
                  aria-label="Ton prénom"
                />
              </View>
              <View style={{ flex: 1 }}>
                <Champ
                  etiquette="Âge"
                  placeholder="20"
                  value={age}
                  onChangeText={(t) => setAge(t.replace(/[^0-9]/g, '').slice(0, 2))}
                  keyboardType="number-pad"
                  inputMode="numeric"
                  aria-label="Ton âge en années"
                />
              </View>
            </View>
            {age.length > 0 && !ageValide() && (
              <Text style={styles.erreur} aria-live="polite">Indique un âge entre 14 et 99 ans.</Text>
            )}

            <Text style={styles.question}>Et en ce moment, tu es…</Text>
            <View style={styles.grille} role="radiogroup">
              {STATUS_OPTIONS.map((s) => {
                const actif = status === s.value;
                return (
                  <TouchableOpacity
                    key={s.value}
                    role="radio"
                    aria-checked={actif}
                    aria-label={s.label}
                    style={[styles.tuile, actif && styles.tuileActive]}
                    onPress={() => setStatus(s.value)}
                    activeOpacity={0.8}
                  >
                    <Ionicons name={s.icone} size={20} color={actif ? colors.white : colors.primaryLight} />
                    <Text style={[styles.tuileTexte, actif && { color: colors.white }]}>{s.label}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Alternance : pas de question sur l'école, mais on dit pourquoi. */}
            {status === 'apprenti' && (
              <View style={styles.note} aria-live="polite">
                <Ionicons name="information-circle-outline" size={18} color={colors.primaryLight} />
                <Text style={styles.noteTexte}>
                  En alternance, tu es salarié·e : pas de bourse CROUS. En échange, ton APL est plus généreuse, et il y a Mobili-Jeune et la prime d'activité.
                </Text>
              </View>
            )}

            {/* École — uniquement pour les étudiants */}
            {status === 'etudiant' && (
              <>
                <Text style={styles.question}>Ton école</Text>
                <Text style={styles.aide}>Elle décide de la bourse CROUS, et de tout ce qui en dépend : complément au mérite, aide à la mobilité, exonération de la CVEC.</Text>
                {([
                  { value: 'public' as SchoolType, label: 'Université, IUT, BTS public', hint: 'Bourse CROUS accessible', icone: 'library-outline' as Icon },
                  { value: 'prive_reconnu' as SchoolType, label: 'Grande école ou privé reconnu', hint: 'À vérifier avec ton école', icone: 'ribbon-outline' as Icon },
                  { value: 'prive_non_reconnu' as SchoolType, label: 'Privé non conventionné', hint: 'Vérifie s\'il est conventionné CROUS', icone: 'help-circle-outline' as Icon },
                ]).map((opt) => (
                  <Choix key={opt.value} titre={opt.label} sous={opt.hint} icone={opt.icone}
                    actif={schoolType === opt.value} onPress={() => setSchoolType(opt.value)} />
                ))}
              </>
            )}
          </View>
        );

      /* ── ÉTAPE 1 : Logement + Ville ── */
      case 1:
        return (
          <View>
            <Text style={styles.titre}>Tu vis où{firstName ? `, ${firstName}` : ''} ?</Text>
            <Text style={styles.chapeau}>C'est ce qui décide de ton APL et des aides logement.</Text>

            {HOUSING_OPTIONS.map((opt) => (
              <Choix key={opt.value} titre={opt.label} sous={opt.hint} icone={opt.icone}
                actif={housingType === opt.value} onPress={() => setHousingType(opt.value)} />
            ))}

            {/* Loyer — réel si déjà logé, visé si emménagement à venir */}
            {housingType !== 'parents' && (
              <>
                <Text style={styles.question}>
                  {housingType === 'futur' ? 'Le loyer que tu vises' : 'Ton loyer'}
                </Text>
                <Text style={styles.aide}>
                  {housingType === 'futur'
                    ? 'Charges comprises, même à peu près. On te dira ce qu\'il te coûtera vraiment, APL déduite.'
                    : 'Charges comprises. Il sert à estimer ton APL et ton reste à vivre.'}
                </Text>
                <View style={styles.montantLigne}>
                  <TextInput
                    style={styles.montantChamp}
                    placeholder="550"
                    aria-label={housingType === 'futur' ? 'Le loyer que tu vises, en euros' : 'Ton loyer mensuel, en euros'}
                    placeholderTextColor={colors.textMuted}
                    keyboardType="numeric"
                    value={loyer}
                    onChangeText={setLoyer}
                  />
                  <Text style={styles.montantUnite}>€ / mois</Text>
                </View>
              </>
            )}

            {/* Ville — optionnelle */}
            <Text style={styles.question}>Ta ville <Text style={styles.facultatif}>facultatif</Text></Text>
            <Text style={styles.aide}>Certaines mairies aident directement les jeunes.</Text>
            <Champ
              placeholder="Lyon, Marseille, 75001…"
              aria-label="Ta ville ou ton code postal"
              value={villeInput}
              onChangeText={handleVilleChange}
            />
            {detectedGeo ? (
              <>
                <View style={styles.geo}>
                  <Ionicons name="location" size={14} color={colors.success} />
                  <Text style={styles.geoTexte}>{detectedGeo.ville} · {detectedGeo.departement} · {detectedGeo.region}</Text>
                </View>
                {/* Neuf communes s'appellent Sainte-Marie : sans cet avertissement,
                    on attribuerait silencieusement le mauvais département, donc les
                    mauvaises aides. */}
                {(detectedGeo.homonymes ?? 1) > 1 && (
                  <Text style={styles.geoAmbigu}>
                    {detectedGeo.homonymes} communes portent ce nom. Si ce n'est pas la tienne, tape plutôt ton code postal.
                  </Text>
                )}
              </>
            ) : (
              villeInput.length >= 3 && (
                <Text style={styles.aide}>Pas trouvée. Pas grave, tu pourras la mettre plus tard.</Text>
              )
            )}

            <TouchableOpacity
              style={styles.case}
              onPress={() => setEtudieAilleurs(!etudieAilleurs)}
              activeOpacity={0.7}
              role="checkbox"
              aria-checked={etudieAilleurs}
              aria-label="J'étudie ou je travaille dans une autre ville"
            >
              <View style={[styles.caseRond, etudieAilleurs && styles.caseRondActif]}>
                {etudieAilleurs && <Ionicons name="checkmark" size={14} color={colors.white} />}
              </View>
              <Text style={styles.caseTexte}>J'étudie ou je travaille dans une autre ville</Text>
            </TouchableOpacity>

            {etudieAilleurs && (
              <View style={{ marginTop: spacing.sm }}>
                <Text style={styles.aide}>Le CROUS et les transports dépendent de là où tu étudies, pas de là où tu dors.</Text>
                <Champ
                  placeholder="Ville de tes études ou de ton travail"
                  value={villeEtudesInput}
                  onChangeText={(v) => { setVilleEtudesInput(v); setGeoEtudes(detectGeo(v)); }}
                  aria-label="Ville de tes études ou de ton travail"
                />
                {geoEtudes ? (
                  <View style={styles.geo}>
                    <Ionicons name="location" size={14} color={colors.success} />
                    <Text style={styles.geoTexte}>{geoEtudes.ville} · {geoEtudes.departement} · {geoEtudes.region}</Text>
                  </View>
                ) : (
                  villeEtudesInput.length >= 3 && <Text style={styles.aide}>Pas trouvée.</Text>
                )}
              </View>
            )}
          </View>
        );

      /* ── ÉTAPE 2 : Revenus ── */
      case 2:
        return (
          <View>
            <Text style={styles.titre}>
              {firstName ? `Dernière chose, ${firstName} : tu gagnes combien ?` : 'Dernière chose : tu gagnes combien ?'}
            </Text>
            <Text style={styles.chapeau}>Par mois. On calcule aussitôt les aides que tu rates peut-être.</Text>

            <View style={styles.grosMontant}>
              <TextInput
                style={styles.grosMontantChamp}
                placeholder="0"
                aria-label="Ton revenu mensuel, en euros"
                placeholderTextColor="#3A3A55"
                keyboardType="numeric"
                value={salary}
                onChangeText={setSalary}
                autoFocus
              />
              <Text style={styles.grosMontantUnite}>€ / mois</Text>
            </View>

            <Text style={[styles.aide, { textAlign: 'center' }]}>
              Bourse, salaire, job, aide de tes parents. Sans l'APL : on l'estime à part.
            </Text>

            <View style={styles.astuce}>
              <Ionicons name="bulb-outline" size={18} color={colors.goldText} />
              <View style={{ flex: 1 }}>
                <Text style={styles.astuceTitre}>
                  {status === 'etudiant' ? 'Pas sûr·e du montant ?' : status === 'apprenti' ? 'Alternant·e au SMIC' : 'Premier emploi'}
                </Text>
                <Text style={styles.astuceTexte}>
                  {status === 'etudiant' ? 'Une estimation suffit. Aucun revenu ? Mets 0, tu pourras le changer.' :
                   status === 'apprenti' ? 'Salaire net ≈ 800 à 1 200 €/mois selon ton niveau. La prime d\'activité peut s\'y ajouter.' :
                   'SMIC net ≈ 1 400 €/mois. Prime d\'activité possible sous 1 800 €.'}
                </Text>
              </View>
            </View>
          </View>
        );

    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* En-tête : retour + les 3 marches de l'inscription. */}
      <View style={styles.entete}>
        {step > 0 ? (
          <TouchableOpacity role="button" aria-label="Retour" style={styles.retour} onPress={() => setStep((s) => s - 1)} hitSlop={10}>
            <Ionicons name="chevron-back" size={20} color={colors.text} />
          </TouchableOpacity>
        ) : <View style={{ width: 38 }} />}
        <View
          style={styles.marches}
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={totalSteps}
          aria-valuenow={step + 1}
          aria-label={`Étape ${step + 1} sur ${totalSteps}`}
        >
          {Array.from({ length: totalSteps }).map((_, i) => (
            <View key={i} style={[styles.marche, { height: 10 + i * 8 }, i < step && styles.marcheFaite, i === step && styles.marcheIci]} />
          ))}
        </View>
        <Text style={styles.compteur}>{step + 1}/{totalSteps}</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        {renderStep()}
      </ScrollView>

      <View style={styles.pied}>
        {step >= 1 && (
          <TouchableOpacity role="button" style={styles.passer} onPress={handleNext} hitSlop={8}>
            <Text style={styles.passerTexte}>Passer</Text>
          </TouchableOpacity>
        )}
        <Bouton
          titre={step < totalSteps - 1 ? 'Continuer' : 'Voir mes aides'}
          ton={step < totalSteps - 1 ? 'violet' : 'or'}
          onPress={handleNext}
          disabled={!canNext()}
          style={{ flex: 1 }}
        />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  entete: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: spacing.lg, paddingTop: Platform.OS === 'web' ? 24 : 60, paddingBottom: 8,
  },
  retour: {
    width: 38, height: 38, borderRadius: 19, backgroundColor: colors.card,
    borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center',
  },
  marches: { flexDirection: 'row', alignItems: 'flex-end', gap: 5, height: 26 },
  marche: { width: 22, borderRadius: 5, backgroundColor: 'rgba(255,255,255,0.08)' },
  marcheFaite: { backgroundColor: '#8B5CF6' },
  marcheIci: { backgroundColor: colors.gold },
  compteur: { width: 38, textAlign: 'right', fontSize: 13, fontWeight: '700', color: colors.textSecondary },

  scroll: { flexGrow: 1, padding: spacing.lg, paddingTop: 20, paddingBottom: 32 },
  titre: { fontFamily: fonts.display, fontSize: 32, lineHeight: 37, color: colors.text, letterSpacing: -0.6 },
  chapeau: { fontSize: 15, color: colors.textSecondary, lineHeight: 22, marginTop: 10, marginBottom: 24 },
  repris: { color: colors.primaryLight, fontSize: 14, lineHeight: 20, marginTop: -12, marginBottom: 20 },
  duo: { flexDirection: 'row', gap: 10 },
  erreur: { fontSize: 13, color: colors.dangerText, marginTop: -6, marginBottom: 6 },
  question: { fontFamily: fonts.displayBold, fontSize: 19, color: colors.text, marginTop: 22, marginBottom: 10 },
  facultatif: { fontFamily: undefined, fontSize: 13, fontWeight: '600', color: colors.textMuted },
  aide: { fontSize: 13, color: colors.textMuted, lineHeight: 19, marginTop: -4, marginBottom: 10 },

  grille: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  note: {
    flexDirection: 'row', gap: 10, marginTop: 12, padding: 14, borderRadius: 18,
    backgroundColor: 'rgba(124,58,237,0.10)', borderWidth: 1, borderColor: 'rgba(139,92,246,0.35)',
  },
  noteTexte: { flex: 1, fontSize: 14, color: colors.text, lineHeight: 20 },
  tuile: {
    flexBasis: '47%', flexGrow: 1, flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: 18,
    paddingVertical: 14, paddingHorizontal: 14,
  },
  tuileActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  tuileTexte: { fontSize: 15, fontWeight: '700', color: colors.text, flexShrink: 1 },

  montantLigne: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card,
    borderWidth: 1, borderColor: colors.border, borderRadius: 16, paddingHorizontal: 16,
  },
  montantChamp: { flex: 1, fontFamily: fonts.displayBold, fontSize: 24, color: colors.text, paddingVertical: 12 },
  montantUnite: { fontSize: 15, fontWeight: '700', color: colors.textSecondary },

  geo: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: -6, marginBottom: 6 },
  geoTexte: { fontSize: 14, color: colors.success, fontWeight: '600' },
  geoAmbigu: { fontSize: 12, color: colors.warning, marginTop: 2, lineHeight: 17 },

  case: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 8, paddingVertical: 8 },
  caseRond: { width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, borderColor: colors.borderLight, alignItems: 'center', justifyContent: 'center' },
  caseRondActif: { backgroundColor: colors.primary, borderColor: colors.primary },
  caseTexte: { flex: 1, fontSize: 15, color: colors.text, lineHeight: 20 },

  grosMontant: { alignItems: 'center', marginVertical: 18 },
  grosMontantChamp: {
    fontFamily: fonts.display, fontSize: 64, color: colors.text, textAlign: 'center',
    minWidth: 160, paddingVertical: 4, letterSpacing: -2,
  },
  grosMontantUnite: { fontFamily: fonts.displayBold, fontSize: 18, color: colors.primaryLight, marginTop: -4 },

  astuce: {
    flexDirection: 'row', gap: 12, marginTop: 24, padding: 16, borderRadius: 20,
    backgroundColor: 'rgba(251,191,36,0.07)', borderWidth: 1, borderColor: 'rgba(251,191,36,0.22)',
  },
  astuceTitre: { fontSize: 14, fontWeight: '700', color: colors.text, marginBottom: 3 },
  astuceTexte: { fontSize: 13, color: colors.textSecondary, lineHeight: 19 },

  pied: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingHorizontal: spacing.lg, paddingTop: 10, paddingBottom: Platform.OS === 'web' ? 18 : 34 },
  passer: { paddingVertical: 14, paddingHorizontal: 6 },
  passerTexte: { color: colors.textSecondary, fontWeight: '700', fontSize: 15 },
});
