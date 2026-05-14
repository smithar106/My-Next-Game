import React from 'react';
import {
  View, Text, StyleSheet, ScrollView, Pressable,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { colors, spacing, radius, typography } from '../theme';
import { useOnboarding } from '../store/onboarding';

const GENRES = [
  'Action', 'RPG', 'Strategy', 'Horror', 'Indie', 'Shooter',
  'Puzzle', 'Open World', 'Platformer', 'Sports', 'Simulation', 'Fighting',
];

const PLAY_STYLES = [
  { key: 'casual',   label: 'Casual',   sub: 'Fun & relaxed' },
  { key: 'regular',  label: 'Regular',  sub: 'A few hours/week' },
  { key: 'hardcore', label: 'Hardcore', sub: 'Games are life' },
];

interface Props {
  onComplete: () => void;
}

export default function GenrePickScreen({ onComplete }: Props) {
  const { selectedGenres, playStyle, toggleGenre, setPlayStyle } = useOnboarding();

  const canContinue = selectedGenres.length > 0 || playStyle != null;

  return (
    <SafeAreaView style={s.container} edges={['top', 'bottom']}>
      <LinearGradient colors={['#080B14', '#0D0A20']} style={StyleSheet.absoluteFill} />

      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>

        {/* Header */}
        <Text style={s.title}>What do you love{'\n'}playing?</Text>
        <Text style={s.sub}>Pick as many genres as you want.</Text>

        {/* Genre grid */}
        <View style={s.grid}>
          {GENRES.map((genre) => {
            const selected = selectedGenres.includes(genre);
            return (
              <Pressable
                key={genre}
                style={[s.chip, selected && s.chipSelected]}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  toggleGenre(genre);
                }}
              >
                <Text style={[s.chipText, selected && s.chipTextSelected]}>{genre}</Text>
              </Pressable>
            );
          })}
        </View>

        {/* Play style */}
        <Text style={s.sectionLabel}>Your play style</Text>
        <View style={s.playStyleRow}>
          {PLAY_STYLES.map((ps) => {
            const active = playStyle === ps.key;
            return (
              <Pressable
                key={ps.key}
                style={[s.playStyleCard, active && s.playStyleCardActive]}
                onPress={() => {
                  Haptics.selectionAsync();
                  setPlayStyle(ps.key);
                }}
              >
                <Text style={[s.playStyleLabel, active && s.playStyleLabelActive]}>{ps.label}</Text>
                <Text style={s.playStyleSub}>{ps.sub}</Text>
              </Pressable>
            );
          })}
        </View>

        {/* CTA */}
        <Pressable
          style={[s.cta, !canContinue && s.ctaDim]}
          disabled={!canContinue}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            onComplete();
          }}
        >
          <Text style={s.ctaText}>Build my first matches →</Text>
        </Pressable>

      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scroll: { paddingHorizontal: spacing.xl, paddingTop: spacing.xl, paddingBottom: spacing.xxl, gap: spacing.lg },
  title: {
    fontSize: 32, fontWeight: '800', color: colors.text,
    lineHeight: 42, letterSpacing: -0.6,
  },
  sub: { fontSize: typography.fontSizeMD, color: colors.textSecondary, lineHeight: 22, marginTop: -spacing.sm },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    paddingHorizontal: spacing.md, paddingVertical: 10,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.1)',
  },
  chipSelected: {
    backgroundColor: 'rgba(124,92,252,0.2)',
    borderColor: colors.primary,
  },
  chipText: { fontSize: typography.fontSizeSM, color: colors.textSecondary, fontWeight: '600' },
  chipTextSelected: { color: colors.primary },
  sectionLabel: {
    fontSize: typography.fontSizeXS, color: colors.textMuted,
    fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.8,
    marginTop: spacing.sm,
  },
  playStyleRow: { flexDirection: 'row', gap: spacing.sm },
  playStyleCard: {
    flex: 1, padding: spacing.md,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: radius.lg,
    borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.08)',
    gap: 4,
  },
  playStyleCardActive: {
    backgroundColor: 'rgba(124,92,252,0.15)',
    borderColor: colors.primary,
  },
  playStyleLabel: { fontSize: typography.fontSizeSM, fontWeight: '700', color: colors.textSecondary },
  playStyleLabelActive: { color: colors.primary },
  playStyleSub: { fontSize: typography.fontSizeXS, color: colors.textMuted, lineHeight: 16 },
  cta: {
    backgroundColor: colors.primary,
    borderRadius: radius.pill,
    paddingVertical: 16, alignItems: 'center',
    marginTop: spacing.sm,
    shadowColor: colors.primary, shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35, shadowRadius: 14, elevation: 8,
  },
  ctaDim: { opacity: 0.4 },
  ctaText: { fontSize: typography.fontSizeMD, fontWeight: '800', color: '#fff' },
});
