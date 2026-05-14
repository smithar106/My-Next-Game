import React, { useState, useRef, useCallback, useEffect, useMemo } from 'react';
import {
  View, Text, StyleSheet, TextInput, Pressable, FlatList, Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { colors, spacing, radius, typography } from '../theme';
import { Game } from '../types/game';
import { searchGames, fetchAllGames } from '../lib/gameApi';
import { moodSearch, isMoodQuery, MOOD_CHIP_MAP } from '../engine/moodSearch';
import { useTasteProfile } from '../store/tasteProfile';
import { useOnboarding } from '../store/onboarding';
import { useLibrary } from '../store/library';
import { usePremium } from '../store/premium';
import { buildUserVectorFromGenres } from '../lib/userVector';

const MOOD_CHIPS = [
  'Quick session ⚡',
  'Epic adventure 🗺️',
  'Chill out 😌',
  'Challenge me 💀',
  'Scary night 👻',
  'Creative mode 🔨',
];

function GameResultRow({ game, onAdd, inLibrary }: { game: Game; onAdd: () => void; inLibrary: boolean }) {
  return (
    <View style={r.row}>
      <View style={r.cover}>
        {game.coverUrl ? (
          <Image source={{ uri: game.coverUrl }} style={r.coverImg} resizeMode="cover" />
        ) : (
          <View style={[r.coverImg, r.coverPlaceholder]}>
            <Text style={r.coverEmoji}>🎮</Text>
          </View>
        )}
      </View>
      <View style={r.info}>
        <Text style={r.title} numberOfLines={1}>{game.title}</Text>
        <Text style={r.meta}>
          {game.releaseYear ? `${game.releaseYear} · ` : ''}
          {game.genres.slice(0, 2).join(', ')}
        </Text>
        <Text style={r.summary} numberOfLines={2}>{game.summary}</Text>
      </View>
      <Pressable style={[r.addBtn, inLibrary && r.addBtnDone]} onPress={onAdd}>
        <Text style={r.addBtnText}>{inLibrary ? '✓' : '+'}</Text>
      </Pressable>
    </View>
  );
}

const r = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start', paddingVertical: spacing.sm },
  cover: { width: 56, height: 76, borderRadius: radius.md, overflow: 'hidden', flexShrink: 0 },
  coverImg: { width: 56, height: 76 },
  coverPlaceholder: { backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' },
  coverEmoji: { fontSize: 24 },
  info: { flex: 1, gap: 3 },
  title: { fontSize: typography.fontSizeSM, fontWeight: '700', color: colors.text, lineHeight: 19 },
  meta: { fontSize: typography.fontSizeXS, color: colors.textMuted },
  summary: { fontSize: typography.fontSizeXS, color: colors.textSecondary, lineHeight: 17 },
  addBtn: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  addBtnDone: { backgroundColor: colors.success },
  addBtnText: { fontSize: 18, color: '#fff', fontWeight: '700', lineHeight: 22 },
});

