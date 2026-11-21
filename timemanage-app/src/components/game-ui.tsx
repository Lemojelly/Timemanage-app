import { PixelPressable } from './pixel-pressable';
import Ionicons from '@expo/vector-icons/Ionicons';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { Animated, type ColorValue, Image, KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, Text, TextInput, type TextInputProps, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { Companion, Emotion } from '../../data/companions';
import { levelFor, rankFor, xpPerLevel } from '../game/model';
import { useGame } from '../game/use-game';

export const color = {
  bg: '#120E1A', card: '#1D162B', inset: '#171120', line: '#503B66', trim: '#78658E',
  purple: '#9D6BFF', lilac: '#C7AAFF', lime: '#B4F03C', pink: '#FF4D8D',
  text: '#F7F1FF', muted: '#BAABC9',
};
type IconName = React.ComponentProps<typeof Ionicons>['name'];
export function Icon({ name, size = 22, tint = color.lilac }: { name: IconName; size?: number; tint?: ColorValue }) {
  return <Ionicons name={name} size={size} color={typeof tint === 'number' ? color.lilac : tint ?? color.lilac} />;
}

export function Page({ children, fill = false }: { children: ReactNode; fill?: boolean }) {
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={ui.screen}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[ui.scroll, fill && ui.grow]}>
        <View style={[ui.content, fill && ui.grow]}>{children}</View>
      </ScrollView>
    </SafeAreaView>
  );
}
export function Header({ title, action, label, accent }: { title: string; action?: () => void; label?: string; accent?: string }) {
  return (
    <View style={ui.between}>
      <View style={ui.headerTitle}>
        <View accessible={false} style={ui.headerMark}><View style={ui.headerCore} /></View>
        <Text accessibilityRole="header" style={ui.heading}>{title}</Text>
      </View>
      {action && <IconButton name="add" label={label ?? 'Добавить'} onPress={action} primary accent={accent} />}
    </View>
  );
}
export function IconButton({ name, label, onPress, primary = false, accent = color.purple }: {
  name: IconName; label: string; onPress: () => void; primary?: boolean; accent?: string;
}) {
  return (
    <PixelPressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
      style={({ pressed }) => [ui.iconButton, primary && { backgroundColor: accent }, pressed && ui.pressed]}>
      <Icon name={name} tint={primary ? color.bg : color.lilac} />
    </PixelPressable>
  );
}
export function Button({ label, onPress, secondary = false, disabled = false, accent = color.purple }: {
  label: string; onPress: () => void; secondary?: boolean; disabled?: boolean; accent?: string;
}) {
  return (
    <PixelPressable accessibilityRole="button" disabled={disabled} accessibilityState={{ disabled }} onPress={onPress}
      style={({ pressed }) => [ui.button, secondary ? ui.secondary : { backgroundColor: accent }, (pressed || disabled) && ui.pressed]}>
      <Text style={[ui.buttonText, secondary && ui.title]}>{label}</Text>
    </PixelPressable>
  );
}
export function Checkbox({ checked, label, onPress }: { checked: boolean; label: string; onPress: () => void }) {
  return (
    <PixelPressable accessibilityRole="checkbox" accessibilityLabel={label} accessibilityState={{ checked }} onPress={onPress}
      style={[ui.iconButton, checked && ui.earned]}>
      <Icon name={checked ? 'checkmark' : 'square-outline'} tint={checked ? color.bg : color.lilac} />
    </PixelPressable>
  );
}
export function Avatar({ companion, emotion = 'normal', size = 56, locked = false }: {
  companion: Companion; emotion?: Emotion; size?: number; locked?: boolean;
}) {
  const source = companion.avatar[emotion] ?? companion.avatar.normal;
  return (
    <View style={[ui.avatar, { width: size, height: size, borderColor: locked ? color.line : companion.accent }]}>
      {locked ? <Icon name="person" size={size * 0.56} tint={color.line} /> :
        source ? <Image source={source} style={ui.full} resizeMode="cover" /> :
          <Icon name={companion.icon} size={size * 0.48} tint={companion.highlight} />}
    </View>
  );
}

