import React, { useState } from 'react';
import {
  View, Text, StyleSheet, Pressable, ScrollView, ActivityIndicator, Linking,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { colors, spacing, radius, typography } from '../theme';
import { usePremium } from '../store/premium';

const FEATURES = [
  { icon: '♾️', bg: 'rgba(124,92,252,0.18)', label: 'Unlimited personalized feed',  sub: 'Every swipe makes it smarter' },
  { icon: '🌙', bg: 'rgba(0,212,255,0.18)',   label: 'Mood-based search',            sub: 'Quick session? Epic adventure? We\'ve got you.' },
  { icon: '💎', bg: 'rgba(76,175,125,0.18)',  label: 'Hidden indie gems',            sub: 'Ranked to your taste, not the sales chart' },
  { icon: '🧬', bg: 'rgba(255,209,102,0.18)', label: 'Gamer DNA profile',            sub: 'See your gaming archetype + taste breakdown' },
];

const FREE_VS_PREMIUM = [
  { label: 'Personalized feed',      free: true,  premium: true },
  { label: 'Save to backlog',        free: true,  premium: true },
  { label: 'Mood search',            free: false, premium: true },
  { label: 'Hidden gems',            free: false, premium: true },
  { label: 'Gamer DNA',              free: false, premium: true },
  { label: 'Unlimited signals',      free: false, premium: true },
  { label: 'Sharper recommendations',free: false, premium: true },
];

interface Props {
  onClose: () => void;
}

export default function PaywallScreen({ onClose }: Props) {
  const [plan, setPlan] = useState<'monthly' | 'annual'>('annual');
  const { isPremium, loading, error, purchase, restore, clearError } = usePremium();
  const insets = useSafeAreaInsets();

  if (isPremium) {
    return (
      <SafeAreaView style={s.container} edges={['top']}>
        <LinearGradient colors={['#100B1D', '#0B0A12']} style={StyleSheet.absoluteFill} />
        <View style={s.activeWrap}>
          <Text style={s.activeEmoji}>🎮</Text>
          <Text style={s.activeTitle}>You're Premium</Text>
          <Text style={s.activeSub}>All features unlocked.{'\n'}Happy gaming.</Text>
          <Pressable style={s.closePill} onPress={onClose}>
            <Text style={s.closePillText}>Back to app</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={s.container} edges={['top']}>
      <LinearGradient colors={['#100B1D', '#0B0A12']} style={StyleSheet.absoluteFill} />
      <ScrollView
        contentContainerStyle={[s.scroll, { paddingBottom: insets.bottom + 32 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero */}
        <View style={s.hero}>
          <Text style={s.headline}>Never miss your next{'\n'}favorite game.</Text>
          <View style={s.heroPill}>
            <Text style={s.heroPillText}>✦ Taste learning · 12 dimensions</Text>
          </View>
          <Text style={s.sub}>
            The engine that learns exactly what you love — not just what's popular.
          </Text>
        </View>

        {/* Features */}
        <View style={s.features}>
          {FEATURES.map((f) => (
            <View key={f.label} style={s.feature}>
              <View style={[s.featureIcon, { backgroundColor: f.bg }]}>
                <Text style={s.featureEmoji}>{f.icon}</Text>
              </View>
              <View style={s.featureText}>
                <Text style={s.featureLabel}>{f.label}</Text>
                <Text style={s.featureSub}>{f.sub}</Text>
              </View>
            </View>
          ))}
        </View>

        {/* Plan toggle */}
        <View style={s.plans}>
          {/* Annual */}
          <Pressable
            style={[s.plan, plan === 'annual' && s.planActive]}
            onPress={() => { Haptics.selectionAsync(); setPlan('annual'); }}
          >
            {plan === 'annual' && (
              <View style={s.saveBadge}><Text style={s.saveBadgeText}>SAVE 44%</Text></View>
            )}
            <View style={[s.radio, plan === 'annual' && s.radioActive]}>
              {plan === 'annual' && <View style={s.radioDot} />}
            </View>
            <View style={s.planInfo}>
              <Text style={[s.planTitle, plan === 'annual' && s.planTitleActive]}>Annual</Text>
              <Text style={s.planSub}>$3.33/mo · billed annually</Text>
            </View>
            <View style={s.planPrice}>
              <Text style={[s.planAmount, plan === 'annual' && s.planAmountActive]}>$39.99</Text>
              <Text style={s.planPer}>/year</Text>
            </View>
          </Pressable>

          {/* Monthly */}
          <Pressable
            style={[s.plan, plan === 'monthly' && s.planActive]}
            onPress={() => { Haptics.selectionAsync(); setPlan('monthly'); }}
          >
            <View style={[s.radio, plan === 'monthly' && s.radioActive]}>
              {plan === 'monthly' && <View style={s.radioDot} />}
            </View>
            <View style={s.planInfo}>
              <Text style={[s.planTitle, plan === 'monthly' && s.planTitleActive]}>Monthly</Text>
              <Text style={s.planSub}>Cancel anytime</Text>
            </View>
            <View style={s.planPrice}>
              <Text style={[s.planAmount, plan === 'monthly' && s.planAmountActive]}>$5.99</Text>
              <Text style={s.planPer}>/mo</Text>
            </View>
          </Pressable>
        </View>

        {/* Free vs Premium table */}
        <View style={s.table}>
          <View style={s.tableHeader}>
            <Text style={[s.tableCol, s.tableColLabel]} />
            <Text style={[s.tableCol, s.tableColFree]}>Free</Text>
            <Text style={[s.tableCol, s.tableColPrem]}>Premium</Text>
          </View>
          {FREE_VS_PREMIUM.map((row) => (
            <View key={row.label} style={s.tableRow}>
              <Text style={s.tableFeature}>{row.label}</Text>
              <Text style={[s.tableCheck, row.free ? s.checkYes : s.checkNo]}>{row.free ? '✓' : '✕'}</Text>
              <Text style={[s.tableCheck, s.checkYes]}>✓</Text>
            </View>
          ))}
        </View>

        {/* CTA */}
        <Pressable
          style={[s.cta, loading && s.ctaDim]}
          onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); purchase(plan); }}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color={colors.background} />
          ) : (
            <>
              <Text style={s.ctaText}>Start free trial</Text>
              <Text style={s.ctaSub}>
                {plan === 'annual' ? '$39.99/year' : '$5.99/month'} · Cancel anytime
              </Text>
            </>
          )}
        </Pressable>

        {error && <Text style={s.error}>{error}</Text>}

        <Pressable style={s.notNow} onPress={onClose}>
          <Text style={s.notNowText}>Not now</Text>
        </Pressable>

        <Pressable style={s.restore} onPress={restore}>
          <Text style={s.restoreText}>Restore purchases</Text>
        </Pressable>

        <Text style={s.legal}>
          {plan === 'annual' ? '$39.99/year' : '$5.99/month'}. Billed through the App Store.{'\n'}
          Subscription auto-renews. Cancel anytime in Settings → Subscriptions.
        </Text>

        <View style={s.legalLinks}>
          <Pressable onPress={() => Linking.openURL('https://mynextgame.app/privacy')}>
            <Text style={s.legalLink}>Privacy Policy</Text>
          </Pressable>
          <Text style={s.legalDot}>·</Text>
          <Pressable onPress={() => Linking.openURL('https://mynextgame.app/terms')}>
            <Text style={s.legalLink}>Terms of Use</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scroll: { paddingHorizontal: spacing.xl, paddingTop: spacing.md, gap: spacing.lg },
  hero: { alignItems: 'center', gap: spacing.sm, paddingTop: spacing.md },
  headline: { fontSize: 34, fontWeight: '800', color: colors.text, textAlign: 'center', lineHeight: 44, letterSpacing: -0.7 },
  heroPill: {
    backgroundColor: 'rgba(124,92,252,0.15)', borderRadius: radius.pill,
    paddingHorizontal: spacing.md, paddingVertical: 5,
    borderWidth: 1, borderColor: 'rgba(124,92,252,0.3)',
  },
  heroPillText: { fontSize: typography.fontSizeXS, fontWeight: '700', color: colors.primary, letterSpacing: 0.3 },
  sub: { fontSize: typography.fontSizeMD, color: colors.textSecondary, textAlign: 'center', lineHeight: 22 },
  features: { gap: 14 },
  feature: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  featureIcon: { width: 40, height: 40, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  featureEmoji: { fontSize: 20 },
  featureText: { flex: 1 },
  featureLabel: { fontSize: typography.fontSizeSM, fontWeight: '700', color: colors.text, lineHeight: 19 },
  featureSub: { fontSize: typography.fontSizeXS, color: colors.textMuted, lineHeight: 17, marginTop: 1 },
  plans: { gap: spacing.sm },
  plan: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.md,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: radius.lg, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.08)',
    padding: spacing.md, position: 'relative',
  },
  planActive: { borderColor: colors.primary, backgroundColor: 'rgba(124,92,252,0.12)' },
  saveBadge: {
    position: 'absolute', top: -10, left: spacing.md,
    backgroundColor: colors.primary, borderRadius: radius.pill, paddingHorizontal: 8, paddingVertical: 3,
  },
  saveBadgeText: { fontSize: 9, fontWeight: '800', color: '#fff', letterSpacing: 0.5 },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: 'rgba(255,255,255,0.25)', alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  radioActive: { borderColor: colors.primary },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.primary },
  planInfo: { flex: 1 },
  planTitle: { fontSize: typography.fontSizeMD, fontWeight: '700', color: colors.text },
  planTitleActive: { color: colors.text },
  planSub: { fontSize: typography.fontSizeXS, color: colors.textMuted, marginTop: 2 },
  planPrice: { alignItems: 'flex-end' },
  planAmount: { fontSize: 24, fontWeight: '800', color: colors.text, lineHeight: 28 },
  planAmountActive: { color: colors.primary },
  planPer: { fontSize: typography.fontSizeXS, color: colors.textMuted },
  table: { backgroundColor: 'rgba(255,255,255,0.03)', borderRadius: radius.md, borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)', overflow: 'hidden' },
  tableHeader: { flexDirection: 'row', paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.07)' },
  tableCol: { flex: 1, fontSize: typography.fontSizeXS, fontWeight: '700', color: colors.textMuted },
  tableColLabel: {},
  tableColFree: { flex: 0, width: 48, textAlign: 'center' },
  tableColPrem: { flex: 0, width: 64, textAlign: 'center', color: colors.primary },
  tableRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.md, paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.04)' },
  tableFeature: { flex: 1, fontSize: typography.fontSizeXS, color: colors.textSecondary },
  tableCheck: { flex: 0, width: 48, textAlign: 'center', fontSize: 13, fontWeight: '700' },
  checkYes: { color: colors.primary, width: 64 },
  checkNo: { color: 'rgba(255,255,255,0.2)', width: 48 },
  cta: {
    backgroundColor: colors.primary, borderRadius: radius.pill, paddingVertical: 16,
    alignItems: 'center', gap: 3, minHeight: 56, justifyContent: 'center',
    shadowColor: colors.primary, shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.35, shadowRadius: 14, elevation: 8,
  },
  ctaDim: { opacity: 0.6 },
  ctaText: { fontSize: typography.fontSizeMD, fontWeight: '800', color: '#fff' },
  ctaSub: { fontSize: 10, color: 'rgba(255,255,255,0.7)' },
  error: { fontSize: typography.fontSizeXS, color: colors.error, textAlign: 'center' },
  notNow: { alignSelf: 'center', paddingVertical: spacing.sm },
  notNowText: { fontSize: typography.fontSizeSM, color: colors.textMuted },
  restore: { alignItems: 'center', paddingVertical: spacing.xs },
  restoreText: { fontSize: typography.fontSizeSM, color: colors.textSecondary },
  legal: { fontSize: 10, color: colors.textMuted, textAlign: 'center', lineHeight: 15 },
  legalLinks: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: spacing.xs },
  legalLink: { fontSize: 11, color: colors.primary, textDecorationLine: 'underline' },
  legalDot: { fontSize: 10, color: colors.textMuted },
  activeWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  activeEmoji: { fontSize: 52, marginBottom: spacing.md },
  activeTitle: { fontSize: 28, fontWeight: '800', color: colors.text, lineHeight: 38, marginBottom: spacing.sm },
  activeSub: { fontSize: typography.fontSizeMD, color: colors.textSecondary, textAlign: 'center', lineHeight: 24, marginBottom: spacing.lg },
  closePill: { backgroundColor: colors.primary, borderRadius: radius.pill, paddingVertical: spacing.md, paddingHorizontal: spacing.xxl },
  closePillText: { fontSize: typography.fontSizeMD, fontWeight: '700', color: '#fff' },
});
