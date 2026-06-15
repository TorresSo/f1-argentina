import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { useCallback, useState } from 'react';
import { ConstructorRow } from '@/components/ConstructorRow';
import { ScreenHeader } from '@/components/ScreenHeader';
import { EmptyState } from '@/components/EmptyState';
import { SkeletonList } from '@/components/Skeleton';
import { useConstructorStandings } from '@/hooks/useStandings';
import { colors, spacing } from '@/theme';
import type { ConstructorStanding } from '@/api/types';

const ROW_HEIGHT = 72;
const keyExtractor = (c: ConstructorStanding) => c.team.id;
const getItemLayout = (_: unknown, index: number) => ({
  length: ROW_HEIGHT,
  offset: ROW_HEIGHT * index,
  index,
});

export default function ConstructorsScreen() {
  const { data, isLoading, refetch, isRefetching } = useConstructorStandings();
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const renderItem = useCallback(
    ({ item }: { item: ConstructorStanding }) => <ConstructorRow standing={item} />,
    [],
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScreenHeader title="Equipos" subtitle="Tabla de constructores" />
      {isLoading ? (
        <View style={{ padding: spacing.lg }}>
          <SkeletonList count={10} itemHeight={ROW_HEIGHT} />
        </View>
      ) : !data || data.length === 0 ? (
        <View style={styles.center}>
          <EmptyState title="Sin datos de equipos" emoji="🏗️" />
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
