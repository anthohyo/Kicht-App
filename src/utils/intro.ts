/**
 * L'intro des marches se joue une fois par lancement, par-dessus toute l'app
 * (TabNavigator). L'Accueil attend sa fin pour faire défiler le chiffre.
 */
let finie = false;
const abonnes = new Set<() => void>();

export const introFinie = () => finie;

export function terminerIntro(): void {
  finie = true;
  abonnes.forEach((f) => f());
}

export function surFinIntro(f: () => void): () => void {
  abonnes.add(f);
  return () => { abonnes.delete(f); };
}