export function CompanionSprite({ companion, emotion = 'normal' }: { companion: Companion; emotion?: Emotion }) {
  const source = companion.avatar[emotion] ?? companion.avatar.normal;
  return source ? <Image source={source} style={ui.full} resizeMode="contain" /> : <Avatar companion={companion} size={96} />;
}
export function BossPanel() {
  const { game, companion, speech } = useGame();
  const xp = game?.xp ?? 0;
  const level = levelFor(xp);
  const [value] = useState(() => new Animated.Value((xp % xpPerLevel) / xpPerLevel));
  const previousLevel = useRef(level);
  useEffect(() => {
    const progress = (xp % xpPerLevel) / xpPerLevel;
    const fill = (toValue: number, duration: number) =>
      Animated.timing(value, { toValue, duration, useNativeDriver: false });
    const animation = level > previousLevel.current
      ? Animated.sequence([fill(1, 250), fill(0, 0), fill(progress, 260)])
      : fill(progress, 300);
    previousLevel.current = level;
    animation.start();
    return () => animation.stop();
  }, [level, value, xp]);
  return (
    <View style={[ui.card, ui.panel, { borderTopColor: companion.accent }]}>
      <View style={ui.between}>
        <Text style={[ui.badge, { color: companion.highlight }]}>БОСС · УР. {level}</Text>
        <View style={ui.row}>
          <Icon name="diamond-outline" tint={color.lime} size={17} />
          <Text style={ui.reward}>{game?.coins ?? 0} Кристаллов</Text>
        </View>
      </View>
      <Text style={ui.rank}>{rankFor(level)}</Text>
      <View style={ui.between}>
        <Text style={ui.muted}>Коварство</Text>
        <Text style={ui.muted}>{xp % xpPerLevel} / {xpPerLevel} XP</Text>
      </View>
      <View accessibilityRole="progressbar" accessibilityValue={{ now: xp % xpPerLevel, min: 0, max: xpPerLevel }} style={ui.track}>
        <Animated.View style={[ui.bar, { backgroundColor: companion.accent, width: value.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }]} />
      </View>
      <View style={ui.row}>
        <Avatar companion={companion} emotion={speech?.emotion} />
        <View style={[ui.bubble, { borderLeftColor: companion.accent }]}>
          <Text style={[ui.badge, { color: companion.highlight }]}>{companion.name}</Text>
          <Text accessibilityLiveRegion="polite" style={ui.body}>{speech?.line ?? '…'}</Text>
        </View>
      </View>
    </View>
  );
}

export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView style={ui.scrim} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <SafeAreaView style={ui.sheetSafe}>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={ui.sheetScroll}>
            <View style={[ui.card, ui.sheet]}>
              <View style={ui.between}>
                <Text accessibilityRole="header" style={[ui.rank, ui.flex]}>{title}</Text>
                <IconButton name="close" label="Закрыть" onPress={onClose} />
              </View>
              {children}
            </View>
          </ScrollView>
        </SafeAreaView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export function Field({ label, ...props }: TextInputProps & { label: string }) {
  return (
    <View style={ui.field}>
      <Text style={ui.muted}>{label}</Text>
      <TextInput {...props} accessibilityLabel={label} placeholderTextColor={color.muted} style={ui.input} />
    </View>
  );
}
export function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <PixelPressable accessibilityRole="button" accessibilityState={{ selected }} onPress={onPress}
      style={[ui.chip, selected && ui.selected]}>
      <Text style={[ui.body, selected && ui.selectedText]}>{label}</Text>
    </PixelPressable>
  );
}
export function FeedbackOverlay() {
  const { feedback, dismissFeedback, companion, speech, storageError, retryStorage } = useGame();
  const rewardText = feedback && `+${feedback.xp} Коварства · +${feedback.coins} Кристаллов`;
  if (feedback?.rank) {
    return (
      <Sheet title="Новый ранг!" onClose={dismissFeedback}>
        <View style={ui.celebration}>
          <Avatar companion={companion} emotion="surprised" size={88} />
          <Text style={ui.badge}>УРОВЕНЬ {feedback.rank}</Text>
          <Text style={[ui.rank, ui.center]}>{rankFor(feedback.rank)}</Text>
          <Text style={[ui.reward, ui.center]}>{rewardText}</Text>
          <Text style={[ui.body, ui.center]}>{speech?.line}</Text>
        </View>
        <Button label="Продолжить" onPress={dismissFeedback} />
      </Sheet>
    );
  }
  return (
    <>
      {feedback && (
        <View pointerEvents="none" style={[ui.toast, ui.card]}>
          <Text accessibilityLiveRegion="polite" style={[ui.reward, ui.center]}>{rewardText}</Text>
          {speech && <Text style={[ui.body, ui.center]}>{speech.line}</Text>}
        </View>
      )}
      {storageError === 'write' && (
        <View style={[ui.toast, ui.card]}>
          <Button label="Не удалось сохранить · Повторить" onPress={retryStorage} secondary />
        </View>
      )}
    </>
  );
}

