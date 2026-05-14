import React, { useState, useRef, useCallback, useEffect, useMemo } from 'react';
import {
  View, Text, StyleSheet, FlatList, Pressable, Animated,
  Dimensions, LayoutAnimation, UIManager, Platform, Modal, Image,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, spacing, radius, typography } from '../theme';
import { Game } from '../types/game';
import { useFeed, FeedCard } from '../store/feed';
import { useTasteProfile } from '../store/tasteProfile';
import { useLibrary, GameShelf } from '../store/library';
import { useOnboarding } from '../store/onboarding';
import { usePremium } from '../store/premium';
import { useApp } from '../store/app';
import { TasteVector } from '../engine/dimensions';
import { fetchAllGames } from '../lib/gameApi';
import { buildUserVectorFromGenres } from '../lib/userVector';
import BacklogAddSheet from './BacklogAddSheet';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const { width } = Dimensions.get('window');
const SWIPE_THRESHOLD = width * 0.3;

// ─── Helpers ──────────────────────────────────────────────────────────────────

// buildUserVectorFromGenres is in src/lib/userVector.ts

// ─── Platform badge ───────────────────────────────────────────────────────────

function PlatformBadge({ platform }: { platform: string }) {
  return (
    <View style={pb.badge}>
      <Text style={pb.text}>{platform}</Text>
    </View>
  );
}

const pb = StyleSheet.create({
  badge: {
    backgroundColor: 'rgba(124,92,252,0.25)',
    borderRadius: 6,
    paddingHorizontal: 6, paddingVertical: 3,
    borderWidth: 1, borderColor: 'rgba(124,92,252,0.4)',
  },
  text: { fontSize: 9, fontWeight: '700', color: '#B89EFF' },
});

// ─── Aha moment card ──────────────────────────────────────────────────────────

function AhaMomentCard({ signalCount, onContinue }: { signalCount: number; onContinue: () => void }) {
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(anim, { toValue: 1, useNativeDriver: true, tension: 70, friction: 11 }).start();
  }, []);
  return (
    <Animated.View style={[aha.card, {
      opacity: anim,
      transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [-20, 0] }) }],
    }]}>
      <View style={aha.badge}>
        <View style={aha.badgeDot} />
        <Text style={aha.badgeText}>TASTE PROFILE FORMING</Text>
      </View>
      <Text style={aha.title}>Your taste engine is calibrating.</Text>
      <Text style={aha.sub}>{signalCount} signals in — your matches are getting sharper every session.</Text>
      <Pressable style={aha.cta} onPress={onContinue}>
        <Text style={aha.ctaText}>See better matches →</Text>
      </Pressable>
    </Animated.View>
  );
}

const aha = StyleSheet.create({
  card: {
    marginHorizontal: spacing.md, marginTop: spacing.md,
    backgroundColor: 'rgba(124,92,252,0.12)',
    borderRadius: radius.xl, padding: spacing.lg,
    borderWidth: 1, borderColor: 'rgba(124,92,252,0.3)', gap: spacing.sm,
  },
  badge: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(124,92,252,0.2)',
    borderRadius: radius.pill, paddingHorizontal: spacing.sm, paddingVertical: 4,
    borderWidth: 1, borderColor: 'rgba(124,92,252,0.3)',
  },
  badgeDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.primary },
  badgeText: { fontSize: 9, fontWeight: '800', color: colors.primary, letterSpacing: 0.8 },
  title: { fontSize: typography.fontSizeLG, fontWeight: '800', color: colors.text, lineHeight: 24 },
  sub: { fontSize: typography.fontSizeSM, color: colors.textSecondary, lineHeight: 20 },
  cta: {
    backgroundColor: colors.primary, borderRadius: radius.pill,
    paddingVertical: 12, alignItems: 'center',
  },
  ctaText: { fontSize: typography.fontSizeSM, fontWeight: '800', color: '#fff' },
});

// ─── Game card ────────────────────────────────────────────────────────────────

