import { PixelPressable } from './pixel-pressable';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Image as ExpoImage } from 'expo-image';
import { createContext, type ReactNode, useContext, useEffect, useRef, useState } from 'react';
import { Animated, type ColorValue, Image, KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, Text, TextInput, type TextInputProps, useWindowDimensions, View, type ViewProps } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';

import type { AvatarVariant, Companion, Emotion } from '../../data/companions';
import { levelFor, rankFor, xpPerLevel } from '../game/model';
import { useGame } from '../game/use-game';

export const color = {
  bg: '#120D1D', card: '#1E162E', inset: '#181122', line: '#392C4C',
  purple: '#9D6BFF', primary: '#6943AE', keyEdge: '#34224F', cream: '#FFF5E8', gold: '#EAC782', lilac: '#C7AAFF', lime: '#B4F03C', pink: '#FF4D8D',
  text: '#F7F1FF', muted: '#BAABC9',
};
type IconName = React.ComponentProps<typeof Ionicons>['name'];
export const crimsonPalette = {
  ...color,
  bg: '#100E0F', card: '#1C1819', inset: '#151213', line: '#483338',
  purple: '#C65E68', primary: '#572C33', keyEdge: '#301F23', lilac: '#DFB9B7',
  muted: '#C3B5B4', text: '#F7EFEF',
};
export const InterfacePalette = createContext(color);
export const useInterfacePalette = () => useContext(InterfacePalette);

export function Badge({ children }: { children: ReactNode }) {
  const palette = useInterfacePalette();
  return <Text style={[ui.badge, { color: palette.lilac }]}>{children}</Text>;
}

export function Icon({ name, size = 22, tint }: { name: IconName; size?: number; tint?: ColorValue }) {
  const palette = useContext(InterfacePalette);
  return <Ionicons name={name} size={size} color={typeof tint === 'number' ? palette.lilac : tint ?? palette.lilac} />;
}

const PageScroll = createContext<ReturnType<typeof Gesture.Native> | null>(null);
export const usePageScroll = () => useContext(PageScroll);

export function Page({ children, fill = false, safeTop = false, overlay }: {
  children: ReactNode; fill?: boolean; safeTop?: boolean; overlay?: ReactNode;
}) {
  const [scrollGesture] = useState(() => Gesture.Native());
  const [overlayHeight, setOverlayHeight] = useState(0);
  const palette = useContext(InterfacePalette);
  return (
    <SafeAreaView edges={safeTop ? ['top', 'left', 'right'] : ['left', 'right']}
      style={[ui.screen, { backgroundColor: palette.bg }]}>
      <TerminalGrid />
      <PageScroll.Provider value={scrollGesture}>
        <GestureDetector gesture={scrollGesture} touchAction="pan-y">
          <ScrollView keyboardShouldPersistTaps="handled"
            contentContainerStyle={[ui.scroll, fill && ui.grow, Boolean(overlay) && { paddingBottom: 34 + overlayHeight }]}>
            <View style={[ui.content, fill && ui.grow]}>{children}</View>
          </ScrollView>
        </GestureDetector>
      </PageScroll.Provider>
      {overlay && <View pointerEvents="box-none" style={ui.pageOverlay}
        onLayout={({ nativeEvent }) => setOverlayHeight(nativeEvent.layout.height)}>
        {overlay}
      </View>}
    </SafeAreaView>
  );
}
const cut = 11;
const divisions = Array.from({ length: 9 }, (_, index) => index + 1);

function TerminalGrid() {
  const { width, height } = useWindowDimensions();
  const palette = useContext(InterfacePalette);
  const gridTint = palette === crimsonPalette ? { backgroundColor: '#C65E680D' } : undefined;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {Array.from({ length: Math.ceil(width / 26) }, (_, index) =>
        <View key={index} style={[ui.gridVertical, gridTint, { left: index * 26 }]} />)}
      {Array.from({ length: Math.ceil(height / 26) }, (_, index) =>
        <View key={index} style={[ui.gridHorizontal, gridTint, { top: index * 26 }]} />)}
    </View>
  );
}

