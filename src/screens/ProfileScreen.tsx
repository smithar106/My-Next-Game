import React from 'react';
import {
  View, Text, StyleSheet, ScrollView, Pressable,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, spacing, radius, typography } from '../theme';
import { useTasteProfile } from '../store/tasteProfile';
import { useLibrary } from '../store/library';
import { usePremium } from '../store/premium';
import { Dimension } from '../engine/dimensions';

const DIM_DISPLAY: { key: Dimension; label: string; lowLabel: string; highLabel: string }[] = [
  { key: 'pace',       label: 'Pace',       lowLabel: 'Slow exploration', highLabel: 'Fast-paced action' },
  { key: 'difficulty', label: 'Difficulty', lowLabel: 'Casual',           highLabel: 'Brutally hard' },
  { key: 'story',      label: 'Story',      lowLabel: 'Pure gameplay',    highLabel: 'Narrative-driven' },
  { key: 'openWorld',  label: 'Open World', lowLabel: 'Linear',           highLabel: 'Fully open' },
  { key: 'violence',   label: 'Violence',   lowLabel: 'Non-violent',      highLabel: 'Very violent' },
  { key: 'creativity', label: 'Creativity', lowLabel: 'No building',      highLabel: 'Full sandbox' },
];

function computeArchetype(cluster: { positiveVector: import('../engine/dimensions').TasteVector; signalCount: number } | null): string {
  if (!cluster || cluster.signalCount < 3) return 'Gamer';
  const v = cluster.positiveVector;
  if (v.story >= 7 && v.length >= 7) return 'Story Seeker';
  if (v.difficulty >= 8 && v.competitive >= 7) return 'Hardcore Grinder';
  if (v.difficulty <= 3 && v.violence <= 3) return 'Casual Gamer';
  if (v.openWorld >= 8 && v.length >= 7) return 'Completionist';
  if (v.creativity >= 7) return 'Creative Builder';
  if (v.social >= 7 || v.competitive >= 7) return 'Social Gamer';
  if (v.horror >= 7) return 'Horror Fan';
  return 'Genre Explorer';
}

function DimensionBar({ label, value, lowLabel, highLabel }: { label: string; value: number; lowLabel: string; highLabel: string }) {
  const pct = (value / 10) * 100;
  return (
    <View style={db.wrap}>
      <View style={db.top}>
        <Text style={db.label}>{label}</Text>
        <Text style={db.value}>{value.toFixed(1)}/10</Text>
      </View>
      <View style={db.track}>
        <View style={[db.fill, { width: `${pct}%` }]} />
      </View>
      <View style={db.labels}>
        <Text style={db.dimLabel}>{lowLabel}</Text>
        <Text style={db.dimLabel}>{highLabel}</Text>
      </View>
    </View>
  );
}

const db = StyleSheet.create({
  wrap: { gap: 5 },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  label: { fontSize: typography.fontSizeSM, fontWeight: '700', color: colors.text },
  value: { fontSize: typography.fontSizeXS, color: colors.primary, fontWeight: '700' },
  track: { height: 8, backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 4, overflow: 'hidden' },
  fill: { height: 8, backgroundColor: colors.primary, borderRadius: 4 },
  labels: { flexDirection: 'row', justifyContent: 'space-between' },
  dimLabel: { fontSize: 10, color: colors.textMuted },
});