function GameCard({
  card,
  onAdd,
  onSkip,
  onLongPressAdd,
}: {
  card:           FeedCard;
  onAdd:          () => void;
  onSkip:         () => void;
  onLongPressAdd: () => void;
}) {
  const { scoredGame, action } = card;
  const translateX = useRef(new Animated.Value(0)).current;
  const isSaved = action === 'saved';

  const panHandlers = useRef({
    onMoveShouldSet: (_: unknown, g: { dx: number; dy: number }) =>
      Math.abs(g.dx) > 6 && Math.abs(g.dy) < 40,
    onMove: (_: unknown, g: { dx: number }) => translateX.setValue(g.dx),
    onRelease: (_: unknown, g: { dx: number }) => {
      if (g.dx > SWIPE_THRESHOLD) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        Animated.timing(translateX, { toValue: width, duration: 200, useNativeDriver: true }).start(onAdd);
      } else if (g.dx < -SWIPE_THRESHOLD) {
        Animated.timing(translateX, { toValue: -width, duration: 180, useNativeDriver: true }).start(onSkip);
      } else {
        Animated.spring(translateX, { toValue: 0, tension: 150, friction: 12, useNativeDriver: true }).start();
      }
    },
  }).current;

  const cardOpacity = translateX.interpolate({
    inputRange: [-SWIPE_THRESHOLD, 0, SWIPE_THRESHOLD],
    outputRange: [0.85, 1, 0.85], extrapolate: 'clamp',
  });
  const rightPillOpacity = translateX.interpolate({
    inputRange: [0, SWIPE_THRESHOLD / 2], outputRange: [0, 1], extrapolate: 'clamp',
  });
  const leftPillOpacity = translateX.interpolate({
    inputRange: [-SWIPE_THRESHOLD / 2, 0], outputRange: [1, 0], extrapolate: 'clamp',
  });

  if (action === 'dismissed') return null;

  const displayPlatforms = scoredGame.platforms.slice(0, 3);

  return (
    <Animated.View style={[gc.card, { transform: [{ translateX }], opacity: cardOpacity }]}>
      {/* Swipe pills */}
      <Animated.View style={[gc.swipePill, gc.swipePillRight, { opacity: rightPillOpacity }]}>
        <Text style={gc.swipePillText}>+ Add to Backlog</Text>
      </Animated.View>
      <Animated.View style={[gc.swipePill, gc.swipePillLeft, { opacity: leftPillOpacity }]}>
        <Text style={gc.swipePillText}>✕ Skip</Text>
      </Animated.View>

      {/* Cover image */}
      <View style={gc.coverWrap}>
        {scoredGame.coverUrl ? (
          <Image source={{ uri: scoredGame.coverUrl }} style={gc.coverImg} resizeMode="cover" />
        ) : (
          <View style={[gc.coverImg, gc.coverPlaceholder]}>
            <Text style={gc.coverPlaceholderText}>🎮</Text>
          </View>
        )}
        {/* Gradient overlay */}
        <View style={gc.coverGradient} />

        {/* Genre badge (top-left) */}
        {scoredGame.genres[0] && (
          <View style={gc.genrePill}>
            <Text style={gc.genrePillText}>{scoredGame.genres[0]}</Text>
          </View>
        )}

        {/* Platform badges (top-right) */}
        <View style={gc.platformRow}>
          {displayPlatforms.map((p) => <PlatformBadge key={p} platform={p} />)}
        </View>

        {isSaved && (
          <View style={gc.savedBadge}>
            <Text style={gc.savedBadgeText}>✓ In Backlog</Text>
          </View>
        )}
      </View>

      {/* Body */}
      <View style={gc.body}>
        {/* Match reason */}
        <View style={gc.matchCard}>
          <Text style={gc.matchReason} numberOfLines={2}>{scoredGame.matchReason}</Text>
        </View>

        <Text style={gc.title}>{scoredGame.title}</Text>
        <Text style={gc.meta}>
          {scoredGame.releaseYear ? `${scoredGame.releaseYear} · ` : ''}
          {scoredGame.rating ? `⭐ ${scoredGame.rating.toFixed(1)}` : ''}
        </Text>

        {/* Actions */}
        <View style={gc.actions}>
          <Pressable
            style={[gc.btnAdd, isSaved && gc.btnAdded]}
            onPress={onAdd}
            onLongPress={onLongPressAdd}
          >
            <Text style={gc.btnAddText}>{isSaved ? '✓ In Backlog' : '🎮 Add to Backlog'}</Text>
          </Pressable>
          <Pressable style={gc.btnSkip} onPress={onSkip}>
            <Text style={gc.btnSkipText}>✕ Skip</Text>
          </Pressable>
        </View>
      </View>
    </Animated.View>
  );
}

