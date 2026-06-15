import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Countdown } from '@/components/Countdown';
import { SessionCard } from '@/components/SessionCard';
import { GlassCard } from '@/components/GlassCard';
import { EmptyState } from '@/components/EmptyState';
import { useRace } from '@/hooks/useRace';
import { isoToFlag } from '@/utils/flags';
import { colors, radii, spacing, typography } from '@/theme';

export default function RaceDetailScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { round } = useLocalSearchParams<{ round: string }>();
  const roundNumber = round ? Number(round) : null;
  const { data, isLoading } = useRace(roundNumber);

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
        <EmptyState title="No encontramos la carrera" />
      </View>
    );
  }

  const { race, weather } = data;

  return (
    <ScrollView
      style={{ backgroundColor: colors.bg }}
      contentContainerStyle={{ paddingBottom: spacing.xxl, paddingTop: insets.top + spacing.md }}
    >
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={12}>
          <Ionicons name="chevron-back" color={colors.text} size={28} />
        </Pressable>
        <Text style={styles.topTitle}>Ronda {race.round}</Text>
        <View style={{ width: 28 }} />
      </View>

      <View style={styles.heroWrap}>
        <LinearGradient
          colors={colors.gradients.hero}
          style={StyleSheet.absoluteFill}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
        />
        <Text style={styles.flagHero}>{isoToFlag(race.circuit.countryCode)}</Text>
        <Text style={styles.raceName}>{race.name.toUpperCase()}</Text>
        <Text style={styles.circuit}>{race.circuit.name}</Text>
        <Text style={styles.locality}>
          {race.circuit.locality} · {race.circuit.country}
        </Text>
        <View style={{ marginTop: spacing.lg, alignItems: 'center' }}>
          <Countdown targetIso={race.raceStartsAt.iso} compact />
        </View>
      </View>

      <View style={styles.bodySection}>
        <Text style={styles.sectionTitle}>Información del circuito</Text>
        <View style={styles.statsGrid}>
          <Stat label="Longitud" value={race.circuit.lengthKm ? `${race.circuit.lengthKm} km` : '—'} />
          <Stat label="Vueltas" value={race.circuit.laps ? `${race.circuit.laps}` : '—'} />
          <Stat
            label="Récord"
            value={race.circuit.lapRecord ? race.circuit.lapRecord.time : '—'}
            sub={race.circuit.lapRecord ? `${race.circuit.lapRecord.driver} · ${race.circuit.lapRecord.year}` : undefined}
          />
        </View>

        {weather && (
          <GlassCard style={{ marginTop: spacing.lg }}>
            <Text style={styles.cardTitle}>Clima en el circuito</Text>
            <View style={styles.weatherRow}>
              <Text style={styles.weatherTemp}>{weather.tempC}°</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.weatherDesc}>{capitalize(weather.description)}</Text>
                <Text style={styles.weatherMeta}>
                  Sensación {weather.feelsLikeC}° · Humedad {weather.humidity}% · Viento {weather.windKph} km/h
                </Text>
              </View>
            </View>
          </GlassCard>
        )}

        <Text style={[styles.sectionTitle, { marginTop: spacing.xl }]}>Cronograma</Text>
        <View style={{ gap: spacing.sm }}>
          {race.sessions.map((s) => (
            <SessionCard key={s.key} session={s} countryCode={race.circuit.countryCode} />
          ))}
        </View>
      </View>
    </ScrollView>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <View style={styles.statCard}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue}>{value}</Text>
      {sub && <Text style={styles.statSub}>{sub}</Text>}
    </View>
  );
}

function capitalize(s: string) {
  return s ? s[0].toUpperCase() + s.slice(1) : s;
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.md,
  },
  backBtn: { padding: 4 },
  topTitle: { ...typography.caption, color: colors.textMuted },

  heroWrap: {
    marginHorizontal: spacing.xl,
    paddingVertical: spacing.xxl,
    paddingHorizontal: spacing.xl,
    borderRadius: radii.xl,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.borderStrong,
    overflow: 'hidden',
    alignItems: 'center',
  },
  flagHero: { fontSize: 96, lineHeight: 100, marginBottom: spacing.md },
  raceName: { ...typography.h1, color: colors.text, textAlign: 'center' },
  circuit: { ...typography.h3, color: colors.text, textAlign: 'center', marginTop: spacing.sm },
  locality: { ...typography.body, color: colors.textMuted, textAlign: 'center' },

  bodySection: { padding: spacing.xl, gap: spacing.md },
  sectionTitle: { ...typography.h2, color: colors.text, marginBottom: spacing.sm },

  statsGrid: { flexDirection: 'row', gap: spacing.sm },
  statCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    padding: spacing.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  statLabel: { ...typography.caption, color: colors.textMuted },
  statValue: { ...typography.h3, color: colors.text, marginTop: 4 },
  statSub: { ...typography.caption, color: colors.textSubtle, marginTop: 2 },

  cardTitle: { ...typography.caption, color: colors.textMuted, marginBottom: spacing.sm },
  weatherRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  weatherTemp: { ...typography.display, color: colors.red, fontSize: 64 },
  weatherDesc: { ...typography.h3, color: colors.text },
  weatherMeta: { ...typography.caption, color: colors.textMuted, marginTop: 4 },
});
