# KichtApp — le design, en une page

> À lire **avant** de créer ou de retoucher un écran (humain ou IA).
> Les valeurs vivent dans `src/theme.ts` : ne jamais écrire une couleur ou une taille « en dur » qui existe déjà là.
> Écrans de référence : `HomeScreen`, `AidesScreen`, `ChecklistScreen` (V4.1, déc. 2026).

## 1. La promesse visuelle

KichtApp est une app d'argent et de démarches pour les 18-25 ans qui quittent le foyer.
Genre « Data + moment signature » : **un chiffre héros, une action, beaucoup d'air**.
Ça doit avoir l'air d'une app du top 10 de l'App Store, pas d'un site administratif ni d'une app « faite par une IA ».

## 2. Les 5 règles

1. **Une tâche par écran.** En haut : le chiffre ou l'état. Au milieu : *une* chose à faire, avec *un* bouton. Le reste plus bas, plus discret.
2. **Un seul système.** Une police de titres, un jeu d'icônes, une échelle d'espacements (ci-dessous). Rien d'autre.
3. **Le mouvement raconte quelque chose.** On anime ce qui *monte* (marches, chiffres) et ce qui *tombe* (la pièce). Jamais d'animation décorative. Toujours respecter `AccessibilityInfo.isReduceMotionEnabled()`.
4. **On parle comme un grand frère.** Tutoiement, phrases courtes, verbes d'action. Jamais « éligible » quand on n'est pas sûr : « tu pourrais toucher », « probable », « à vérifier ».
5. **Les états oubliés sont soignés.** Vide, erreur, victoire : chacun a son écran (voir §7).

## 3. Couleurs (`colors`)

| Rôle | Token | Valeur | Usage |
|---|---|---|---|
| Fond | `bg` | `#0A0A0F` | fond de tous les écrans |
| Carte | `card` / `cardLight` | `#14141F` / `#1C1C2E` | cartes, puces, boutons discrets |
| Bordure | `border` | `#2A2A40` | 1 px autour des cartes |
| Violet | `primary` | `#7C3AED` | **fonds** de bouton seulement (contraste 3.2 en texte) |
| Violet texte | `primaryLight` | `#A78BFA` | liens, icônes, texte violet |
| Violet « fait » | — | `#8B5CF6` | marches faites, pastilles cochées |
| Or | `gold` | `#FBBF24` | **l'argent** : la pièce, le bouton « J'ai envoyé ma demande », la marche en cours |
| Texte sur or | `onGold` | `#1A1206` | texte posé sur un bouton or |
| Or texte | `goldText` / `goldBg` | `#FCD34D` / or 14 % | pastille « À demander » |
| Succès | `success` / `successBg` | `#10B981` | « Reçue » uniquement |
| Danger | `dangerText` / `dangerBg` | `#F87171` | budget dans le rouge (texte : toujours `dangerText`) |

**Règle de l'or :** l'or veut dire « de l'argent est en jeu ». Il n'apparaît que là. Une démarche qui ne rapporte rien est violette.

## 4. Typo

- **Titres et chiffres :** Bricolage Grotesque (`fonts.display` 800, `fonts.displayBold` 700), chargée dans `App.tsx`.
- **Texte courant :** police système.

| Élément | Police | Taille |
|---|---|---|
| Chiffre héros (tirelire, total) | `display` | 56-64, letterSpacing -2 ; le « € » en `primaryLight`, plus petit |
| Titre de carte / prochaine marche | `displayBold` | 21-22 |
| Titre de section | `displayBold` | 19 |
| Corps | système 600 | 15 |
| Aide / sous-texte | système | 13-14, `textSecondary` |
| Pastille | système 700 | 12-13 |

## 5. Formes et espacements

- Espacements : `spacing` = 4 / 8 / 16 / 24 / 32. Marge d'écran : 16.
- Rayons : carte principale **24**, ligne de liste **18**, bouton **16**, pastille **999**.
- Cartes : fond `card` + bordure 1 px `border`. La carte de la marche du moment prend une bordure teintée (or 35-40 % si elle rapporte, violet sinon).
- Bouton principal : pleine largeur, `paddingVertical` 14-15, texte 800 taille 16.
- Les jetons `radius` suivent cette échelle (sm 12, md 16, lg 22, xl 28) : un écran qui les utilise est déjà dans la DA.
- **Kit partagé : `src/components/ui.tsx`** (`GrosTitre`, `TitreSection`, `Carte`, `IconeRonde`, `Ligne`, `Groupe`, `Bouton`, `Pastille`, `Choix`, `Champ`, `GrosChiffre`). Un nouvel écran part de là.
- En-tête : fond `bg`, sans trait, titre centré Bricolage 18, retour = rond 38 px. Si l'écran a déjà un grand titre, la barre n'en met pas (`headerTitle: ''`).
- Listes de liens : `ListeGroupee` (icônes toutes violettes, plus d'arc-en-ciel). Bouton d'ajout flottant = pilule violette « + Ajouter » centrée.

## 6. Icônes

- **Ionicons, version `-outline`** (au trait), via `@expo/vector-icons` ou `components/Icone`.
- Icône dans un rond teinté (36-44 px) pour les listes.
- **Zéro emoji** dans l'app et sur le site (un test le vérifie dans `src/`).

## 7. Composants et moments clés

| Composant | Où | Ce qu'il fait |
|---|---|---|
| `IntroMarches` | lancement | 3 marches qui montent, la pièce tombe, « kicht**app** ». Touchable pour passer. |
| Tirelire | Accueil, Aides | **seulement la somme probable** (`decomposerTotal().probable`), jamais le maximum. Le « à vérifier » en petit. Si rien n'est probable : **pas de chiffre en héros**, un titre « Des aides à vérifier » et le montant en lien discret. |
| Pastilles d'état | Aides, Accueil | À demander (or) · À vérifier (gris) · Envoyée (violet) · Reçue (vert) · Peu probable (gris pâle) |
| Barres de marches | Accueil, Escalier | faites = `#8B5CF6`, en cours = or, à venir = blanc 8 % |
| `Victoire` | Accueil + Escalier à 10/10 | marches + pièce qui rebondit + « Tu es installé·e. » + vibration succès. « X € d'aides demandées » (jamais « perçus »). Mois serré → « Prochain défi : ton mois » et le bandeau rouge disparaît. |
| Héros chiffré | Mon mois, Apprendre | un seul gros chiffre Bricolage 64 (reste à vivre, leçons faites), le détail en pilules dessous. Pas de grille de 3 stats. |
| États vides | Aides | « Rien d'évident pour l'instant » / « Tu touches tout ce qu'on a trouvé », avec une action |

## 8. Haptique

- `vibreLeger()` : une marche cochée.
- `vibreSucces()` : une démarche qui rapporte (APL, bourse), et la victoire.
- Rien d'autre ne vibre.

## 9. Avant de livrer un écran

- [ ] Une seule action principale visible sans défiler ?
- [ ] Couleurs et tailles prises dans `theme.ts` ?
- [ ] L'or n'est utilisé que pour l'argent ?
- [ ] Zéro emoji, icônes au trait ?
- [ ] États vide / erreur / victoire prévus ?
- [ ] Animations coupées si « réduire les animations » est activé ?
- [ ] Textes au tutoiement, sans « éligible » quand ce n'est pas sûr ?
