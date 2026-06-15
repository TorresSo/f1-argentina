import { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, radii, spacing, typography } from '@/theme';
import { isoToFlag } from '@/utils/flags';
import { useCountdown } from '@/hooks/useCountdown';
import type { RaceSession } from '@/api/types';

interface Props {
  session: RaceSession;
  countryCode: string;
}

export const SessionCard = memo(SessionCardImpl, (a, b) =>
  a.session.key === b.session.key &&
  a.session.startsAt.iso === b.session.startsAt.iso &&
  a.countryCode === b.countryCode,
);

function SessionCardImpl({ session, countryCode }: Props) {
  const c = useCountdown(session.startsAt.iso);
  const isPast = c?.isPast ?? false;

  return (
    <View style={[styles.card, isPast && styles.cardPast]}>
      <Text style={styles.flag}>{isoToFlag(countryCode)}</Text>
      <View style={styles.body}>
        <View style={styles.headerRow}>
          <Text style={styles.label}>{session.label}</Text>
          {!isPast && c && c.days === 0 && c.hours < 24 && (
            <View style={styles.soonBadge}>
              <Text style={styles.soonText}>HOY</Text>
            </View>
          )}
        </View>
        <Text style={styles.time}>
          {capitalize(session.startsAt.dayLabel)} {session.startsAt.time} hs
        </Text>
        <Text style={styles.arg}>Horario Argentina</Text>
      </View>
    </View>
  );
}

function capitalize(s: string): string {
  return s ? s[0].toUpperCase() + s.slice(1) : s;
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  cardPast: {
    opacity: 0.45,
  },
  flag: {
    fontSize: 40,
    lineHeight: 44,
  },
  body: {
    flex: 1,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  label: {
    ...typography.h3,
    color: colors.text,
  },
  time: {
    ...typography.body,
    color: colors.text,
    marginTop: 4,
  },
  arg: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: 2,
  },
  soonBadge: {
    backgroundColor: colors.redDeep,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radii.sm,
  },
  soonText: {
    ...typography.caption,
    color: colors.text,
    fontSize: 10,
  },
});