const gc = StyleSheet.create({
  card: {
    backgroundColor: colors.card, borderRadius: radius.xl, overflow: 'hidden',
    borderWidth: 1, borderColor: colors.borderSubtle,
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25, shadowRadius: 12, elevation: 6,
    position: 'relative',
  },
  swipePill: {
    position: 'absolute', top: spacing.md, zIndex: 10,
    paddingHorizontal: spacing.md, paddingVertical: 7,
    borderRadius: radius.pill, borderWidth: 1.5,
  },
  swipePillRight: {
    left: spacing.md,
    backgroundColor: 'rgba(76,175,125,0.2)', borderColor: colors.success,
  },
  swipePillLeft: {
    right: spacing.md,
    backgroundColor: 'rgba(232,85,85,0.2)', borderColor: colors.error,
  },
  swipePillText: { fontSize: typography.fontSizeSM, fontWeight: '800', color: '#fff' },
  coverWrap: { height: 280, position: 'relative' },
  coverImg:  { width: '100%', height: 280 },
  coverPlaceholder: {
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center', justifyContent: 'center',
  },
  coverPlaceholderText: { fontSize: 64 },
  coverGradient: {
    position: 'absolute', bottom: 0, left: 0, right: 0, height: 80,
    backgroundColor: 'transparent',
  },
  genrePill: {
    position: 'absolute', top: spacing.sm, left: spacing.sm,
    backgroundColor: 'rgba(0,212,255,0.2)',
    paddingHorizontal: spacing.sm, paddingVertical: 4,
    borderRadius: radius.pill,
    borderWidth: 1, borderColor: 'rgba(0,212,255,0.4)',
  },
  genrePillText: { fontSize: 10, color: colors.secondary, fontWeight: '700' },
  platformRow: {
    position: 'absolute', top: spacing.sm, right: spacing.sm,
    flexDirection: 'row', gap: 4,
  },
  savedBadge: {
    position: 'absolute', bottom: spacing.sm, right: spacing.sm,
    backgroundColor: colors.success,
    paddingHorizontal: spacing.sm, paddingVertical: 5, borderRadius: radius.pill,
  },
  savedBadgeText: { fontSize: 10, fontWeight: '700', color: '#fff' },
  body: { padding: spacing.md, gap: spacing.sm },
  matchCard: {
    backgroundColor: 'rgba(124,92,252,0.12)',
    borderRadius: radius.md, paddingHorizontal: spacing.sm, paddingVertical: 9,
    borderWidth: 1, borderColor: 'rgba(124,92,252,0.2)',
  },
  matchReason: {
    fontSize: typography.fontSizeXS, color: colors.textSecondary,
    lineHeight: 18, fontStyle: 'italic',
  },
  title: {
    fontSize: typography.fontSizeXL, fontWeight: '800', color: colors.text,
    letterSpacing: -0.3, lineHeight: 28,
  },
  meta: { fontSize: typography.fontSizeXS, color: colors.textMuted },
  actions: { flexDirection: 'row', gap: spacing.sm },
  btnAdd: {
    flex: 1, backgroundColor: colors.primary, borderRadius: radius.pill,
    paddingVertical: 12, alignItems: 'center',
  },
  btnAdded: { backgroundColor: colors.success },
  btnAddText: { fontSize: typography.fontSizeSM, fontWeight: '700', color: '#fff' },
  btnSkip: {
    flex: 1, backgroundColor: colors.surface, borderRadius: radius.pill,
    paddingVertical: 12, alignItems: 'center',
    borderWidth: 1, borderColor: colors.border,
  },
  btnSkipText: { fontSize: typography.fontSizeSM, color: colors.textSecondary, fontWeight: '600' },
});

// ─── Header ───────────────────────────────────────────────────────────────────

function FeedHeader({ signalCount }: { signalCount: number }) {
  return (
    <View style={hdr.wrap}>
      <View style={hdr.left}>
        <View style={hdr.titleRow}>
          <Text style={hdr.title}>My Next Game</Text>
          {signalCount > 0 && (
            <View style={hdr.liveBadge}>
              <View style={hdr.liveDot} />
              <Text style={hdr.liveText}>LIVE</Text>
            </View>
          )}
        </View>
        <Text style={hdr.sub}>
          {signalCount > 0
            ? `🎮 ${signalCount} signals · personalizing`
            : 'Rate games to sharpen your recommendations'}
        </Text>
      </View>
    </View>
  );
}

