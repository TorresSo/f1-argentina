import { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, radii, spacing, typography } from '@/theme';
import { teamColor } from '@/constants/teams';
import type { ConstructorStanding } from '@/api/types';

interface Props {
  standing: ConstructorStanding;
}

export const ConstructorRow = memo(ConstructorRowImpl, (a, b) =>
  a.standing.position === b.standing.position &&
  a.standing.points === b.standing.points &&
  a.standing.team.id === b.standing.team.id,
);

function ConstructorRowImpl({ standing }: Props) {
  const accent = teamColor(standing.team.id);
  const isLeader = standing.position === 1;

  return (
    <View style={styles.row}>
      <View style={[styles.positionWrap, { backgroundColor: accent }]}>
        <Text style={styles.position}>{standing.position}</Text>
      </View>

      <View style={styles.info}>
        <Text style={styles.team}>{standing.team.name}</Text>
        {!isLeader && (
          <Text style={styles.diff}>−{standing.pointsBehindLeader} pts vs líder</Text>
        )}
        {isLeader && <Text style={styles.leader}>🏆 Líder de constructores</Text>}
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
  positionWrap: {
    width: 48,
    height: 64,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  position: {
    ...typography.mono,
    color: '#FFFFFF',
    fontSize: 22,
  },
  info: {
    flex: 1,
  },
  team: {
    ...typography.h3,
    color: colors.text,
  },
  diff: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: 4,
  },
  leader: {
    ...typography.caption,
    color: colors.warning,
    marginTop: 4,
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
