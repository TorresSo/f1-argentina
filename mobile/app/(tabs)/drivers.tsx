import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { useCallback, useState } from 'react';
import { DriverRow } from '@/components/DriverRow';
import { ScreenHeader } from '@/components/ScreenHeader';
import { EmptyState } from '@/components/EmptyState';
import { SkeletonList } from '@/components/Skeleton';
import { useDriverStandings } from '@/hooks/useStandings';
import { colors, spacing } from '@/theme';
import type { DriverStanding } from '@/api/types';

const ROW_HEIGHT = 72;
const keyExtractor = (d: DriverStanding) => d.driver.id;
const getItemLayout = (_: unknown, index: number) => ({
  length: ROW_HEIGHT,
  offset: ROW_HEIGHT * index,
  index,
});

export default function DriversScreen() {
  const { data, isLoading, refetch, isRefetching } = useDriverStandings();
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const renderItem = useCallback(
    ({ item }: { item: DriverStanding }) => <DriverRow standing={item} />,
    [],
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScreenHeader title="Pilotos" subtitle="Tabla del Mundial · actualización en vivo" />
      {isLoading ? (
        <View style={{ padding: spacing.lg }}>
          <SkeletonList count={10} itemHeight={ROW_HEIGHT} />
        </View>
      ) : !data || data.length === 0 ? (
        <View style={styles.center}>
          <EmptyState title="Sin datos de pilotos" emoji="🏎️" />
        </View>
      ) : (
        <FlatList
          data={data}
          keyExtractor={keyExtractor}
          getItemLayout={getItemLayout}
          contentContainerStyle={{ padding: spacing.lg }}
          renderItem={renderItem}
          initialNumToRender={10}
          maxToRenderPerBatch={5}
          windowSize={5}
          removeClippedSubviews
          refreshControl={
            <RefreshControl
              refreshing={refreshing || isRefetching}
              onRefresh={onRefresh}
              tintColor={colors.red}
            />
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg },
});
