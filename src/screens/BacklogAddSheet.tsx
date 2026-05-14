import React from 'react';
import { View, Text, StyleSheet, Pressable, Modal } from 'react-native';
import * as Haptics from 'expo-haptics';
import { colors, spacing, radius, typography } from '../theme';
import { GameShelf } from '../store/library';

interface Props {
  game: { id: string; title: string; coverUrl?: string; genres: string[] };
  onSelect: (shelf: GameShelf) => void;
  onClose:  () => void;
}

const SHELF_OPTIONS: { shelf: GameShelf; label: string; sub: string; emoji: string }[] = [
  { shelf: 'want_to_play', label: 'Want to Play',  sub: 'Add to your wishlist', emoji: '🎮' },
  { shelf: 'playing',      label: 'Playing',        sub: 'Currently playing',   emoji: '▶️' },
  { shelf: 'completed',    label: 'Completed',      sub: 'I\'ve finished this', emoji: '✅' },
];

export default function BacklogAddSheet({ game, onSelect, onClose }: Props) {
  return (
    <Modal visible animationType="slide" transparent onRequestClose={onClose}>
      <Pressable style={s.backdrop} onPress={onClose}>
        <Pressable style={s.sheet} onPress={(e) => e.stopPropagation()}>
          <View style={s.handle} />
          <Text style={s.title} numberOfLines={1}>{game.title}</Text>
          <Text style={s.sub}>Add to your backlog</Text>
          <View style={s.options}>
            {SHELF_OPTIONS.map((opt) => (
              <Pressable
                key={opt.shelf}
                style={s.option}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  onSelect(opt.shelf);
                }}
              >
                <Text style={s.optionEmoji}>{opt.emoji}</Text>
                <View style={s.optionText}>
                  <Text style={s.optionLabel}>{opt.label}</Text>
                  <Text style={s.optionSub}>{opt.sub}</Text>
                </View>
              </Pressable>
            ))}
          </View>
          <Pressable style={s.cancelBtn} onPress={onClose}>
            <Text style={s.cancelText}>Cancel</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const s = StyleSheet.create({
  backdrop: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.surface, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl,
    padding: spacing.lg, paddingBottom: spacing.xxl,
    borderWidth: 1, borderColor: colors.border,
  },
  handle: {
    width: 40, height: 4, backgroundColor: colors.border, borderRadius: 2,
    alignSelf: 'center', marginBottom: spacing.md,
  },
  title: { fontSize: typography.fontSizeLG, fontWeight: '800', color: colors.text, lineHeight: 24, marginBottom: 4 },
  sub: { fontSize: typography.fontSizeXS, color: colors.textMuted, marginBottom: spacing.md },
  options: { gap: spacing.sm },
  option: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.md,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: radius.lg, padding: spacing.md,
    borderWidth: 1, borderColor: colors.border,
  },
  optionEmoji: { fontSize: 24 },
  optionText: { flex: 1 },
  optionLabel: { fontSize: typography.fontSizeMD, fontWeight: '700', color: colors.text },
  optionSub: { fontSize: typography.fontSizeXS, color: colors.textMuted, marginTop: 2 },
  cancelBtn: { alignItems: 'center', paddingVertical: spacing.md, marginTop: spacing.sm },
  cancelText: { fontSize: typography.fontSizeSM, color: colors.textMuted },
});
