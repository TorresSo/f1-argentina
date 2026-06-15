import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { HeroNextRace } from '@/components/HeroNextRace';
import { SessionCard } from '@/components/SessionCard';
import { EmptyState } from '@/components/EmptyState';
import { useNextRace } from '@/hooks/useNextRace';
import { colors, spacing, typography } from '@/theme';

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { data: race, isLoading, isError, refetch, isRefetching } = useNextRace();
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.red} size="large" />
      </View>
    );
  }

  if (isError || !race) {
    return (
      <View style={[styles.center, { paddingTop: insets.top }]}>
        <EmptyState
          title="No pudimos cargar la próxima carrera"
          message="Bajá a refrescar o intentá de nuevo en un rato."
        />
      </View>
    );
  }

  return (
    <ScrollView
      style={{ backgroundColor: colors.bg }}
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top + spacing.md, paddingBottom: spacing.xxl },
      ]}
      refreshControl={
        <RefreshControl
          refreshing={refreshing || isRefetching}
          onRefresh={onRefresh}
          tintColor={colors.red}
        />
      }
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.brand}>
        <Text style={styles.brandSmall}>F1</Text>
        <Text style={styles.brand}>ARGENTINA</Text>
      </View>

      <HeroNextRace race={race} />

      <Text
        style={styles.linkRow}
        onPress={() => router.push(`/race/${race.round}`)}
      >
        Ver detalle del GP →
      </Text>

      <Text style={styles.sectionTitle}>Cronograma del fin de semana</Text>
      <View style={{ gap: spacing.sm }}>
        {race.sessions.map((s) => (
          <SessionCard key={s.key} session={s} countryCode={race.circuit.countryCode} />
        ))}
      </View>

      <Text style={styles.footer}>Todos los horarios en hora de Argentina (GMT-3)</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bg,
  },
  content: {
    paddingHorizontal: spacing.xl,
    gap: spacing.lg,
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  brandSmall: {
    ...typography.h2,
    color: colors.red,
    letterSpacing: 2,
  },
  sectionTitle: {
    ...typography.h2,
    color: colors.text,
    marginTop: spacing.md,
  },
  linkRow: {
    ...typography.bodyBold,
    color: colors.red,
    marginVertical: spacing.sm,
  },
  footer: {
    ...typography.caption,
    color: colors.textSubtle,
    textAlign: 'center',
    marginTop: spacing.xl,
  },
});
