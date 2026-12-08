import React from 'react';
import { StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme';

type Props = { name?: string; size?: number; color?: string; style?: any };

/** Icône au trait. Ignore les noms inconnus (ex. anciens emojis déjà stockés). */
export default function Icone({ name, size, color, style }: Props) {
  if (!name || !(name in Ionicons.glyphMap)) return null;
  const flat = StyleSheet.flatten(style) || {};
  const taille = size ?? (typeof flat.fontSize === 'number' ? Math.min(flat.fontSize, 40) : 22);
  return (
    <Ionicons
      name={name as keyof typeof Ionicons.glyphMap}
      size={taille}
      color={color ?? colors.primaryLight}
      style={[flat, { fontSize: undefined, lineHeight: undefined }]}
      aria-hidden
    />
  );
}
