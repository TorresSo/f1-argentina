import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useUserStore } from '@/store/user.store';
import { useProfile } from '@/hooks/useTournament';
import { GlassCard } from '@/components/GlassCard';
import { EmptyState } from '@/components/EmptyState';
import { colors, radii, shadows, spacing, typography } from '@/theme';
import type { ProfileHistoryItem } from '@/api/tournament';

export default function Profile() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const me = useUserStore((s) => s.user);
  const { data, isLoading } = useProfile();

  if (isLoading || !me) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.red} />
      </View>
    );
  }

  if (!data) {
    return (
      <View style={styles.center}>
        <EmptyState title="No pudimos cargar el perfil" emoji="🏎️" />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={[styles.topBar, { paddingTop: insets.top + spacing.md }]}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="chevron-back" size={28} color={colors.text} />
        </Pressable>
        <Text style={styles.topTitle}>Mi perfil</Text>
        <View style={{ width: 28 }} />
      </View>

      <FlatList
        ListHeaderComponent={
          <View style={{ padding: spacing.lg, gap: spacing.lg }}>
            <View style={styles.hero}>
              <LinearGradient
                colors={['#2A0507', '#0A0A0B']}
                style={StyleSheet.absoluteFill}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
              />
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>
                  {data.user.name.slice(0, 1).toUpperCase()}
                </Text>
              </View>
              <Text style={styles.name}>{data.user.name}</Text>
              <Text style={styles.position}>
                Posición global: <Text style={styles.positionVal}>#{data.position || '—'}</Text>
              </Text>
            </View>

            <GlassCard glow>
              <Text style={styles.cardLabel}>Puntaje total</Text>
              <Text style={styles.bigPoints}>{data.totalPoints}</Text>
              <Text style={styles.cardLabel}>puntos acumulados</Text>
            </GlassCard>

            <View style={styles.statsGrid}>
              <Stat icon="trophy" label="Victorias" value={data.wins} />
              <Stat icon="medal" label="Podios" value={data.podiums} />
              <Stat icon="checkmark-done" label="Top 3 exactos" value={data.perfectRaces} />
            </View>

            <Text style={styles.section}>Historial de carreras</Text>
            {data.history.length === 0 && (
              <Text style={styles.empty}>Todavía no hay carreras puntuadas para vos.</Text>
            )}
          </View>
        }
        data={data.history}
        keyExtractor={(h) => `${h.season}-${h.round}`}
        contentContainerStyle={{ paddingBottom: spacing.xxl }}
        renderItem={({ item }) => <HistoryRow item={item} />}
      />
    </View>
  );
}

function Stat({ icon, label, value }: { icon: any; label: string; value: number }) {
  return (
    <View style={styles.statCard}>
      <Ionicons name={icon} size={22} color={colors.red} />
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function HistoryRow({ item }: { item: ProfileHistoryItem }) {
  return (
    <View style={styles.histRow}>
      <View style={styles.histRound}>
        <Text style={styles.histRoundText}>{item.round.toString().padStart(2, '0')}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.histName}>{item.raceName}</Text>
        {item.position && (
          <Text style={styles.histPos}>Quedaste #{item.position} en esta fecha</Text>
        )}
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <Text style={styles.histPts}>+{item.points}</Text>
        <Text style={styles.histPtsLabel}>pts</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
  },
  topTitle: { ...typography.h3, color: colors.text },

  hero: {
    borderRadius: radii.xl,
    padding: spacing.xl,
    alignItems: 'center',
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.borderStrong,
    ...shadows.red,
  },
  avatar: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: colors.red,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
    ...shadows.red,
  },
  avatarText: { ...typography.display, color: colors.text, fontSize: 44 },
  name: { ...typography.h1, color: colors.text },
  position: { ...typography.body, color: colors.textMuted, marginTop: 4 },
  positionVal: { color: colors.red, fontWeight: '900' },

  cardLabel: { ...typography.caption, color: colors.textMuted },
  bigPoints: { ...typography.display, color: colors.text, fontSize: 56, marginVertical: 4 },

  statsGrid: { flexDirection: 'row', gap: spacing.sm },
  statCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.md,
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  statValue: { ...typography.h1, color: colors.text },
  statLabel: { ...typography.caption, color: colors.textMuted },

  section: { ...typography.h2, color: colors.text, marginTop: spacing.md },
  empty: { ...typography.body, color: colors.textMuted },

  histRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.sm,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  histRound: {
    width: 40,
    height: 40,
    borderRadius: radii.sm,
    backgroundColor: colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  histRoundText: { ...typography.mono, color: colors.red, fontSize: 16 },
  histName: { ...typography.bodyBold, color: colors.text },
  histPos: { ...typography.caption, color: colors.textMuted, marginTop: 2 },
  histPts: { ...typography.mono, color: colors.text, fontSize: 18 },
  histPtsLabel: { ...typography.caption, color: colors.textSubtle, fontSize: 10 },
});
