import React, { useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, Pressable, Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { colors, spacing, radius, typography } from '../theme';
import { useLibrary, BacklogEntry, GameShelf } from '../store/library';

const SHELVES: { shelf: GameShelf; label: string; emoji: string }[] = [
  { shelf: 'want_to_play', label: 'Want to Play', emoji: '🎮' },
  { shelf: 'playing',      label: 'Playing',      emoji: '▶️' },
  { shelf: 'completed',    label: 'Completed ✓',  emoji: '🏆' },
];

function StarRow({ rating, onRate }: { rating?: number; onRate: (r: 1|2|3|4|5) => void }) {
  return (
    <View style={star.row}>
      {([1, 2, 3, 4, 5] as const).map((n) => (
        <Pressable key={n} onPress={() => onRate(n)} hitSlop={6}>
          <Text style={[star.s, n <= (rating ?? 0) && star.sActive]}>★</Text>
        </Pressable>
      ))}
    </View>
  );
}

const star = StyleSheet.create({
  row: { flexDirection: 'row', gap: 2 },
  s:      { fontSize: 14, color: colors.border },
  sActive:{ color: '#FFD166' },
});

function EntryRow({ entry, onRate, onMove, onRemove }: {
  entry:    BacklogEntry;
  onRate:   (r: 1|2|3|4|5) => void;
  onMove:   (shelf: GameShelf) => void;
  onRemove: () => void;
}) {
  return (
    <View style={er.row}>
      <View style={er.cover}>
        {entry.coverUrl ? (
          <Image source={{ uri: entry.coverUrl }} style={er.coverImg} resizeMode="cover" />
        ) : (
          <View style={[er.coverImg, er.coverPlaceholder]}>
            <Text style={er.coverEmoji}>🎮</Text>
          </View>
        )}
      </View>
      <View style={er.info}>
        <Text style={er.title} numberOfLines={2}>{entry.title}</Text>
        <Text style={er.genres}>{entry.genres.slice(0, 2).join(', ')}</Text>
        {entry.shelf === 'completed' && (
          <>
            <StarRow rating={entry.userRating} onRate={onRate} />
            {entry.hoursPlayed != null && (
              <Text style={er.hours}>{entry.hoursPlayed}h played</Text>
            )}
          </>
        )}
      </View>
      <Pressable
        style={er.removeBtn}
        onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); onRemove(); }}
        hitSlop={12}
      >
        <Text style={er.removeText}>✕</Text>
      </Pressable>
    </View>
  );
}

const er = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start', paddingVertical: spacing.sm },
  cover: { width: 52, height: 72, borderRadius: radius.md, overflow: 'hidden', flexShrink: 0 },
  coverImg: { width: 52, height: 72 },
  coverPlaceholder: { backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' },
  coverEmoji: { fontSize: 22 },
  info: { flex: 1, gap: 4 },
  title: { fontSize: typography.fontSizeSM, fontWeight: '700', color: colors.text, lineHeight: 19 },
  genres: { fontSize: typography.fontSizeXS, color: colors.textMuted },
  hours: { fontSize: typography.fontSizeXS, color: colors.textMuted },
  removeBtn: { padding: 4 },
  removeText: { fontSize: 12, color: colors.textMuted },
});

function EmptyShelf({ shelf }: { shelf: GameShelf }) {
  const msgs: Record<GameShelf, { emoji: string; text: string }> = {
    want_to_play: { emoji: '🎮', text: 'No games in your wishlist yet. Swipe right on games you want to play!' },
    playing:      { emoji: '▶️', text: 'Mark a game as Playing when you pick it up.' },
    completed:    { emoji: '🏆', text: 'Games you finish will appear here. Rate them to sharpen your taste engine.' },
  };
  const m = msgs[shelf];
  return (
    <View style={es.wrap}>
      <Text style={es.emoji}>{m.emoji}</Text>
      <Text style={es.text}>{m.text}</Text>
    </View>
  );
}

const es = StyleSheet.create({
  wrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl, gap: spacing.sm },
  emoji: { fontSize: 40 },
  text: { fontSize: typography.fontSizeSM, color: colors.textMuted, textAlign: 'center', lineHeight: 20 },
});

export default function BacklogScreen() {
  const [activeShelf, setActiveShelf] = useState<GameShelf>('want_to_play');
  const { getShelf, rateGame, moveGame, removeGame } = useLibrary();
  const entries = getShelf(activeShelf);

  return (
    <SafeAreaView style={s.container} edges={['top']}>
      {/* Header */}
      <View style={s.header}>
        <Text style={s.title}>My Backlog</Text>
      </View>

      {/* Shelf tabs */}
      <View style={s.tabs}>
        {SHELVES.map((sh) => (
          <Pressable
            key={sh.shelf}
            style={[s.tab, activeShelf === sh.shelf && s.tabActive]}
            onPress={() => setActiveShelf(sh.shelf)}
          >
            <Text style={[s.tabText, activeShelf === sh.shelf && s.tabTextActive]}>
              {sh.label}
            </Text>
          </Pressable>
        ))}
      </View>

      {entries.length === 0 ? (
        <EmptyShelf shelf={activeShelf} />
      ) : (
        <FlatList
          data={entries}
          keyExtractor={(e) => e.gameId}
          renderItem={({ item }) => (
            <EntryRow
              entry={item}
              onRate={(r) => rateGame(item.gameId, r)}
              onMove={(shelf) => moveGame(item.gameId, shelf)}
              onRemove={() => removeGame(item.gameId)}
            />
          )}
          ItemSeparatorComponent={() => <View style={s.separator} />}
          contentContainerStyle={s.list}
          showsVerticalScrollIndicator={false}
        />
      )}
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    paddingHorizontal: spacing.md, paddingTop: spacing.md, paddingBottom: spacing.sm,
    borderBottomWidth: 1, borderBottomColor: colors.border,
  },
  title: { fontSize: typography.fontSizeXXL, fontWeight: '800', color: colors.text, lineHeight: 34, letterSpacing: -0.5 },
  tabs: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: colors.border },
  tab: {
    flex: 1, paddingVertical: spacing.md, alignItems: 'center',
    borderBottomWidth: 2, borderBottomColor: 'transparent',
  },
  tabActive: { borderBottomColor: colors.primary },
  tabText: { fontSize: typography.fontSizeXS, fontWeight: '700', color: colors.textMuted },
  tabTextActive: { color: colors.primary },
  list: { paddingHorizontal: spacing.md, paddingBottom: spacing.xxl },
  separator: { height: 1, backgroundColor: colors.border },
});