export default function ProfileScreen({ onShowPaywall }: { onShowPaywall?: () => void }) {
  const { cluster, signalCount } = useTasteProfile();
  const { entries } = useLibrary();
  const { isPremium } = usePremium();

  const archetype = computeArchetype(cluster);
  const completed = entries.filter((e) => e.shelf === 'completed').length;
  const playing   = entries.filter((e) => e.shelf === 'playing').length;
  const want      = entries.filter((e) => e.shelf === 'want_to_play').length;

  return (
    <SafeAreaView style={s.container} edges={['top']}>
      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>

        {/* Header */}
        <Text style={s.title}>My Gamer Taste</Text>

        {/* Signal counter */}
        <View style={s.signalCard}>
          <View style={s.signalRow}>
            <Text style={s.signalValue}>{signalCount}</Text>
            <View style={s.signalRight}>
              <Text style={s.signalLabel}>taste signals</Text>
              <Text style={s.signalSub}>
                {signalCount < 5 ? 'Keep rating games to improve accuracy' :
                 signalCount < 15 ? 'Your profile is forming well' :
                 'Precision mode active ✦'}
              </Text>
            </View>
          </View>
          {/* Progress bar */}
          <View style={s.signalTrack}>
            <View style={[s.signalFill, { width: `${Math.min(signalCount / 20 * 100, 100)}%` }]} />
          </View>
        </View>

        {/* Backlog stats */}
        <View style={s.statsRow}>
          {[
            { value: completed, label: 'Completed' },
            { value: playing,   label: 'Playing' },
            { value: want,      label: 'Want to Play' },
          ].map((stat) => (
            <View key={stat.label} style={s.stat}>
              <Text style={s.statValue}>{stat.value}</Text>
              <Text style={s.statLabel}>{stat.label}</Text>
            </View>
          ))}
        </View>

        {/* Dimension bars */}
        {cluster && cluster.signalCount >= 1 && (
          <>
            <Text style={s.sectionLabel}>Your Taste Dimensions</Text>
            <View style={s.dimBars}>
              {DIM_DISPLAY.map((d) => (
                <DimensionBar
                  key={d.key}
                  label={d.label}
                  value={cluster.positiveVector[d.key]}
                  lowLabel={d.lowLabel}
                  highLabel={d.highLabel}
                />
              ))}
            </View>
          </>
        )}

        {/* Gamer DNA (premium) */}
        {isPremium && cluster && cluster.signalCount >= 3 ? (
          <View style={s.dnaCard}>
            <View style={s.dnaBadge}>
              <Text style={s.dnaBadgeText}>✦ GAMER DNA</Text>
            </View>
            <Text style={s.dnaArchetype}>{archetype}</Text>
            <Text style={s.dnaSub}>Determined from {signalCount} taste signals across your play history.</Text>
          </View>
        ) : !isPremium ? (
          <Pressable style={s.upgradeCard} onPress={onShowPaywall}>
            <View style={s.upgradeLeft}>
              <Text style={s.upgradeTitle}>🔒 Gamer DNA</Text>
              <Text style={s.upgradeSub}>Your gaming archetype, unlocked with Premium.</Text>
            </View>
            <Text style={s.upgradeArrow}>→</Text>
          </Pressable>
        ) : null}

        {/* Not enough signals */}
        {(!cluster || cluster.signalCount < 1) && (
          <View style={s.emptyState}>
            <Text style={s.emptyEmoji}>🎮</Text>
            <Text style={s.emptyTitle}>Start rating games</Text>
            <Text style={s.emptySub}>Swipe on games in your feed to build your taste profile here.</Text>
          </View>
        )}

      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scroll: { paddingHorizontal: spacing.md, paddingTop: spacing.md, paddingBottom: spacing.xxl, gap: spacing.lg },
  title: { fontSize: typography.fontSizeXXL, fontWeight: '800', color: colors.text, lineHeight: 34, letterSpacing: -0.5 },
  signalCard: {
    backgroundColor: colors.surface, borderRadius: radius.xl, padding: spacing.md,
    borderWidth: 1, borderColor: colors.border, gap: spacing.sm,
  },
  signalRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  signalValue: { fontSize: 40, fontWeight: '800', color: colors.primary, lineHeight: 48 },
  signalRight: { flex: 1 },
  signalLabel: { fontSize: typography.fontSizeLG, fontWeight: '700', color: colors.text, lineHeight: 22 },
  signalSub: { fontSize: typography.fontSizeXS, color: colors.textMuted, lineHeight: 17 },
  signalTrack: { height: 6, backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 3, overflow: 'hidden' },
  signalFill: { height: 6, backgroundColor: colors.primary, borderRadius: 3 },
  statsRow: {
    flexDirection: 'row',
    backgroundColor: colors.surface, borderRadius: radius.xl,
    borderWidth: 1, borderColor: colors.border,
    overflow: 'hidden',
  },
  stat: {
    flex: 1, alignItems: 'center', paddingVertical: spacing.md,
    borderRightWidth: 1, borderRightColor: colors.border,
  },
  statValue: { fontSize: 24, fontWeight: '800', color: colors.text, lineHeight: 30 },
  statLabel: { fontSize: typography.fontSizeXS, color: colors.textMuted, marginTop: 2 },
  sectionLabel: {
    fontSize: typography.fontSizeXS, color: colors.textMuted,
    fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.8,
  },
  dimBars: { gap: spacing.md },
  dnaCard: {
    backgroundColor: 'rgba(124,92,252,0.12)',
    borderRadius: radius.xl, padding: spacing.lg,
    borderWidth: 1, borderColor: 'rgba(124,92,252,0.3)', gap: spacing.sm,
  },
  dnaBadge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(124,92,252,0.2)',
    borderRadius: radius.pill, paddingHorizontal: spacing.sm, paddingVertical: 4,
    borderWidth: 1, borderColor: 'rgba(124,92,252,0.3)',
  },
  dnaBadgeText: { fontSize: 9, fontWeight: '800', color: colors.primary, letterSpacing: 1 },
  dnaArchetype: { fontSize: 28, fontWeight: '800', color: colors.text, lineHeight: 36, letterSpacing: -0.4 },
  dnaSub: { fontSize: typography.fontSizeXS, color: colors.textMuted, lineHeight: 17 },
  upgradeCard: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.md,
    backgroundColor: 'rgba(124,92,252,0.08)',
    borderRadius: radius.xl, padding: spacing.md,
    borderWidth: 1, borderColor: 'rgba(124,92,252,0.2)',
  },
  upgradeLeft: { flex: 1, gap: 4 },
  upgradeTitle: { fontSize: typography.fontSizeSM, fontWeight: '700', color: colors.textSecondary },
  upgradeSub: { fontSize: typography.fontSizeXS, color: colors.textMuted, lineHeight: 17 },
  upgradeArrow: { fontSize: 20, color: colors.primary },
  emptyState: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.xl },
  emptyEmoji: { fontSize: 40 },
  emptyTitle: { fontSize: typography.fontSizeLG, fontWeight: '800', color: colors.text },
  emptySub: { fontSize: typography.fontSizeSM, color: colors.textMuted, textAlign: 'center', lineHeight: 20 },
});