export const ui = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg },
  scroll: { padding: 18, paddingBottom: 28 },
  content: { width: '100%', maxWidth: 620, alignSelf: 'center', gap: 16 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  stack: { gap: 9 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  flex: { flex: 1 },
  grow: { flexGrow: 1 },
  full: { width: '100%', height: '100%' },
  center: { textAlign: 'center' },
  headerTitle: { flexDirection: 'row', alignItems: 'center', gap: 10, flexShrink: 1 },
  headerMark: { width: 16, height: 16, borderWidth: 2, borderColor: color.purple, transform: [{ rotate: '45deg' }],
    justifyContent: 'center', alignItems: 'center', marginHorizontal: 3 },
  headerCore: { width: 6, height: 6, backgroundColor: color.lime },
  heading: { color: color.text, fontFamily: 'BossPixel', fontSize: 17, lineHeight: 27, flexShrink: 1 },
  rank: { color: color.text, fontFamily: 'BossPixel', fontSize: 14, lineHeight: 23 },
  title: { color: color.text, fontFamily: 'BossPixel', fontSize: 11, lineHeight: 19 },
  body: { color: color.text, fontFamily: 'BossPixel', fontSize: 10, lineHeight: 18 },
  muted: { color: color.muted, fontFamily: 'BossPixel', fontSize: 9, lineHeight: 16 },
  badge: { color: color.lilac, fontFamily: 'BossPixel', fontSize: 9, lineHeight: 16 },
  reward: { color: color.lime, fontFamily: 'BossPixel', fontSize: 9, lineHeight: 17 },
  error: { color: color.pink, fontFamily: 'BossPixel', fontSize: 10, lineHeight: 18 },
  card: { backgroundColor: color.card, borderColor: color.line, borderTopColor: color.trim, borderWidth: 2, borderBottomWidth: 4 },
  panel: { padding: 16, gap: 10, borderTopColor: color.purple },
  iconButton: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderBottomWidth: 4, borderColor: color.line, backgroundColor: color.inset },
  button: { minHeight: 44, paddingHorizontal: 13, paddingVertical: 10, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderBottomWidth: 4, borderColor: color.trim },
  buttonText: { color: color.bg, fontFamily: 'BossPixel', fontSize: 11, lineHeight: 19, textAlign: 'center' },
  secondary: { backgroundColor: color.inset },
  earned: { backgroundColor: color.lime },
  pressed: { opacity: 0.65 },
  track: { height: 11, borderWidth: 2, borderColor: color.line, backgroundColor: color.inset, overflow: 'hidden' },
  bar: { height: '100%', backgroundColor: color.purple },
  avatar: { borderWidth: 2, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', backgroundColor: color.inset },
  bubble: { flex: 1, gap: 4, padding: 10, backgroundColor: color.inset, borderWidth: 2, borderColor: color.line, borderLeftWidth: 4 },
  scrim: { flex: 1, backgroundColor: '#090611CC' },
  sheetSafe: { flex: 1 },
  sheetScroll: { flexGrow: 1, justifyContent: 'center', padding: 16 },
  sheet: { alignSelf: 'center', width: '100%', maxWidth: 500, padding: 16, gap: 14 },
  field: { flex: 1, gap: 5 },
  input: { color: color.text, backgroundColor: color.inset, borderColor: color.line, borderWidth: 2, minHeight: 46, padding: 10,
    fontFamily: 'BossPixel', fontSize: 11, lineHeight: 19 },
  chip: { paddingHorizontal: 10, paddingVertical: 8, minHeight: 44, justifyContent: 'center', borderWidth: 2, borderBottomWidth: 4, borderColor: color.line, backgroundColor: color.inset },
  selected: { backgroundColor: color.purple, borderColor: color.purple },
  selectedText: { color: color.bg },
  toast: { position: 'absolute', bottom: 88, alignSelf: 'center', padding: 12, gap: 5, maxWidth: '90%' },
  tabFace: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 3 },
  tabLabel: { fontFamily: 'BossPixel', fontSize: 8, lineHeight: 14 },
  celebration: { alignItems: 'center', gap: 10, paddingVertical: 10 },
});
