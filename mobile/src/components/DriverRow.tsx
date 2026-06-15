import { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, radii, spacing, typography } from '@/theme';
import { isoToFlag } from '@/utils/flags';
import { teamColor } from '@/constants/teams';
import type { DriverStanding } from '@/api/types';

interface Props {
  standing: DriverStanding;
}

export const DriverRow = memo(DriverRowImpl, (a, b) =>
  a.standing.position === b.standing.position &&
  a.standing.points === b.standing.points &&
  a.standing.driver.id === b.standing.driver.id,
);

function DriverRowImpl({ standing }: Props) {
  const isPodium = standing.position <= 3;

  return (
    <View style={[styles.row, isPodium && styles.rowPodium]}>
      <View style={[styles.positionWrap, isPodium && styles.positionPodium]}>
        <Text style={[styles.position, isPodium && styles.positionTextPodium]}>
          {standing.position}
        </Text>
      </View>

      <View style={[styles.teamBar, { backgroundColor: teamColor(standing.team.id) }]} />

      <View style={styles.flagWrap}>
        <Text style={styles.flag}>{isoToFlag(standing.driver.nationalityCode)}</Text>
      </View>

      <View style={styles.info}>
        <Text style={styles.name} numberOfLines={1}>
          <Text style={styles.firstName}>{standing.driver.firstName} </Text>
          {standing.driver.lastName}
        </Text>
        <Text style={styles.team} numberOfLines={1}>
          {standing.team.name}
        </Text>
      </View>

      <View style={styles.pointsWrap}>
        <Text style={styles.points}>{standing.points}</Text>
        <Text style={styles.pointsLabel}>PTS</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    marginBottom: spacing.sm,
    overflow: 'hidden',
    paddingRight: spacing.lg,
  },
  rowPodium: {
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  positionWrap: {
    width: 44,
    height: 64,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceElevated,
  },
  positionPodium: {
    backgroundColor: colors.red,
  },
  position: {
    ...typography.mono,
    color: colors.textMuted,
    fontSize: 20,
  },
  positionTextPodium: {
    color: colors.text,
  },
  teamBar: {
    width: 4,
    alignSelf: 'stretch',
    marginRight: spacing.md,
  },
  flagWrap: {
    marginRight: spacing.sm,
  },
  flag: {
    fontSize: 24,
  },
  info: {
    flex: 1,
  },
  name: {
    ...typography.bodyBold,
    color: colors.text,
    fontSize: 16,
  },
  firstName: {
    color: colors.textMuted,
    fontWeight: '500',
  },
  team: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: 2,
  },
  pointsWrap: {
    alignItems: 'flex-end',
  },
  points: {
    ...typography.mono,
    color: colors.text,
    fontSize: 22,
  },
  pointsLabel: {
    ...typography.caption,
    color: colors.textSubtle,
    fontSize: 10,
  },
});