export default function SearchScreen() {
  const [query,   setQuery]   = useState('');
  const [results, setResults] = useState<Game[]>([]);
  const [mood,    setMood]    = useState<string | null>(null);
  const [allGames, setAllGames] = useState<Game[]>([]);
  const debounce = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { cluster } = useTasteProfile();
  const { selectedGenres, playStyle } = useOnboarding();
  const { addGame, isInLibrary } = useLibrary();
  const { isPremium } = usePremium();

  const userVector = useMemo(
    () => buildUserVectorFromGenres(selectedGenres, playStyle),
    [selectedGenres, playStyle]
  );

  useEffect(() => { fetchAllGames().then(setAllGames); }, []);

  const handleSearch = useCallback((text: string) => {
    setQuery(text);
    setMood(null);
    if (debounce.current) clearTimeout(debounce.current);
    if (!text.trim()) { setResults([]); return; }
    debounce.current = setTimeout(async () => {
      if (isMoodQuery(text)) {
        const mood = moodSearch(text, allGames, userVector, cluster);
        setResults(mood.map((m) => m.game));
      } else {
        const r = await searchGames(text);
        setResults(r);
      }
    }, 350);
  }, [allGames, userVector, cluster]);

  const handleMoodChip = useCallback((chip: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setMood(chip);
    setQuery('');
    const moodResults = moodSearch(chip.toLowerCase(), allGames, userVector, cluster);
    setResults(moodResults.map((m) => m.game));
  }, [allGames, userVector, cluster]);

  const handleAdd = useCallback((game: Game) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    addGame({
      gameId: game.id, title: game.title, coverUrl: game.coverUrl,
      genres: game.genres, shelf: 'want_to_play',
    });
  }, [addGame]);

  const showResults = results.length > 0 || query.trim().length > 0 || mood != null;

  return (
    <SafeAreaView style={s.container} edges={['top']}>
      {/* Search bar */}
      <View style={s.searchWrap}>
        <Text style={s.searchIcon}>🔍</Text>
        <TextInput
          style={s.input}
          placeholder="Search by title, genre, or mood..."
          placeholderTextColor={colors.textMuted}
          value={query}
          onChangeText={handleSearch}
          returnKeyType="search"
          autoCorrect={false}
        />
        {query.length > 0 && (
          <Pressable onPress={() => { setQuery(''); setResults([]); setMood(null); }}>
            <Text style={s.clearBtn}>✕</Text>
          </Pressable>
        )}
      </View>

      <FlatList
        data={showResults ? results : []}
        keyExtractor={(g) => g.id}
        ListHeaderComponent={
          <View>
            {/* Mood chips */}
            <View style={s.moodSection}>
              <Text style={s.sectionLabel}>Find by mood</Text>
              <View style={s.moodChips}>
                {MOOD_CHIPS.map((chip) => (
                  <Pressable
                    key={chip}
                    style={[s.moodChip, mood === chip && s.moodChipActive]}
                    onPress={() => handleMoodChip(chip)}
                  >
                    <Text style={[s.moodChipText, mood === chip && s.moodChipTextActive]}>{chip}</Text>
                  </Pressable>
                ))}
              </View>
            </View>

            {showResults && results.length > 0 && (
              <Text style={s.sectionLabel}>
                {mood ? `${mood} picks` : `Results for "${query}"`}
              </Text>
            )}
            {showResults && results.length === 0 && query.trim().length > 0 && (
              <Text style={s.empty}>No results for "{query}"</Text>
            )}

            {/* Premium hidden gems teaser */}
            {!isPremium && !showResults && (
              <View style={s.gemsCard}>
                <Text style={s.gemsTitle}>🔒 Hidden gems</Text>
                <Text style={s.gemsSub}>Upgrade to discover obscure titles ranked precisely to your taste.</Text>
              </View>
            )}
          </View>
        }
        renderItem={({ item }) => (
          <GameResultRow
            game={item}
            onAdd={() => handleAdd(item)}
            inLibrary={isInLibrary(item.id)}
          />
        )}
        ItemSeparatorComponent={() => <View style={s.separator} />}
        contentContainerStyle={s.list}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      />
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  searchWrap: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.sm,
    margin: spacing.md,
    backgroundColor: colors.surface, borderRadius: radius.pill,
    paddingHorizontal: spacing.md, paddingVertical: 10,
    borderWidth: 1, borderColor: colors.border,
  },
  searchIcon: { fontSize: 14 },
  input: { flex: 1, fontSize: typography.fontSizeSM, color: colors.text, paddingVertical: 0 },
  clearBtn: { fontSize: 12, color: colors.textMuted, paddingLeft: spacing.sm },
  list: { paddingHorizontal: spacing.md, paddingBottom: spacing.xxl },
  moodSection: { marginBottom: spacing.lg },
  sectionLabel: {
    fontSize: typography.fontSizeXS, color: colors.textMuted,
    fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.8,
    marginBottom: spacing.sm,
  },
  moodChips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  moodChip: {
    paddingHorizontal: spacing.md, paddingVertical: 9,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1, borderColor: colors.border,
  },
  moodChipActive: {
    backgroundColor: 'rgba(124,92,252,0.2)', borderColor: colors.primary,
  },
  moodChipText: { fontSize: typography.fontSizeSM, color: colors.textSecondary, fontWeight: '600' },
  moodChipTextActive: { color: colors.primary },
  separator: { height: 1, backgroundColor: colors.border, marginVertical: spacing.xs },
  empty: { fontSize: typography.fontSizeSM, color: colors.textMuted, marginVertical: spacing.md },
  gemsCard: {
    backgroundColor: 'rgba(124,92,252,0.08)',
    borderRadius: radius.lg, padding: spacing.md,
    borderWidth: 1, borderColor: 'rgba(124,92,252,0.2)',
    gap: 6,
  },
  gemsTitle: { fontSize: typography.fontSizeSM, fontWeight: '700', color: colors.textSecondary },
  gemsSub: { fontSize: typography.fontSizeXS, color: colors.textMuted, lineHeight: 17 },
});