export function TerminalCard({ children, style, tint, ...props }: ViewProps & { tint?: string }) {
  const palette = useContext(InterfacePalette);
  const borderColor = tint ?? palette.line;
  const surface = { backgroundColor: palette.card, borderColor };
  const triangle = { borderBottomColor: palette.card };
  return (
    <View {...props} style={style}>
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <View style={[ui.cardMiddle, surface]} />
        <View style={[ui.cardTop, surface]} />
        <View style={[ui.cardBottom, surface]} />
        <View style={[ui.cutTop, ui.cutTriangle, triangle]} />
        <View style={[ui.cutBottom, ui.cutTriangle, triangle]} />
        <View style={[ui.cutLineTop, { backgroundColor: borderColor }]} />
        <View style={[ui.cutLineBottom, { backgroundColor: borderColor }]} />
        <View style={[ui.hudMark, { backgroundColor: borderColor }]} />
      </View>
      {children}
    </View>
  );
}

export function EnergyMeter({ current, max, tint, label, animated }: {
  current: number; max: number; tint: string; label: string; animated?: Animated.Value;
}) {
  const width = animated?.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });
  const palette = useInterfacePalette();
  return (
    <View accessibilityRole="progressbar" accessibilityLabel={label} accessibilityValue={{ min: 0, max, now: current }}
      style={[ui.meterGlow, current > 0 && { boxShadow: `0px 0px 9px ${tint}40` }]}>
      <View style={[ui.track, { backgroundColor: palette.inset }]}>
        <Animated.View style={[ui.bar, { backgroundColor: tint, width: width ?? `${max > 0 ? current / max * 100 : 0}%` }]} />
        {divisions.map(tick => <View key={tick} pointerEvents="none" style={[ui.meterTick, { left: `${tick * 10}%` }]} />)}
      </View>
    </View>
  );
}

export function CommsBubble({ children, tint, toward = 'left', pointerEvents, translucent = false }: {
  children: ReactNode; tint: string; toward?: 'left' | 'down'; pointerEvents?: ViewProps['pointerEvents']; translucent?: boolean;
}) {
  const palette = useContext(InterfacePalette);
  const backgroundColor = translucent ? palette.inset + 'B3' : palette.inset;
  return (
    <View pointerEvents={pointerEvents} style={[ui.bubble, toward === 'left' ? ui.bubbleInline : ui.bubbleScene,
      { backgroundColor, borderColor: tint + 'A0', boxShadow: `0px 0px 10px ${tint}28` }]}>
      <View pointerEvents="none" style={[ui.connector, toward === 'left' ? ui.connectorLeft : ui.connectorDown,
        { backgroundColor, borderColor: tint + 'A0' }]} />
      {children}
    </View>
  );
}

export function IconButton({ name, label, onPress, primary = false, accent }: {
  name: IconName; label: string; onPress: () => void; primary?: boolean; accent?: string;
}) {
  const palette = useContext(InterfacePalette);
  return (
    <PixelPressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
      style={({ pressed }) => [ui.iconButton, { backgroundColor: primary ? accent ?? palette.purple : palette.card,
        borderColor: palette.line, borderBottomColor: palette.keyEdge }, pressed && ui.pressed]}>
      <Icon name={name} tint={primary ? palette.bg : palette.lilac} />
    </PixelPressable>
  );
}
export function Button({ label, onPress, secondary = false, disabled = false, accent }: {
  label: string; onPress: () => void; secondary?: boolean; disabled?: boolean; accent?: string;
}) {
  const palette = useContext(InterfacePalette);
  return (
    <PixelPressable accessibilityRole="button" disabled={disabled} accessibilityState={{ disabled }} onPress={onPress}
      style={({ pressed }) => [ui.button, {
        backgroundColor: secondary ? palette.inset : palette.primary,
        borderColor: secondary ? palette.line : (accent ?? palette.purple) + '70',
        borderBottomColor: palette.keyEdge,
      }, (pressed || disabled) && ui.pressed]}>
      <Text style={ui.buttonText}>{label}</Text>
    </PixelPressable>
  );
}
export function Checkbox({ checked, label, onPress }: { checked: boolean; label: string; onPress: () => void }) {
  const palette = useContext(InterfacePalette);
  return (
    <PixelPressable accessibilityRole="checkbox" accessibilityLabel={label} accessibilityState={{ checked }} onPress={onPress}
      style={[ui.iconButton, { backgroundColor: palette.card, borderColor: palette.line,
        borderBottomColor: palette.keyEdge }, checked && ui.earned]}>
      <Icon name={checked ? 'checkmark' : 'square-outline'} tint={checked ? palette.bg : palette.lilac} />
    </PixelPressable>
  );
}
export function Avatar({ companion, emotion = 'normal', variant, size = 56, locked = false }: {
  companion: Companion; emotion?: Emotion; variant?: AvatarVariant; size?: number; locked?: boolean;
}) {
  const palette = useContext(InterfacePalette);
  const source = (variant ? companion.avatar[variant] : undefined) ?? companion.avatar[emotion] ?? companion.avatar.normal;
  return (
    <View style={[ui.avatar, { width: size, height: size, backgroundColor: palette.inset, borderColor: locked ? palette.line : companion.accent,
      boxShadow: locked ? undefined : `0px 0px 10px ${companion.accent}44` }]}>
      {locked ? <Icon name="person" size={size * 0.56} tint={palette.line} /> :
        typeof source === 'number' ? <ExpoImage source={source} style={ui.full} contentFit="cover" /> :
          source ? <Image source={source} style={ui.full} resizeMode="cover" /> :
            <Icon name={companion.icon} size={size * 0.48} tint={companion.highlight} />}
    </View>
  );
}

