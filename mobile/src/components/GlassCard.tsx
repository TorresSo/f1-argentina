import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { ReactNode } from 'react';
import { Platform, StyleSheet, View, ViewProps } from 'react-native';
import { colors, radii, shadows } from '@/theme';

interface Props extends ViewProps {
  children: ReactNode;
  intensity?: number;
  glow?: boolean;
}

/**
 * Tarjeta con glassmorphism: blur + gradiente sutil + borde brillante.
 * En Android el BlurView puede no funcionar; usamos fallback con surfaceGlass.
 */
export function GlassCard({ children, style, intensity = 30, glow = false, ...rest }: Props) {
  return (
    <View style={[styles.wrapper, glow && shadows.red, !glow && shadows.card, style]} {...rest}>
      {Platform.OS === 'ios' ? (
        <BlurView intensity={intensity} tint="dark" style={StyleSheet.absoluteFill} />
      ) : (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.surfaceGlass }]} />
      )}
      <LinearGradient
        colors={colors.gradients.glass}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.content}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    borderRadius: radii.lg,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.borderStrong,
    backgroundColor: 'transparent',
  },
  content: {
    padding: 16,
  },
});
