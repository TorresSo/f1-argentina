import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { ScreenHeader } from '@/components/ScreenHeader';
import { EmptyState } from '@/components/EmptyState';
import { CountdownChip } from '@/components/CountdownChip';
import { GlassCard } from '@/components/GlassCard';
import { useUserStore } from '@/store/user.store';
import { useNextPrediction, useProfile } from '@/hooks/useTournament';
import { useDriverStandings } from '@/hooks/useStandings';
import { colors, radii, shadows, spacing, typography } from '@/theme';
import { isoToFlag } from '@/utils/flags';

export default function TournamentScreen() {
  const router = useRouter();
  const user = useUserStore((s) => s.user);
  const { data: drivers } = useDriverStandings();
  const { data, isLoading, refetch, isRefetching } = useNextPrediction();
  const { data: profile } = useProfile();
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  if (!user) return null;

  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.red} />
      </View>
    );
  }

  if (!data?.race) {
    return (
      <View style={styles.center}>
        <EmptyState
          title="No hay próxima carrera"
          message="Cuando arranque el próximo finde lo vemos acá."
          emoji="🏆"
        />
      </View>
    );
  }

  const { race, prediction } = data;
  const hasPrediction = prediction.top10.length === 10;
  const driversById = new Map(drivers?.map((d) => [d.driver.id, d]) ?? []);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScreenHeader
        title="🏆 Torneo"
        subtitle={`Hola, ${user.name}`}
        right={
          <Pressable onPress={() => router.push('/tournament/leaderboard')} hitSlop={12}>
            <Ionicons name="podium" size={26} color={colors.red} />
          </Pressable>
        }
      />

      <ScrollView
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.xxl, gap: spacing.lg }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing || isRefetching}
            onRefresh={onRefresh}
            tintColor={colors.red}
          />
        }
      >
        {/* Próximo GP */}
        <View style={styles.heroCard}>
          <LinearGradient
            colors={['#1A0507', '#0A0A0B']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <Text style={styles.heroTag}>PRÓXIMO GP</Text>
          <View style={styles.heroRow}>
            <Text style={styles.heroFlag}>{isoToFlag(race.circuit.countryCode)}</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.heroName}>{race.name}</Text>
              <Text style={styles.heroCircuit}>{race.circuit.name}</Text>
            </View>
          </View>

          <View style={{ marginTop: spacing.lg }}>
            <CountdownChip
              targetIso={prediction.locksAt}
              label="Cierra en"
              variant={prediction.locked ? 'muted' : 'red'}
            />
          </View>

          <Pressable
            onPress={() => router.push(`/tournament/predict`)}
            disabled={prediction.locked}
            style={({ pressed }) => [
              styles.cta,
              prediction.locked && styles.ctaDisabled,
              pressed && !prediction.locked && styles.ctaPressed,
            ]}
          >
            <Ionicons
              name={hasPrediction ? 'create' : 'rocket'}
              size={20}
              color={colors.text}
            />
            <Text style={styles.ctaText}>
              {prediction.locked
                ? 'Pronósticos cerrados'
                : hasPrediction
                ? 'Editar mi pronóstico'
                : 'Hacer pronóstico'}
            </Text>
          </Pressable>
        </View>

        {/* Mi pronóstico */}
        {hasPrediction && (
          <GlassCard>
            <Text style={styles.sectionTitle}>Mi pronóstico Top 10</Text>
            <View style={{ marginTop: spacing.sm, gap: spacing.xs }}>
              {prediction.top10.map((id, i) => {
                const d = driversById.get(id);
                return (
                  <View key={id} style={styles.predRow}>
                    <Text style={styles.predPos}>{(i + 1).toString().padStart(2, '0')}</Text>
                    <Text style={styles.predName}>
                      {d ? `${d.driver.firstName} ${d.driver.lastName}` : id}
                    </Text>
                    {d && <Text style={styles.predTeam}>{d.team.name}</Text>}
                  </View>
                );
              })}
            </View>
          </GlassCard>
        )}

        {/* Mi puntaje */}
        <Pressable onPress={() => router.push('/tournament/profile')}>
          <GlassCard glow>
            <View style={styles.scoreRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.scoreLabel}>Mi puntaje</Text>
                <Text style={styles.scoreValue}>{profile?.totalPoints ?? 0}</Text>
                <Text style={styles.scoreUnit}>puntos</Text>
              </View>
              <View>
                <Text style={styles.scoreLabel}>Posición global</Text>
                <Text style={styles.scoreValue}>
                  #{profile?.position ?? '—'}
                </Text>
                <Text style={styles.scoreUnit}>de {profile ? 'el ranking' : '—'}</Text>
              </View>
            </View>
            <View style={styles.scoreFooter}>
              <Text style={styles.scoreFooterText}>Ver perfil completo →</Text>
            </View>
          </GlassCard>
        </Pressable>

        {/* Atajos */}
        <View style={styles.shortcuts}>
          <Pressable
            onPress={() => router.push('/tournament/leaderboard')}
            style={({ pressed }) => [styles.shortcut, pressed && styles.shortcutPressed]}
          >
            <Ionicons name="podium" size={28} color={colors.red} />
            <Text style={styles.shortcutText}>Ranking global</Text>
          </Pressable>
          <Pressable
            onPress={() => router.push('/tournament/profile')}
            style={({ pressed }) => [styles.shortcut, pressed && styles.shortcutPressed]}
          >
            <Ionicons name="person-circle" size={28} color={colors.red} />
            <Text style={styles.shortcutText}>Mi perfil</Text>
          </Pressable>
        </View>

        <Text style={styles.footer}>
          Solo se pronostica la carrera del domingo. Cierra 5 min antes de la largada.
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg },

  heroCard: {
    borderRadius: radii.xl,
    padding: spacing.xl,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.borderStrong,
    ...shadows.red,
  },
  heroTag: {
    ...typography.caption,
    color: colors.red,
    letterSpacing: 2,
    marginBottom: spacing.md,
  },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  heroFlag: { fontSize: 56, lineHeight: 60 },
  heroName: { ...typography.h1, color: colors.text },
  heroCircuit: { ...typography.body, color: colors.textMuted, marginTop: 4 },
  cta: {
    marginTop: spacing.lg,
    backgroundColor: colors.red,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  ctaDisabled: { backgroundColor: colors.surfaceElevated },
  ctaPressed: { backgroundColor: colors.redDeep },
  ctaText: { ...typography.h3, color: colors.text, fontSize: 16 },

  sectionTitle: { ...typography.caption, color: colors.textMuted, fontSize: 13 },
  predRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  predPos: {
    ...typography.mono,
    color: colors.red,
    fontSize: 18,
    width: 28,
  },
  predName: { ...typography.bodyBold, color: colors.text, flex: 1 },
  predTeam: { ...typography.caption, color: colors.textMuted },

  scoreRow: { flexDirection: 'row', gap: spacing.xl },
  scoreLabel: { ...typography.caption, color: colors.textMuted },
  scoreValue: { ...typography.display, color: colors.text, fontSize: 44, marginTop: 4 },
  scoreUnit: { ...typography.caption, color: colors.textSubtle },
  scoreFooter: { marginTop: spacing.md, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border, paddingTop: spacing.sm },
  scoreFooterText: { ...typography.bodyBold, color: colors.red, fontSize: 14 },

  shortcuts: { flexDirection: 'row', gap: spacing.sm },
  shortcut: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.lg,
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  shortcutPressed: { backgroundColor: colors.surfaceElevated },
  shortcutText: { ...typography.bodyBold, color: colors.text },

  footer: { ...typography.caption, color: colors.textSubtle, textAlign: 'center', marginTop: spacing.md },
});