export function CompanionSprite({ companion, emotion = 'normal', variant }: {
  companion: Companion; emotion?: Emotion; variant?: AvatarVariant;
}) {
  const source = (variant ? companion.avatar[variant] : undefined) ?? companion.avatar[emotion] ?? companion.avatar.normal;
  if (typeof source === 'number') {
    return <ExpoImage source={source} style={ui.full} contentFit="contain" />;
  }
  return source ? <Image source={source} style={ui.full} resizeMode="contain" /> : <Avatar companion={companion} size={96} />;
}
export function BossPanel({ onOpenDossier }: { onOpenDossier: () => void }) {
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
    <TerminalCard style={ui.panel} tint={companion.accent + '85'}>
      <View style={ui.between}>
        <Text style={[ui.badge, { color: companion.highlight }]}>БОСС · УР. {level}</Text>
        <View style={ui.row}>
          <Icon name="diamond-outline" tint={color.gold} size={17} />
          <Text style={ui.reward}>{game?.coins ?? 0} Кристаллов</Text>
        </View>
      </View>
      <Text style={ui.rank}>{rankFor(level)}</Text>
      <View style={ui.between}>
        <Text style={ui.muted}>Коварство</Text>
        <Text style={ui.muted}>{xp % xpPerLevel} / {xpPerLevel} XP</Text>
      </View>
      <EnergyMeter current={xp % xpPerLevel} max={xpPerLevel} tint={companion.accent} label="Коварство" animated={value} />
      <View style={ui.row}>
        <PixelPressable accessibilityRole="button" accessibilityLabel={`Открыть досье: ${companion.name}`}
          onPress={onOpenDossier}>
          <Avatar companion={companion} emotion={speech?.emotion} variant="plans" />
        </PixelPressable>
        <CommsBubble tint={companion.accent}>
          <Text style={[ui.badge, { color: companion.highlight }]}>{companion.name}</Text>
          <Text accessibilityLiveRegion="polite" style={ui.body}>{speech?.line ?? '…'}</Text>
        </CommsBubble>
      </View>
    </TerminalCard>
  );
}

