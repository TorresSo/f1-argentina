import { StyleSheet, Text, View } from 'react-native';
import { colors, spacing, typography } from '@/theme';

interface Props {
  title: string;
  message?: string;
  emoji?: string;
}

export function EmptyState({ title, message, emoji = '🏁' }: Props) {
  return (
    <View style={styles.wrap}>
      <Text style={styles.emoji}>{emoji}</Text>
      <Text style={styles.title}>{title}</Text>
      {message && <Text style={styles.msg}>{message}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    padding: spacing.xxl,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  emoji: { fontSize: 56 },
  title: { ...typography.h2, color: colors.text, textAlign: 'center' },
  msg: { ...typography.body, color: colors.textMuted, textAlign: 'center' },
});
