import React, { useRef, useEffect } from 'react';
import {
  View, Text, StyleSheet, Pressable, Animated, Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { colors, spacing, radius, typography } from '../theme';

const { width } = Dimensions.get('window');

const STATS = [
  { value: '500K+', label: 'games' },
  { value: '12',    label: 'dimensions' },
  { value: '↑',     label: 'gets smarter' },
];

interface Props {
  onStart: () => void;
}

export default function HookScreen({ onStart }: Props) {
  const fadeAnim  = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const orbAnim   = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim,  { toValue: 1, duration: 700, useNativeDriver: true }),
      Animated.spring(slideAnim, { toValue: 0, tension: 60, friction: 10, useNativeDriver: true }),
      Animated.loop(
        Animated.sequence([
          Animated.timing(orbAnim, { toValue: 1, duration: 3000, useNativeDriver: true }),
          Animated.timing(orbAnim, { toValue: 0, duration: 3000, useNativeDriver: true }),
        ])
      ),
    ]).start();
  }, []);

  const orbOpacity = orbAnim.interpolate({ inputRange: [0, 1], outputRange: [0.4, 0.65] });
  const orbScale   = orbAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 1.15] });

  return (
    <SafeAreaView style={s.container} edges={['top', 'bottom']}>
      <LinearGradient colors={['#080B14', '#0D0A20', '#080B14']} style={StyleSheet.absoluteFill} />

      {/* Orb */}
      <Animated.View
        style={[s.orb, { opacity: orbOpacity, transform: [{ scale: orbScale }] }]}
        pointerEvents="none"
      />

      <Animated.View style={[s.content, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>

        {/* Badge */}
        <View style={s.badge}>
          <View style={s.badgeDot} />
          <Text style={s.badgeText}>AI-POWERED · TASTE LEARNING</Text>
        </View>

        {/* Controller */}
        <Text style={s.emoji}>🎮</Text>

        {/* Headline */}
        <Text style={s.headline}>Find your next{'\n'}favorite game.</Text>

        {/* Sub */}
        <Text style={s.sub}>Every swipe teaches it your exact taste.</Text>

        {/* Stats */}
        <View style={s.stats}>
          {STATS.map((stat) => (
            <View key={stat.label} style={s.stat}>
              <Text style={s.statValue}>{stat.value}</Text>
              <Text style={s.statLabel}>{stat.label}</Text>
            </View>
          ))}
        </View>

        {/* CTA */}
        <Pressable
          style={s.cta}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            onStart();
          }}
        >
          <LinearGradient
            colors={['#9B7BFF', '#7C5CFC', '#5E3ED6']}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
            style={s.ctaGradient}
          >
            <Text style={s.ctaText}>Start tuning my taste</Text>
          </LinearGradient>
        </Pressable>

        {/* Guarantee */}
        <Text style={s.guarantee}>✦ The more you play, the better it gets</Text>

      </Animated.View>
    </SafeAreaView>
  );
}

const ORB_SIZE = width * 1.1;

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center' },
  orb: {
    position: 'absolute',
    width: ORB_SIZE,
    height: ORB_SIZE,
    borderRadius: ORB_SIZE / 2,
    backgroundColor: colors.primary,
    top: -ORB_SIZE * 0.55,
    alignSelf: 'center',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 120,
    elevation: 0,
  },
  content: {
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    gap: spacing.md,
  },
  badge: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: 'rgba(124,92,252,0.15)',
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md, paddingVertical: 6,
    borderWidth: 1, borderColor: 'rgba(124,92,252,0.3)',
  },
  badgeDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.primary },
  badgeText: { fontSize: typography.fontSizeXS, fontWeight: '800', color: colors.primary, letterSpacing: 1 },
  emoji: { fontSize: 52, marginTop: spacing.sm },
  headline: {
    fontSize: 38, fontWeight: '800', color: colors.text,
    textAlign: 'center', lineHeight: 50, letterSpacing: -0.8,
  },
  sub: {
    fontSize: typography.fontSizeMD, color: colors.textSecondary,
    textAlign: 'center', lineHeight: 22,
  },
  stats: {
    flexDirection: 'row', gap: spacing.xl,
    marginTop: spacing.sm,
  },
  stat: { alignItems: 'center', gap: 4 },
  statValue: { fontSize: 22, fontWeight: '800', color: colors.text, lineHeight: 28 },
  statLabel: { fontSize: typography.fontSizeXS, color: colors.textMuted, fontWeight: '600' },
  cta: {
    width: '100%', borderRadius: radius.pill, overflow: 'hidden',
    shadowColor: colors.primary, shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4, shadowRadius: 16, elevation: 8,
    marginTop: spacing.sm,
  },
  ctaGradient: {
    paddingVertical: 16, alignItems: 'center',
  },
  ctaText: { fontSize: typography.fontSizeMD, fontWeight: '800', color: '#fff', letterSpacing: 0.2 },
  guarantee: {
    fontSize: typography.fontSizeXS, color: colors.textMuted,
    fontWeight: '600', letterSpacing: 0.3,
  },
});
