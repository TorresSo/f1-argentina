import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useUserStore } from '@/store/user.store';
import { useDriverStandings } from '@/hooks/useStandings';
import { useNextPrediction, useSavePrediction } from '@/hooks/useTournament';
import { CountdownChip } from '@/components/CountdownChip';
import { teamColor } from '@/constants/teams';
import { isoToFlag } from '@/utils/flags';
import { colors, radii, shadows, spacing, typography } from '@/theme';
import type { DriverStanding } from '@/api/types';

const isWeb = Platform.OS === 'web';

interface DriverItem {
  id: string;
  driver: DriverStanding;
}

export default function PredictScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const user = useUserStore((s) => s.user);
  const { data: drivers, isLoading: loadingDrivers } = useDriverStandings();
  const { data: next, isLoading: loadingNext } = useNextPrediction();
  const save = useSavePrediction();

  const [order, setOrder] = useState<DriverItem[]>([]);
  const initialized = useRef(false);

  useEffect(() => {
    if (initialized.current) return;
    if (!drivers || !next) return;

    const byId = new Map(drivers.map((d) => [d.driver.id, d]));
    const existing = next.prediction.top10 ?? [];

    let initial: DriverItem[];
    if (existing.length === 10) {
      const seen = new Set(existing);
      initial = [
        ...existing
          .map((id) => byId.get(id))
          .filter((d): d is DriverStanding => Boolean(d))
          .map((d) => ({ id: d.driver.id, driver: d })),
        ...drivers
          .filter((d) => !seen.has(d.driver.id))
          .map((d) => ({ id: d.driver.id, driver: d })),
      ];
    } else {
      initial = drivers.map((d) => ({ id: d.driver.id, driver: d }));
    }
    setOrder(initial);
    initialized.current = true;
  }, [drivers, next]);

  const locked = next?.prediction.locked ?? false;
  const race = next?.race;

  const top10Ids = useMemo(() => order.slice(0, 10).map((o) => o.id), [order]);
  const isComplete = top10Ids.length === 10;

  const moveUp = useCallback(
    (index: number) => {
      if (index <= 0 || locked) return;
      setOrder((prev) => {
        const copy = [...prev];
        [copy[index - 1], copy[index]] = [copy[index], copy[index - 1]];
        return copy;
      });
    },
    [locked],
  );

  const moveDown = useCallback(
    (index: number) => {
      if (locked) return;
      setOrder((prev) => {
        if (index >= prev.length - 1) return prev;
        const copy = [...prev];
        [copy[index], copy[index + 1]] = [copy[index + 1], copy[index]];
        return copy;
      });
    },
    [locked],
  );

  if (loadingDrivers || loadingNext) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.red} />
      </View>
    );
  }

  if (!race) {
    return (
      <View style={styles.center}>
        <Text style={{ color: colors.textMuted }}>Sin próxima carrera.</Text>
      </View>
    );
  }

  async function handleSave() {
    if (!isComplete) return;
    try {
      await save.mutateAsync({ round: race!.round, top10: top10Ids });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      Alert.alert('Pronóstico guardado', 'Editás libremente hasta 5 min antes de la largada.');
      router.back();
    } catch (e: any) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      Alert.alert(
        'No se pudo guardar',
        e?.response?.data?.error?.message ?? 'Probá de nuevo en un rato.',
      );
    }
  }

  const listContent = order.map((item, index) => (
    <WebRow
      key={item.id}
      item={item}
      index={index}
      locked={locked}
      onMoveUp={() => moveUp(index)}
      onMoveDown={() => moveDown(index)}
    />
  ));

  const renderList = () => {
    if (isWeb) {
      return (
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: spacing.lg, paddingBottom: 160 }}
        >
          {listContent}
        </ScrollView>
      );
    }

    const DraggableFlatList = require('react-native-draggable-flatlist').default;
    const ScaleDecoratorImport = require('react-native-draggable-flatlist').ScaleDecorator;

    return (
      <DraggableFlatList
        data={order}
        keyExtractor={(item: DriverItem) => item.id}
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: 160 }}
        onDragEnd={({ data }: { data: DriverItem[] }) => {
          Haptics.selectionAsync().catch(() => {});
          setOrder(data);
        }}
        activationDistance={8}
        renderItem={(p: any) => {
          const { item, drag, getIndex, isActive } = p;
          const idx = getIndex?.() ?? 0;
          const inTop10 = idx < 10;
          const isPodium = idx < 3;
          const accent = teamColor(item.driver.team.id);

          return (
            <ScaleDecoratorImport activeScale={1.04}>
              <Pressable
                onLongPress={locked ? undefined : drag}
                disabled={isActive || locked}
                style={[
                  styles.row,
                  inTop10 && styles.rowIn,
                  isPodium && styles.rowPodium,
                  isActive && styles.rowActive,
                ]}
              >
                <View style={[styles.posBadge, !inTop10 && styles.posBadgeOut]}>
                  <Text style={[styles.posText, !inTop10 && styles.posTextOut]}>
                    {(idx + 1).toString().padStart(2, '0')}
                  </Text>
                </View>
                <View style={[styles.teamBar, { backgroundColor: accent }]} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.driverName} numberOfLines={1}>
                    {item.driver.driver.firstName}{' '}
                    <Text style={styles.driverLast}>{item.driver.driver.lastName}</Text>
                  </Text>
                  <Text style={styles.driverTeam} numberOfLines={1}>
                    {item.driver.team.name}
                  </Text>
                </View>
                {!locked && <Ionicons name="reorder-three" size={26} color={colors.textSubtle} />}
              </Pressable>
            </ScaleDecoratorImport>
          );
        }}
      />
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={[styles.topBar, { paddingTop: insets.top + spacing.md }]}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="chevron-back" size={28} color={colors.text} />
        </Pressable>
        <Text style={styles.topTitle}>Mi pronóstico</Text>
        <View style={{ width: 28 }} />
      </View>

      <View style={styles.headerBlock}>
        <Text style={styles.flag}>{isoToFlag(race.circuit.countryCode)}</Text>
        <View style={{ flex: 1 }}>
          <Text style={styles.raceName}>{race.name}</Text>
          <Text style={styles.raceSub}>{race.circuit.name}</Text>
        </View>
      </View>

      <View style={{ paddingHorizontal: spacing.lg, marginBottom: spacing.sm }}>
        <CountdownChip
          targetIso={next!.prediction.locksAt}
          label="Cierra en"
          variant={locked ? 'muted' : 'red'}
        />
      </View>

      <View style={styles.helperRow}>
        <Ionicons name={isWeb ? 'swap-vertical' : 'hand-left'} size={16} color={colors.textMuted} />
        <Text style={styles.helper}>
          {locked
            ? 'Pronósticos cerrados — ya no podés editar.'
            : isWeb
            ? 'Usá las flechas para mover pilotos arriba o abajo.'
            : 'Mantené presionado un piloto y arrastrá para ordenar.'}
        </Text>
      </View>

      {renderList()}

      <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.lg }]}>
        <Pressable
          onPress={handleSave}
          disabled={!isComplete || save.isPending || locked}
          style={({ pressed }) => [
            styles.saveBtn,
            (!isComplete || locked) && styles.saveBtnDisabled,
            pressed && styles.saveBtnPressed,
          ]}
        >
          {save.isPending ? (
            <ActivityIndicator color={colors.text} />
          ) : (
            <Text style={styles.saveText}>
              {locked ? '🔒 Cerrado' : 'Guardar pronóstico'}
            </Text>
          )}
        </Pressable>
      </View>
    </View>
  );
}