export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const palette = useContext(InterfacePalette);
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView style={ui.scrim} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <SafeAreaView style={ui.sheetSafe}>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={ui.sheetScroll}>
            <TerminalCard style={ui.sheet} tint={palette.purple + '85'}>
              <View style={ui.between}>
                <Text accessibilityRole="header" style={[ui.rank, ui.flex]}>{title}</Text>
                <IconButton name="close" label="Закрыть" onPress={onClose} />
              </View>
              {children}
            </TerminalCard>
          </ScrollView>
        </SafeAreaView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export function Field({ label, ...props }: TextInputProps & { label: string }) {
  const palette = useContext(InterfacePalette);
  return (
    <View style={ui.field}>
      <Text style={ui.muted}>{label}</Text>
      <TextInput {...props} accessibilityLabel={label} placeholderTextColor={color.muted}
        style={[ui.input, { backgroundColor: palette.inset, borderColor: palette.line }]} />
    </View>
  );
}
export function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  const palette = useContext(InterfacePalette);
  return (
    <PixelPressable accessibilityRole="button" accessibilityState={{ selected }} onPress={onPress}
      style={[ui.chip, selected && ui.selected, {
        backgroundColor: selected ? palette.primary : palette.inset,
        borderColor: selected ? palette.purple : palette.line,
        borderBottomColor: palette.keyEdge,
      }]}>
      <Text style={[ui.body, selected && ui.selectedText]}>{label}</Text>
    </PixelPressable>
  );
}
export function FeedbackOverlay() {
  const palette = useContext(InterfacePalette);
  const toastSurface = { backgroundColor: palette.card, borderColor: palette.line };
  const { feedback, dismissFeedback, companion, speech, storageError, retryStorage } = useGame();
  const rewardText = feedback && `+${feedback.xp} Коварства · +${feedback.coins} Кристаллов`;
  if (feedback?.rank) {
    return (
      <Sheet title="Новый ранг!" onClose={dismissFeedback}>
        <View style={ui.celebration}>
          <Avatar companion={companion} emotion="surprised" size={88} />
          <Badge>УРОВЕНЬ {feedback.rank}</Badge>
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
        <View pointerEvents="none" style={[ui.toast, ui.card, toastSurface]}>
          <Text accessibilityLiveRegion="polite" style={[ui.reward, ui.center]}>{rewardText}</Text>
          {speech && <Text style={[ui.body, ui.center]}>{speech.line}</Text>}
        </View>
      )}
      {storageError === 'write' && (
        <View style={[ui.toast, ui.card, toastSurface]}>
          <Button label="Не удалось сохранить · Повторить" onPress={retryStorage} secondary />
        </View>
      )}
    </>
  );
}

