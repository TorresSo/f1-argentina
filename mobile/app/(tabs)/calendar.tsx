import { ActivityIndicator, FlatList, StyleSheet, Text, View, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { ScreenHeader } from '@/components/ScreenHeader';
import { EmptyState } from '@/components/EmptyState';
import { useSchedule } from '@/hooks/useSchedule';
import { colors, radii, spacing, typography } from '@/theme';
import { isoToFlag } from '@/utils/flags';
import type { Race } from '@/api/types';

export default function CalendarScreen() {
  const router = useRouter();
  const { data, isLoading } = useSchedule();

  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.red} />
      </View>
    );
  }

  if (!data || data.length === 0) {
    return (
      <View style={styles.center}>
        <EmptyState title="Sin calendario disponible" />
      </View>
    );
  }

  const nextIndex = data.findIndex((r) => r.isUpcoming);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScreenHeader
        title="Calendario"
        subtitle={`Temporada ${data[0]?.season} · ${data.length} carreras`}
      />
      <FlatList
        data={data}
        keyExtractor={(r) => `${r.season}-${r.round}`}
        contentContainerStyle={{ padding: spacing.lg, gap: spacing.sm }}
        initialScrollIndex={nextIndex > 0 ? nextIndex : undefined}
        onScrollToIndexFailed={() => {}}
        getItemLayout={(_, idx) => ({ length: 92, offset: 92 * idx, index: idx })}
        renderItem={({ item }) => <RaceListItem race={item} onPress={() => router.push(`/race/${item.round}`)} />}
      />
    </View>
  );
}

function RaceListItem({ race, onPress }: { race: Race; onPress: () => void }) {
  const past = !race.isUpcoming;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.item, past && styles.itemPast, pressed && styles.pressed]}>
      <View style={styles.round}>
        <Text style={styles.roundText}>{race.round.toString().padStart(2, '0')}</Text>
      </View>
      <Text style={styles.flag}>{isoToFlag(race.circuit.countryCode)}</Text>
      <View style={{ flex: 1 }}>
        <Text style={styles.name}>{race.name}</Text>
        <Text style={styles.sub}>{race.circuit.name}</Text>
        <Text style={styles.date}>{race.raceStartsAt.fullLabel}</Text>
      </View>
      {race.isUpcoming && (
        <View style={styles.nextBadge}>
          <Text style={styles.nextText}>PRÓXIMA</Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.md,
  },
  itemPast: { opacity: 0.45 },
  pressed: { opacity: 0.7 },
  round: {
    width: 44,
    height: 44,
    borderRadius: radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceElevated,
  },
  roundText: { ...typography.mono, color: colors.red, fontSize: 18 },
  flag: { fontSize: 36 },
  name: { ...typography.bodyBold, color: colors.text },
  sub: { ...typography.caption, color: colors.textMuted, marginTop: 2 },
  date: { ...typography.caption, color: colors.textSubtle, marginTop: 2 },
  nextBadge: {
    backgroundColor: colors.redDeep,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radii.sm,
  },
  nextText: { ...typography.caption, color: colors.text, fontSize: 10 },
});
