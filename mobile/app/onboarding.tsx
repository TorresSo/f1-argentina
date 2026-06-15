import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useUserStore } from '@/store/user.store';
import { authRegister, authLogin } from '@/api/tournament';
import { colors, radii, shadows, spacing, typography } from '@/theme';

type Mode = 'login' | 'register';

export default function Onboarding() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const setUser = useUserStore((s) => s.setUser);

  const [mode, setMode] = useState<Mode>('register');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const trimmedName = name.trim();
  const trimmedEmail = email.trim();
  const canSubmit =
    trimmedEmail.includes('@') &&
    password.length >= 6 &&
    (mode === 'login' || trimmedName.length > 0) &&
    !busy;

  async function handleSubmit() {
    if (!canSubmit) return;
    setBusy(true);
    setError(null);
    try {
      const result =
        mode === 'register'
          ? await authRegister(trimmedEmail, password, trimmedName)
          : await authLogin(trimmedEmail, password);

      setUser({
        id: result.user.id,
        name: result.user.name,
        email: result.user.email,
        token: result.token,
      });
      router.replace('/(tabs)');
    } catch (e: any) {
      const msg =
        e?.response?.data?.error?.message ??
        e?.response?.data?.error ??
        e?.message ??
        'Error de conexión';
      setError(msg);
    } finally {
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <LinearGradient
        colors={['#2A0507', '#0A0A0B']}
        style={StyleSheet.absoluteFill}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
      />
      <View style={styles.glow} />

      <View style={[styles.content, { paddingTop: insets.top + spacing.xxl }]}>
        <Text style={styles.brand}>F1 ARGENTINA</Text>
        <Text style={styles.title}>
          {mode === 'register' ? 'Crear cuenta' : 'Iniciar sesión'}
        </Text>
        <Text style={styles.subtitle}>
          {mode === 'register'
            ? 'Registrate para participar del torneo y competir con tus amigos.'
            : 'Entrá con tu email y contraseña.'}
        </Text>

        {mode === 'register' && (
          <View style={styles.inputWrap}>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Tu nombre o apodo"
              placeholderTextColor={colors.textSubtle}
              autoFocus
              maxLength={24}
              autoCorrect={false}
              autoCapitalize="words"
              style={styles.input}
            />
          </View>
        )}

        <View style={styles.inputWrap}>
          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder="Email"
            placeholderTextColor={colors.textSubtle}
            autoFocus={mode === 'login'}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            style={styles.input}
          />
        </View>

        <View style={styles.inputWrap}>
          <TextInput
            value={password}
            onChangeText={setPassword}
            placeholder="Contraseña (mín. 6 caracteres)"
            placeholderTextColor={colors.textSubtle}
            secureTextEntry
            autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
            style={styles.input}
          />
        </View>

        <Pressable
          onPress={handleSubmit}
          disabled={!canSubmit}
          style={({ pressed }) => [
            styles.cta,
            !canSubmit && styles.ctaDisabled,
            pressed && canSubmit && styles.ctaPressed,
          ]}
        >
          {busy ? (
            <ActivityIndicator color={colors.text} />
          ) : (
            <Text style={styles.ctaText}>
              {mode === 'register' ? 'Crear cuenta' : 'Entrar'}
            </Text>
          )}
        </Pressable>

        {error && <Text style={styles.error}>{error}</Text>}

        <Pressable
          onPress={() => {
            setMode(mode === 'register' ? 'login' : 'register');
            setError(null);
          }}
          style={styles.switchBtn}
        >
          <Text style={styles.switchText}>
            {mode === 'register'
              ? '¿Ya tenés cuenta? Iniciá sesión'
              : '¿No tenés cuenta? Registrate'}
          </Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  glow: {
    position: 'absolute',
    top: -120,
    right: -120,
    width: 360,
    height: 360,
    borderRadius: 180,
    backgroundColor: colors.redGlow,
    opacity: 0.5,
  },
  content: {
    flex: 1,
    paddingHorizontal: spacing.xl,
    justifyContent: 'flex-start',
  },
  brand: {
    ...typography.caption,
    color: colors.red,
    letterSpacing: 4,
    fontSize: 13,
    marginBottom: spacing.xl,
  },
  title: {
    ...typography.display,
    color: colors.text,
    marginBottom: spacing.sm,
  },
  subtitle: {
    ...typography.body,
    color: colors.textMuted,
    marginBottom: spacing.xxl,
  },
  inputWrap: {
    borderRadius: radii.lg,
    backgroundColor: colors.surfaceElevated,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.borderStrong,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    marginBottom: spacing.md,
  },
  input: {
    ...typography.body,
    color: colors.text,
    paddingVertical: spacing.sm,
    fontSize: 16,
  },
  cta: {
    backgroundColor: colors.red,
    paddingVertical: spacing.lg,
    borderRadius: radii.lg,
    alignItems: 'center',
    marginTop: spacing.md,
    ...shadows.red,
  },
  ctaDisabled: { backgroundColor: colors.surfaceElevated },
  ctaPressed: { backgroundColor: colors.redDeep },
  ctaText: {
    ...typography.h3,
    color: colors.text,
    letterSpacing: 1,
  },
  error: {
    ...typography.caption,
    color: '#FF6B6B',
    marginTop: spacing.md,
    textAlign: 'center',
  },
  switchBtn: {
    marginTop: spacing.xl,
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  switchText: {
    ...typography.body,
    color: colors.red,
    fontSize: 14,
  },
});
