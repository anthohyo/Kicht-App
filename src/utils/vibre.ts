import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';

/**
 * Retours au toucher. Léger quand on coche, net quand l'argent arrive.
 * Sur le web il n'y a pas de moteur de vibration : on ne fait rien.
 */
const actif = Platform.OS !== 'web';

export function vibreLeger(): void {
  if (actif) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
}

export function vibreSucces(): void {
  if (actif) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
}