const hdr = StyleSheet.create({
  wrap: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: spacing.md, paddingVertical: spacing.md,
    borderBottomWidth: 1, borderBottomColor: colors.border,
  },
  left: { flex: 1 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: 3 },
  title: { fontSize: typography.fontSizeXXL, fontWeight: '800', color: colors.text, lineHeight: 34, letterSpacing: -0.5 },
  liveBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: 'rgba(76,175,125,0.12)',
    borderRadius: radius.pill, paddingHorizontal: 7, paddingVertical: 3,
    borderWidth: 1, borderColor: 'rgba(76,175,125,0.3)',
  },
  liveDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: colors.success },
  liveText: { fontSize: 9, fontWeight: '800', color: colors.success, letterSpacing: 0.8 },
  sub: { fontSize: typography.fontSizeXS, color: colors.textMuted },
});

// ─── Paywall prompt card ──────────────────────────────────────────────────────

function PaywallPromptCard({ onUpgrade }: { onUpgrade: () => void }) {
  return (
    <View style={pwp.card}>
      <View style={pwp.badge}>
        <Text style={pwp.badgeText}>✦ YOUR TASTE IS TAKING SHAPE</Text>
      </View>
      <Text style={pwp.title}>Unlock precision mode</Text>
      <Text style={pwp.sub}>Unlimited personalized feed, mood search, and hidden indie gems.</Text>
      <Pressable style={pwp.btn} onPress={onUpgrade}>
        <Text style={pwp.btnText}>Upgrade · from $3.33/mo</Text>
      </Pressable>
    </View>
  );
}

const pwp = StyleSheet.create({
  card: {
    marginHorizontal: spacing.md, marginTop: spacing.md,
    backgroundColor: 'rgba(124,92,252,0.1)',
    borderRadius: radius.xl, padding: spacing.lg,
    borderWidth: 1, borderColor: 'rgba(124,92,252,0.35)',
    gap: spacing.sm,
    shadowColor: colors.primary, shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2, shadowRadius: 16, elevation: 8,
  },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(124,92,252,0.2)',
    borderRadius: radius.pill, paddingHorizontal: spacing.sm, paddingVertical: 4,
    borderWidth: 1, borderColor: 'rgba(124,92,252,0.3)',
  },
  badgeText: { fontSize: 9, fontWeight: '800', color: colors.primary, letterSpacing: 1 },
  title: { fontSize: typography.fontSizeLG, fontWeight: '800', color: colors.text, lineHeight: 24 },
  sub: { fontSize: typography.fontSizeSM, color: colors.textSecondary, lineHeight: 20 },
  btn: {
    backgroundColor: colors.primary, borderRadius: radius.pill,
    paddingVertical: 12, alignItems: 'center',
  },
  btnText: { fontSize: typography.fontSizeSM, fontWeight: '700', color: '#fff' },
});

// ─── Main screen ──────────────────────────────────────────────────────────────

