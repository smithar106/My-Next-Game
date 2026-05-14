import React, { useState } from 'react';
import {
  View, Text, StyleSheet, Pressable, TextInput, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { colors, spacing, radius, typography } from '../theme';

interface Props {
  onSkip: () => void;
}

export default function AuthScreen({ onSkip }: Props) {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  async function handleEmail() {
    if (!email.includes('@')) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setLoading(true);
    // Supabase magic link placeholder
    await new Promise((r) => setTimeout(r, 800));
    setLoading(false);
    setSent(true);
  }

  return (
    <SafeAreaView style={s.container} edges={['top', 'bottom']}>
      <LinearGradient colors={['#080B14', '#0D0A20']} style={StyleSheet.absoluteFill} />
      <View style={s.content}>
        <Text style={s.emoji}>🎮</Text>
        <Text style={s.title}>Save your taste profile</Text>
        <Text style={s.sub}>Sign in to sync your backlog and recommendations across devices.</Text>

        {sent ? (
          <View style={s.sentCard}>
            <Text style={s.sentEmoji}>✉️</Text>
            <Text style={s.sentTitle}>Check your email</Text>
            <Text style={s.sentSub}>We sent a sign-in link to {email}</Text>
          </View>
        ) : (
          <>
            <View style={s.inputRow}>
              <TextInput
                style={s.input}
                placeholder="your@email.com"
                placeholderTextColor={colors.textMuted}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>
            <Pressable
              style={[s.emailBtn, (!email.includes('@') || loading) && s.emailBtnDim]}
              onPress={handleEmail}
              disabled={!email.includes('@') || loading}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={s.emailBtnText}>Continue with Email</Text>
              )}
            </Pressable>
          </>
        )}

        <View style={s.divider}>
          <View style={s.dividerLine} />
          <Text style={s.dividerText}>or</Text>
          <View style={s.dividerLine} />
        </View>

        <Pressable style={s.skipBtn} onPress={onSkip}>
          <Text style={s.skipText}>Skip for now — continue without account</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { flex: 1, paddingHorizontal: spacing.xl, justifyContent: 'center', gap: spacing.lg },
  emoji: { fontSize: 48, textAlign: 'center' },
  title: { fontSize: 28, fontWeight: '800', color: colors.text, textAlign: 'center', lineHeight: 38, letterSpacing: -0.5 },
  sub: { fontSize: typography.fontSizeSM, color: colors.textSecondary, textAlign: 'center', lineHeight: 21 },
  inputRow: {
    backgroundColor: colors.surface, borderRadius: radius.md,
    borderWidth: 1, borderColor: colors.border,
    paddingHorizontal: spacing.md,
  },
  input: { fontSize: typography.fontSizeMD, color: colors.text, paddingVertical: 14 },
  emailBtn: {
    backgroundColor: colors.primary, borderRadius: radius.pill, paddingVertical: 16, alignItems: 'center',
  },
  emailBtnDim: { opacity: 0.4 },
  emailBtnText: { fontSize: typography.fontSizeMD, fontWeight: '700', color: '#fff' },
  sentCard: {
    backgroundColor: 'rgba(124,92,252,0.12)', borderRadius: radius.xl, padding: spacing.lg,
    alignItems: 'center', gap: spacing.sm,
    borderWidth: 1, borderColor: 'rgba(124,92,252,0.3)',
  },
  sentEmoji: { fontSize: 36 },
  sentTitle: { fontSize: typography.fontSizeLG, fontWeight: '800', color: colors.text },
  sentSub: { fontSize: typography.fontSizeSM, color: colors.textSecondary, textAlign: 'center', lineHeight: 20 },
  divider: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  dividerLine: { flex: 1, height: 1, backgroundColor: colors.border },
  dividerText: { fontSize: typography.fontSizeXS, color: colors.textMuted },
  skipBtn: { alignSelf: 'center', paddingVertical: spacing.sm },
  skipText: { fontSize: typography.fontSizeSM, color: colors.textMuted, textAlign: 'center', lineHeight: 20 },
});
