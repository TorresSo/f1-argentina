import { StyleSheet, Text, View } from 'react-native';
import { colors, radii, spacing, typography } from '@/theme';
import { useCountdown } from '@/hooks/useCountdown';

interface Props {
  targetIso: string;
  label?: string;
  variant?: 'red' | 'warning' | 'muted';
}

/**
 * Cuenta regresiva compacta tipo chip: para mostrar "cierra en HH:MM:SS".
 */
export function CountdownChip({ targetIso, label = 'Cierra en', variant = 'red' }: Props) {
  const c = useCountdown(targetIso);
  if (!c) return null;

  if (c.isPast) {
    return (
      <View style={[styles.chip, styles.lockedChip]}>
        <Text style={styles.lockedText}>🔒 Cerrado</Text>
      </View>
    );
  }

  const showDays = c.days > 0;
  const time = showDays
    ? `${c.days}d ${pad(c.hours)}:${pad(c.minutes)}:${pad(c.seconds)}`
    : `${pad(c.hours)}:${pad(c.minutes)}:${pad(c.seconds)}`;

  return (
    <View style={[styles.chip, variantStyle(variant)]}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.time}>{time}</Text>
    </View>
  );
}

function pad(n: number) { return n.toString().padStart(2, '0'); }
function variantStyle(v: 'red' | 'warning' | 'muted') {
  if (v === 'warning') return { backgroundColor: '#3a2a00', borderColor: colors.warning };
  if (v === 'muted') return { backgroundColor: colors.surfaceElevated, borderColor: colors.border };
  return { backgroundColor: '#3a0608', borderColor: colors.red };
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.pill,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  lockedChip: {
    backgroundColor: colors.surfaceElevated,
    borderColor: colors.borderStrong,
  },
  lockedText: {
    ...typography.caption,
    color: colors.textMuted,
  },
  label: {
    ...typography.caption,
    color: colors.text,
    opacity: 0.8,
  },
  time: {
    ...typography.mono,
    color: colors.text,
    fontSize: 16,
  },
});
