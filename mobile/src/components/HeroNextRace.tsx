import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, Text, View } from 'react-native';
import { colors, radii, shadows, spacing, typography } from '@/theme';
import { isoToFlag } from '@/utils/flags';
import { Countdown } from './Countdown';
import type { Race } from '@/api/types';

interface Props {
  race: Race;
}

export function HeroNextRace({ race }: Props) {
  return (
    <View style={styles.wrapper}>
      <LinearGradient
        colors={colors.gradients.hero}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.glow} />

      <View style={styles.tagRow}>
        <Text style={styles.tag}>PRÓXIMO GRAN PREMIO</Text>
        <Text style={styles.round}>Ronda {race.round}</Text>
      </View>

      <Text style={styles.flag}>{isoToFlag(race.circuit.countryCode)}</Text>
      <Text style={styles.name}>{race.name.toUpperCase()}</Text>
      <Text style={styles.circuit}>{race.circuit.name}</Text>
      <Text style={styles.locality}>
        {race.circuit.locality} · {race.circuit.country}
      </Text>

      <View style={styles.countdownBlock}>
        <Text style={styles.countdownLabel}>Faltan</Text>
        <Countdown targetIso={race.raceStartsAt.iso} />
        <Text style={styles.argTime}>{race.raceStartsAt.fullLabel} (Argentina)</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    borderRadius: radii.xl,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
    paddingBottom: spacing.xxl,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
    ...shadows.red,
  },
  glow: {
    position: 'absolute',
    top: -80,
    right: -80,
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: colors.redGlow,
    opacity: 0.6,
  },
  tagRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  tag: {
    ...typography.caption,
    color: colors.red,
    letterSpacing: 2,
  },
  round: {
    ...typography.caption,
    color: colors.textMuted,
  },
  flag: {
    fontSize: 88,
    lineHeight: 96,
    textAlign: 'center',
    marginVertical: spacing.md,
  },
  name: {
    ...typography.display,
    color: colors.text,
    textAlign: 'center',
  },
  circuit: {
    ...typography.h3,
    color: colors.text,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
  locality: {
    ...typography.body,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: 4,
  },
  countdownBlock: {
    marginTop: spacing.xl,
    alignItems: 'center',
    gap: spacing.sm,
  },
  countdownLabel: {
    ...typography.caption,
    color: colors.textMuted,
  },
  argTime: {
    ...typography.body,
    color: colors.text,
    marginTop: spacing.sm,
  },
});