export default function HomeScreen({ onShowPaywall }: { onShowPaywall?: () => void }) {
  const [showAha, setShowAha]         = useState(false);
  const [paywallPrompt, setPaywallPrompt] = useState(false);
  const [addSheetGame, setAddSheetGame] = useState<{ id: string; title: string; coverUrl?: string; genres: string[] } | null>(null);
  const ahaShown      = useRef(false);
  const convTriggered = useRef(false);
  const [games, setGames]  = useState<import('../types/game').Game[]>([]);
  const [sessionInteractions, setSessionInteractions] = useState(0);

  const { selectedGenres, playStyle } = useOnboarding();
  const { cluster, signalCount, recordSignal } = useTasteProfile();
  const { cards, buildFeed, setAction, refreshFeed } = useFeed();
  const { addGame, isInLibrary } = useLibrary();
  const { isPremium } = usePremium();

  const userVector = useMemo(
    () => buildUserVectorFromGenres(selectedGenres, playStyle),
    [selectedGenres, playStyle]
  );

  useEffect(() => {
    fetchAllGames().then(setGames);
  }, []);

  useEffect(() => {
    if (games.length > 0) {
      buildFeed(games, userVector, cluster);
    }
  }, [games, cluster]);

  // First-session aha moment
  useEffect(() => {
    if (ahaShown.current || isPremium) return;
    if (sessionInteractions >= 8) {
      ahaShown.current = true;
      setShowAha(true);
    }
  }, [sessionInteractions, isPremium]);

  // Conversion trigger
  useEffect(() => {
    if (convTriggered.current || isPremium) return;
    if (sessionInteractions >= 15) {
      convTriggered.current = true;
      setPaywallPrompt(true);
    }
  }, [sessionInteractions, isPremium]);

  const visible = cards.filter((c) => c.action !== 'dismissed');

  const handleAdd = useCallback((card: FeedCard) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setAction(card.scoredGame.id, 'saved');
    addGame({
      gameId:   card.scoredGame.id,
      title:    card.scoredGame.title,
      coverUrl: card.scoredGame.coverUrl,
      genres:   card.scoredGame.genres,
      shelf:    'want_to_play',
    });
    recordSignal({ id: card.scoredGame.id, tasteVector: card.scoredGame.tasteVector }, 'save');
    setSessionInteractions((n) => n + 1);
  }, [setAction, addGame, recordSignal]);

  const handleSkip = useCallback((card: FeedCard) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setAction(card.scoredGame.id, 'dismissed');
    recordSignal({ id: card.scoredGame.id, tasteVector: card.scoredGame.tasteVector }, 'skip');
    setSessionInteractions((n) => n + 1);
  }, [setAction, recordSignal]);

  const handleLongPressAdd = useCallback((card: FeedCard) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setAddSheetGame({
      id:       card.scoredGame.id,
      title:    card.scoredGame.title,
      coverUrl: card.scoredGame.coverUrl,
      genres:   card.scoredGame.genres,
    });
  }, []);

  return (
    <SafeAreaView style={s.container} edges={['top']}>
      <FeedHeader signalCount={signalCount} />

      {visible.length === 0 ? (
        <View style={s.empty}>
          <Text style={s.emptyEmoji}>🎮</Text>
          <Text style={s.emptyTitle}>You've seen everything!</Text>
          <Text style={s.emptySub}>Rate games you've played to unlock fresh, precisely-tuned matches.</Text>
          <Pressable style={s.refreshBtn} onPress={() => refreshFeed(games, userVector, cluster)}>
            <Text style={s.refreshBtnText}>Find new matches</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={cards}
          keyExtractor={(c) => c.scoredGame.id}
          ListHeaderComponent={
            <>
              {showAha && (
                <AhaMomentCard
                  signalCount={signalCount}
                  onContinue={() => {
                    setShowAha(false);
                    refreshFeed(games, userVector, cluster);
                  }}
                />
              )}
              {paywallPrompt && !isPremium && (
                <PaywallPromptCard onUpgrade={() => { setPaywallPrompt(false); onShowPaywall?.(); }} />
              )}
            </>
          }
          renderItem={({ item }) => {
            if (item.action === 'dismissed') return null;
            return (
              <GameCard
                card={item}
                onAdd={() => handleAdd(item)}
                onSkip={() => handleSkip(item)}
                onLongPressAdd={() => handleLongPressAdd(item)}
              />
            );
          }}
          contentContainerStyle={s.list}
          showsVerticalScrollIndicator={false}
          ItemSeparatorComponent={() => <View style={{ height: spacing.lg }} />}
        />
      )}

      {addSheetGame && (
        <BacklogAddSheet
          game={addSheetGame}
          onSelect={(shelf) => {
            addGame({
              gameId:   addSheetGame.id,
              title:    addSheetGame.title,
              coverUrl: addSheetGame.coverUrl,
              genres:   addSheetGame.genres,
              shelf,
            });
            setAction(addSheetGame.id, 'saved');
            setAddSheetGame(null);
          }}
          onClose={() => setAddSheetGame(null)}
        />
      )}
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  list: { padding: spacing.md, paddingBottom: spacing.xxl },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.xl },
  emptyEmoji: { fontSize: 44, marginBottom: spacing.md },
  emptyTitle: { fontSize: typography.fontSizeXL, fontWeight: '800', color: colors.text, marginBottom: spacing.sm, textAlign: 'center' },
  emptySub: { fontSize: typography.fontSizeMD, color: colors.textSecondary, textAlign: 'center', lineHeight: 23, marginBottom: spacing.xl },
  refreshBtn: { backgroundColor: colors.primary, paddingHorizontal: spacing.xl, paddingVertical: spacing.md + 2, borderRadius: radius.pill },
  refreshBtnText: { fontSize: typography.fontSizeMD, fontWeight: '700', color: '#fff' },
});
