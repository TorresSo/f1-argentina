import { StyleSheet, Text, View } from 'react-native';
import { colors, spacing, typography } from '@/theme';
import { useCountdown } from '@/hooks/useCountdown';

interface Props {
  targetIso: string;
  compact?: boolean;
}

function Cell({ value, label }: { value: number; label: string }) {
  return (
    <View style={styles.cell}>
      <Text style={styles.value}>{value.toString().padStart(2, '0')}</Text>
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

export function Countdown({ targetIso, compact = false }: Props) {
  const c = useCountdown(targetIso);
  if (!c) return null;

  if (c.isPast) {
    return (
      <View style={styles.liveBadge}>
        <View style={styles.liveDot} />
        <Text style={styles.liveText}>EN VIVO</Text>
      </View>
    );
  }

  return (
    <View style={[styles.row, compact && styles.rowCompact]}>
      <Cell value={c.days} label="días" />
      <Text style={styles.sep}>:</Text>
      <Cell value={c.hours} label="hs" />
      <Text style={styles.sep}>:</Text>
      <Cell value={c.minutes} label="min" />
      <Text style={styles.sep}>:</Text>
      <Cell value={c.seconds} label="seg" />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  rowCompact: {
    gap: spacing.xs,
  },
  cell: {
    alignItems: 'center',
    minWidth: 56,
  },
  value: {
    ...typography.mono,
    fontSize: 36,
    color: colors.text,
    fontWeight: '900',
    lineHeight: 40,
  },
  label: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: 2,
  },
  sep: {
    ...typography.mono,
    fontSize: 32,
    color: colors.red,
    fontWeight: '900',
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.redDeep,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 999,
    alignSelf: 'flex-start',
  },
  liveDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.live,
  },
  liveText: {
    ...typography.caption,
    color: colors.text,
    fontSize: 14,
    letterSpacing: 1.5,
  },
});
