import { Platform, TextStyle } from 'react-native';

const fontFamily = Platform.select({
  ios: 'System',
  android: 'sans-serif',
  default: 'System',
});

export const typography = {
  fontFamily,
  display: {
    fontFamily,
    fontSize: 40,
    fontWeight: '900',
    letterSpacing: -1,
    lineHeight: 44,
  } satisfies TextStyle,
  h1: {
    fontFamily,
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.5,
    lineHeight: 32,
  } satisfies TextStyle,
  h2: {
    fontFamily,
    fontSize: 22,
    fontWeight: '700',
    lineHeight: 26,
  } satisfies TextStyle,
  h3: {
    fontFamily,
    fontSize: 18,
    fontWeight: '700',
    lineHeight: 22,
  } satisfies TextStyle,
  body: {
    fontFamily,
    fontSize: 15,
    fontWeight: '500',
    lineHeight: 20,
  } satisfies TextStyle,
  bodyBold: {
    fontFamily,
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 20,
  } satisfies TextStyle,
  caption: {
    fontFamily,
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.5,
    lineHeight: 16,
    textTransform: 'uppercase' as const,
  } satisfies TextStyle,
  mono: {
    fontFamily: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' }),
    fontSize: 16,
    fontWeight: '700',
    fontVariant: ['tabular-nums'] as TextStyle['fontVariant'],
  } satisfies TextStyle,
};