export const ui = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg },
  scroll: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 34 },
  pageOverlay: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  content: { width: '100%', maxWidth: 620, alignSelf: 'center', gap: 20 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  stack: { gap: 9 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  flex: { flex: 1 },
  grow: { flexGrow: 1 },
  full: { width: '100%', height: '100%' },
  center: { textAlign: 'center' },
  headerAction: { marginRight: 20, flexDirection: 'row', alignItems: 'center', gap: 12 },
  heading: { color: color.text, fontFamily: 'BossPixel', fontSize: 17, lineHeight: 27, flexShrink: 1 },
  rank: { color: color.text, fontFamily: 'BossPixel', fontSize: 14, lineHeight: 23 },
  title: { color: color.text, fontFamily: 'BossSans', fontSize: 17, lineHeight: 23 },
  body: { color: color.text, fontFamily: 'BossSans', fontSize: 15, lineHeight: 22 },
  muted: { color: color.muted, fontFamily: 'BossSans', fontSize: 13, lineHeight: 19 },
  badge: { color: color.lilac, fontFamily: 'BossPixel', fontSize: 9, lineHeight: 16 },
  reward: { color: color.gold, fontFamily: 'BossSans', fontSize: 14, lineHeight: 20 },
  error: { color: color.pink, fontFamily: 'BossSans', fontSize: 14, lineHeight: 20 },
  gridVertical: { position: 'absolute', top: 0, bottom: 0, width: 1, backgroundColor: '#B99CFF0A' },
  gridHorizontal: { position: 'absolute', left: 0, right: 0, height: 1, backgroundColor: '#B99CFF0A' },
  card: { backgroundColor: color.card, borderColor: color.line, borderWidth: 1, borderRadius: 12 },
  cardMiddle: { position: 'absolute', top: cut, bottom: cut, left: 0, right: 0, backgroundColor: color.card, borderLeftWidth: 1, borderRightWidth: 1 },
  cardTop: { position: 'absolute', top: 0, left: 0, right: cut, height: cut, backgroundColor: color.card, borderTopWidth: 1, borderLeftWidth: 1 },
  cardBottom: { position: 'absolute', bottom: 0, right: 0, left: cut, height: cut, backgroundColor: color.card, borderBottomWidth: 1, borderRightWidth: 1 },
  cutTriangle: { width: 0, height: 0, borderRightWidth: cut, borderBottomWidth: cut, borderRightColor: 'transparent', borderBottomColor: color.card },
  cutTop: { position: 'absolute', top: 0, right: 0 },
  cutBottom: { position: 'absolute', bottom: 0, left: 0, transform: [{ rotate: '180deg' }] },
  cutLineTop: { position: 'absolute', width: cut * Math.SQRT2, height: 1, top: (cut - 1) / 2, right: -2.3, transform: [{ rotate: '45deg' }] },
  cutLineBottom: { position: 'absolute', width: cut * Math.SQRT2, height: 1, bottom: (cut - 1) / 2, left: -2.3, transform: [{ rotate: '45deg' }] },
  hudMark: { position: 'absolute', top: 0, left: 12, height: 2, width: 27 },
  panel: { padding: 18, gap: 13 },
  iconButton: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderBottomWidth: 3, borderRadius: 8, borderColor: color.line, borderBottomColor: color.keyEdge, backgroundColor: color.card },
  button: { minHeight: 44, paddingHorizontal: 13, paddingVertical: 10, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderBottomWidth: 3, borderRadius: 8, borderColor: color.line, borderBottomColor: color.keyEdge, backgroundColor: color.primary },
  buttonText: { color: color.cream, fontFamily: 'BossSans', fontSize: 15, lineHeight: 21, textAlign: 'center' },
  secondary: { backgroundColor: color.inset },
  earned: { backgroundColor: color.gold, borderColor: color.gold },
  pressed: { opacity: 0.65 },
  meterGlow: { borderRadius: 3 },
  track: { height: 11, borderRadius: 3, backgroundColor: color.inset, overflow: 'hidden' },
  meterTick: { position: 'absolute', top: 0, bottom: 0, width: 2, backgroundColor: '#130E21A6', transform: [{ skewX: '-12deg' }] },
  bar: { height: '100%', borderRadius: 3, backgroundColor: color.purple },
  avatar: { borderWidth: 1, borderRadius: 8, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', backgroundColor: color.inset },
  bubble: { gap: 5, padding: 12, backgroundColor: color.inset, borderRadius: 7, borderWidth: 1 },
  bubbleInline: { flex: 1, marginLeft: 3 },
  bubbleScene: { alignSelf: 'flex-start', maxWidth: '84%', margin: 13 },
  connector: { width: 8, height: 8, position: 'absolute', backgroundColor: color.inset, transform: [{ rotate: '45deg' }] },
  connectorLeft: { left: -4.5, top: 17, borderLeftWidth: 1, borderBottomWidth: 1 },
  connectorDown: { left: 16, bottom: -4.5, borderBottomWidth: 1, borderRightWidth: 1 },
  scrim: { flex: 1, backgroundColor: '#090611CC' },
  sheetSafe: { flex: 1 },
  sheetScroll: { flexGrow: 1, justifyContent: 'center', padding: 16 },
  sheet: { alignSelf: 'center', width: '100%', maxWidth: 500, padding: 20, gap: 16 },
  field: { flex: 1, gap: 5 },
  input: { color: color.text, backgroundColor: color.inset, borderColor: color.line, borderWidth: 1, borderRadius: 8, minHeight: 48, padding: 12,
    fontFamily: 'BossSans', fontSize: 16, lineHeight: 22 },
  chip: { paddingHorizontal: 10, paddingVertical: 8, minHeight: 44, justifyContent: 'center', borderWidth: 1, borderBottomWidth: 3, borderRadius: 8, borderColor: color.line, borderBottomColor: color.keyEdge, backgroundColor: color.inset },
  selected: { backgroundColor: color.primary, borderColor: color.purple, borderBottomColor: color.keyEdge },
  selectedText: { color: color.cream },
  toast: { position: 'absolute', bottom: 88, alignSelf: 'center', padding: 12, gap: 5, maxWidth: '90%' },
  tabFace: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 3 },
  tabSignal: { position: 'absolute', top: 0, width: 24, height: 2 },
  tabLabel: { fontFamily: 'BossPixel', fontSize: 8, lineHeight: 14 },
  celebration: { alignItems: 'center', gap: 10, paddingVertical: 10 },
});
