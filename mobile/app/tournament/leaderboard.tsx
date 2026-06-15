import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { useLeaderboard } from '@/hooks/useTournament';
import { useUserStore } from '@/store/user.store';
import { EmptyState } from '@/components/EmptyState';
import { colors, radii, spacing, typography } from '@/theme';
import type { LeaderboardEntry } from '@/api/tournament';

type Scope = 'global' | 'weekly' | 'annual';
const SCOPES: { key: Scope; label: string }[] = [
  { key: 'global', label: 'Global' },
  { key: 'weekly', label: 'Semanal' },
  { key: 'annual', label: 'Anual' },
];

export default function Leaderboard() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const me = useUserStore((s) => s.user);
  const [scope, setScope] = useState<Scope>('global');
  const { data, isLoading } = useLeaderboard(scope);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={[styles.topBar, { paddingTop: insets.top + spacing.md }]}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="chevron-back" size={28} color={colors.text} />
        </Pressable>
        <Text style={styles.topTitle}>Ranking</Text>
        <View style={{ width: 28 }} />
      </View>

      <View style={styles.scopes}>
        {SCOPES.map((s) => (
          <Pressable
            key={s.key}
            onPress={() => setScope(s.key)}
            style={[styles.scopeBtn, scope === s.key && styles.scopeBtnActive]}
          >
            <Text style={[styles.scopeText, scope === s.key && styles.scopeTextActive]}>
              {s.label}
            </Text>
          </Pressable>
        ))}
      </View>

      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.red} />
        </View>
      ) : !data || data.length === 0 ? (
        <View style={styles.center}>
          <EmptyState
            title="Sin participantes todavía"
            message="Compartí la app con tus amigos para empezar el ranking."
            emoji="🏆"
          />
        </View>
      ) : (
        <FlatList
          data={data}
          keyExtractor={(e) => e.userId}
          contentContainerStyle={{ padding: spacing.lg }}
          renderItem={({ item }) => (
            <LeaderboardRow entry={item} isMe={item.userId === me?.id} />
          )}
        />
      )}
    </View>
  );
}

function medalForPosition(pos: number) {
  if (pos === 1) return '🥇';
  if (pos === 2) return '🥈';
  if (pos === 3) return '🥉';
  return null;
}

function LeaderboardRow({ entry, isMe }: { entry: LeaderboardEntry; isMe: boolean }) {
  const medal = medalForPosition(entry.position);
  return (
    <View style={[styles.row, isMe && styles.rowMe, entry.position <= 3 && styles.rowPodium]}>
      <View style={styles.posWrap}>
        {medal ? (
          <Text style={styles.medal}>{medal}</Text>
        ) : (
          <Text style={styles.pos}>{entry.position}°</Text>
        )}
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.name, isMe && styles.nameMe]} numberOfLines={1}>
          {entry.name} {isMe && <Text style={styles.youTag}>· vos</Text>}
        </Text>
        <Text style={styles.meta}>
          {entry.podiums} podios · {entry.perfectRaces} top-3 exactos
        </Text>
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <Text style={styles.points}>{entry.totalPoints}</Text>
        <Text style={styles.pointsLabel}>PTS</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
  },
  topTitle: { ...typography.h3, color: colors.text },
  scopes: {
    flexDirection: 'row',
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    gap: spacing.sm,
  },
  scopeBtn: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  scopeBtnActive: {
    backgroundColor: colors.red,
    borderColor: colors.red,
  },
  scopeText: { ...typography.bodyBold, color: colors.textMuted, fontSize: 13 },
  scopeTextActive: { color: colors.text },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    marginBottom: spacing.sm,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  rowPodium: { borderColor: colors.borderStrong },
  rowMe: { backgroundColor: '#1A0507', borderColor: colors.red },
  posWrap: { width: 48, alignItems: 'center' },
  medal: { fontSize: 28 },
  pos: { ...typography.mono, color: colors.textMuted, fontSize: 16 },
  name: { ...typography.h3, color: colors.text, fontSize: 16 },
  nameMe: { color: colors.text },
  youTag: { ...typography.caption, color: colors.red },
  meta: { ...typography.caption, color: colors.textMuted, marginTop: 2 },
  points: { ...typography.mono, color: colors.text, fontSize: 20 },
  pointsLabel: { ...typography.caption, color: colors.textSubtle, fontSize: 10 },
});