function WebRow({
  item,
  index,
  locked,
  onMoveUp,
  onMoveDown,
}: {
  item: DriverItem;
  index: number;
  locked: boolean;
  onMoveUp: () => void;
  onMoveDown: () => void;
}) {
  const inTop10 = index < 10;
  const isPodium = index < 3;
  const accent = teamColor(item.driver.team.id);

  return (
    <View
      style={[
        styles.row,
        inTop10 && styles.rowIn,
        isPodium && styles.rowPodium,
      ]}
    >
      <View style={[styles.posBadge, !inTop10 && styles.posBadgeOut]}>
        <Text style={[styles.posText, !inTop10 && styles.posTextOut]}>
          {(index + 1).toString().padStart(2, '0')}
        </Text>
      </View>
      <View style={[styles.teamBar, { backgroundColor: accent }]} />
      <View style={{ flex: 1 }}>
        <Text style={styles.driverName} numberOfLines={1}>
          {item.driver.driver.firstName}{' '}
          <Text style={styles.driverLast}>{item.driver.driver.lastName}</Text>
        </Text>
        <Text style={styles.driverTeam} numberOfLines={1}>
          {item.driver.team.name}
        </Text>
      </View>
      {!locked && (
        <View style={styles.arrowCol}>
          <Pressable onPress={onMoveUp} hitSlop={4} style={styles.arrowBtn}>
            <Ionicons name="chevron-up" size={20} color={index === 0 ? colors.textSubtle : colors.text} />
          </Pressable>
          <Pressable onPress={onMoveDown} hitSlop={4} style={styles.arrowBtn}>
            <Ionicons name="chevron-down" size={20} color={colors.text} />
          </Pressable>
        </View>
      )}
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
  headerBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.sm,
  },
  flag: { fontSize: 48 },
  raceName: { ...typography.h2, color: colors.text },
  raceSub: { ...typography.caption, color: colors.textMuted, marginTop: 2 },
  helperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
  },
  helper: { ...typography.caption, color: colors.textMuted, flex: 1 },

  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    marginBottom: spacing.sm,
    paddingRight: spacing.md,
    overflow: 'hidden',
    opacity: 0.4,
  },
  rowIn: { opacity: 1 },
  rowPodium: { borderWidth: 1, borderColor: colors.borderStrong },
  rowActive: { ...shadows.red },
  posBadge: {
    width: 44,
    height: 60,
    backgroundColor: colors.red,
    alignItems: 'center',
    justifyContent: 'center',
  },
  posBadgeOut: { backgroundColor: colors.surfaceElevated },
  posText: { ...typography.mono, color: colors.text, fontSize: 18 },
  posTextOut: { color: colors.textSubtle },
  teamBar: { width: 4, alignSelf: 'stretch', marginRight: spacing.md },
  driverName: { ...typography.bodyBold, color: colors.text, fontSize: 15 },
  driverLast: { fontWeight: '900' },
  driverTeam: { ...typography.caption, color: colors.textMuted, marginTop: 2 },

  arrowCol: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  arrowBtn: {
    padding: 4,
  },

  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    backgroundColor: colors.bg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  saveBtn: {
    backgroundColor: colors.red,
    paddingVertical: spacing.lg,
    borderRadius: radii.lg,
    alignItems: 'center',
    ...shadows.red,
  },
  saveBtnDisabled: { backgroundColor: colors.surfaceElevated },
  saveBtnPressed: { backgroundColor: colors.redDeep },
  saveText: { ...typography.h3, color: colors.text },
});
