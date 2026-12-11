import { PixelPressable } from './pixel-pressable';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Image as ExpoImage } from 'expo-image';
import { createContext, type ReactNode, useContext, useEffect, useRef, useState } from 'react';
import { Animated, type ColorValue, Image, KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, Text, TextInput, type TextInputProps, useWindowDimensions, View, type ViewProps } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { useReducedMotion } from 'react-native-reanimated';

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
  bg: '#100B10', card: '#251923', inset: '#171018', line: '#76515C',
  purple: '#C65E68', primary: '#583042', keyEdge: '#382332', lilac: '#F0D8DE',
  muted: '#D5C2CC', text: '#FFF5F3', gold: '#E8C46C',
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
      <PixelPattern />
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
const divisions = Array.from({ length: 9 }, (_, index) => index + 1);

function PixelPattern() {
  const { width, height } = useWindowDimensions();
  const { lilac } = useInterfacePalette();
  const step = 44;
  const columns = Math.ceil(width / step);
  return (
    <View pointerEvents="none" style={ui.pattern}>
      {Array.from({ length: columns * Math.ceil(height / step) }, (_, index) => {
        const row = Math.floor(index / columns);
        const left = index % columns * step + (row % 2) * 22;
        return <View key={index} style={[ui.patternPixel, { left, top: row * step + 12, backgroundColor: lilac }]} />;
      })}
    </View>
  );
}

export function PixelCursor({ tint }: { tint: string }) {
  return <View pointerEvents="none" style={ui.cursor}>
    {[3, 5, 3].map((width, index) => (
      <View key={index} style={{ width, height: 2, backgroundColor: tint }} />
    ))}
  </View>;
}

export function PixelDivider({ tint }: { tint: string }) {
  return <View pointerEvents="none" style={ui.divider}>
    <View style={[ui.dividerLine, { borderColor: tint }]} />
    <View style={[ui.dividerGem, { backgroundColor: tint }]} />
    <View style={[ui.dividerLine, { borderColor: tint }]} />
  </View>;
}

function FrameCorners({ tint }: { tint: string }) {
  return <View pointerEvents="none" style={StyleSheet.absoluteFill}>
    {[ui.cornerTopLeft, ui.cornerTopRight, ui.cornerBottomLeft, ui.cornerBottomRight].map((corner, index) => (
      <View key={index} style={[ui.corner, corner, { borderColor: tint }]} />
    ))}
  </View>;
}

export function TitleBarBackground() {
  const palette = useInterfacePalette();
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, ui.titleBarBackground,
      { backgroundColor: palette === crimsonPalette ? palette.keyEdge : palette.primary, borderBottomColor: palette.bg }]}>
      <View style={ui.titleBarOrnament}>
        <PixelDivider tint={palette === crimsonPalette ? palette.gold + 'AD' : palette.lilac + '95'} />
      </View>
    </View>
  );
}

export function ButtonShine({ pressed = false }: { pressed?: boolean }) {
  return <View pointerEvents="none" style={[ui.buttonShine, pressed && ui.buttonShinePressed]} />;
}

export function TerminalCard({ children, style, tint, ...props }: ViewProps & { tint?: string }) {
  const palette = useContext(InterfacePalette);
  const borderColor = tint ?? palette.lilac + '62';
  return (
    <View {...props} style={style}>
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, ui.windowFrame,
        { backgroundColor: palette.card, borderColor: palette.bg }]}>
        <View style={[ui.windowInnerEdge, { borderColor }]} />
        <FrameCorners tint={palette === crimsonPalette ? palette.gold + 'B8' : tint ?? palette.lilac + '85'} />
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
      style={[ui.meterFrame, { backgroundColor: palette.bg, borderColor: tint + '85' }]}>
      <View style={[ui.track, { backgroundColor: palette.inset }]}>
        <Animated.View style={[ui.bar, { backgroundColor: tint, width: width ?? `${max > 0 ? current / max * 100 : 0}%` }]}>
          <View style={ui.meterShine} />
        </Animated.View>
        {divisions.map(tick => <View key={tick} pointerEvents="none" style={[ui.meterTick, { left: `${tick * 10}%` }]} />)}
      </View>
    </View>
  );
}

function DialogueIndicator({ tint }: { tint: string }) {
  const reduced = useReducedMotion();
  const [opacity] = useState(() => new Animated.Value(1));
  useEffect(() => {
    if (reduced) return;
    const blink = Animated.loop(Animated.sequence([
      Animated.delay(650),
      Animated.timing(opacity, { toValue: 0.18, duration: 0, useNativeDriver: true, isInteraction: false }),
      Animated.delay(280),
      Animated.timing(opacity, { toValue: 1, duration: 0, useNativeDriver: true, isInteraction: false }),
    ]));
    blink.start();
    return () => { blink.stop(); opacity.setValue(1); };
  }, [opacity, reduced]);
  return <Animated.View pointerEvents="none" accessible={false} style={[ui.dialogueIndicator, { opacity }]}>
    {[10, 6, 2].map(size => <View key={size} style={{ width: size, height: 2, backgroundColor: tint }} />)}
  </Animated.View>;
}

export function CommsBubble({ children, tint, toward = 'left', pointerEvents, translucent = false, speaker }: {
  children: ReactNode; tint: string; toward?: 'left' | 'down'; pointerEvents?: ViewProps['pointerEvents']; translucent?: boolean; speaker?: string;
}) {
  const palette = useContext(InterfacePalette);
  const isCrimson = palette === crimsonPalette;
  const backgroundColor = translucent ? palette.inset + (isCrimson ? 'CC' : 'B3') : palette.inset;
  const ornament = isCrimson ? palette.gold : tint;
  return (
    <View pointerEvents={pointerEvents} style={[ui.bubble, toward === 'left' ? ui.bubbleInline : ui.bubbleScene,
      speaker !== undefined && ui.bubbleWithSpeaker, { backgroundColor, borderColor: palette.bg }]}>
      <View pointerEvents="none" style={[ui.windowInnerEdge, { borderColor: tint + '90' }]} />
      <FrameCorners tint={ornament} />
      {speaker !== undefined && <View style={[ui.speaker, { backgroundColor: palette.card, borderColor: tint }]}>
        <Text style={[ui.badge, { color: isCrimson ? palette.gold : palette.text }]}>{speaker}</Text>
      </View>}
      {children}
      {speaker !== undefined && <DialogueIndicator tint={ornament} />}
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
      <ButtonShine />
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
      <ButtonShine pressed={disabled} />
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
      <ButtonShine pressed={checked} />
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
          <Text style={[ui.badge, { color: color.gold }]}>{game?.coins ?? 0} Кристаллов</Text>
        </View>
      </View>
      <PixelDivider tint={companion.accent + '80'} />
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
        <CommsBubble tint={companion.accent} speaker={companion.name}>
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
              <View style={ui.sheetTitleBar}>
                <TitleBarBackground />
                <Text accessibilityRole="header" style={[ui.heading, ui.flex]}>{title}</Text>
                <PixelPressable accessibilityRole="button" accessibilityLabel="Закрыть" onPress={onClose}
                  style={[ui.windowClose, { backgroundColor: palette.pink + '30', borderColor: palette.lilac + '66' }]}>
                  <ButtonShine />
                  <Icon name="close" tint={palette.text} />
                </PixelPressable>
              </View>
              <View style={ui.sheetBody}>{children}</View>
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
      <ButtonShine pressed={selected} />
      <Text style={[ui.buttonText, selected && ui.selectedText]}>{label}</Text>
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
  scroll: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 32 },
  pageOverlay: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  content: { width: '100%', maxWidth: 620, alignSelf: 'center', gap: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  stack: { gap: 9 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  flex: { flex: 1 },
  grow: { flexGrow: 1 },
  full: { width: '100%', height: '100%' },
  center: { textAlign: 'center' },
  headerAction: { marginRight: 20, flexDirection: 'row', alignItems: 'center', gap: 12 },
  heading: { color: color.text, fontFamily: 'BossPixel', fontSize: 12, lineHeight: 21, flexShrink: 1 },
  rank: { color: color.text, fontFamily: 'BossPixel', fontSize: 13, lineHeight: 22 },
  title: { color: color.text, fontFamily: 'BossSans', fontSize: 17, lineHeight: 23 },
  body: { color: color.text, fontFamily: 'BossSans', fontSize: 15, lineHeight: 22 },
  muted: { color: color.muted, fontFamily: 'BossSans', fontSize: 13, lineHeight: 19 },
  badge: { color: color.lilac, fontFamily: 'BossPixel', fontSize: 9, lineHeight: 16 },
  reward: { color: color.gold, fontFamily: 'BossSans', fontSize: 14, lineHeight: 20 },
  error: { color: color.pink, fontFamily: 'BossSans', fontSize: 14, lineHeight: 20 },
  pattern: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, opacity: 0.045, overflow: 'hidden' },
  patternPixel: { position: 'absolute', width: 3, height: 3 },
  card: { backgroundColor: color.card, borderColor: color.line, borderWidth: 1, borderRadius: 0 },
  windowFrame: { borderWidth: 2, boxShadow: '3px 3px 0px #080507' },
  windowInnerEdge: { position: 'absolute', top: 1, left: 1, right: 1, bottom: 1, borderWidth: 1 },
  corner: { position: 'absolute', width: 7, height: 7 },
  cornerTopLeft: { top: 1, left: 1, borderTopWidth: 2, borderLeftWidth: 2 },
  cornerTopRight: { top: 1, right: 1, borderTopWidth: 2, borderRightWidth: 2 },
  cornerBottomLeft: { bottom: 1, left: 1, borderBottomWidth: 2, borderLeftWidth: 2 },
  cornerBottomRight: { bottom: 1, right: 1, borderBottomWidth: 2, borderRightWidth: 2 },
  cursor: { alignItems: 'flex-start', justifyContent: 'center' },
  divider: { flexDirection: 'row', alignItems: 'center', gap: 5, height: 8 },
  dividerLine: { flex: 1, borderWidth: 1, borderStyle: 'dashed' },
  dividerGem: { width: 5, height: 5, transform: [{ rotate: '45deg' }] },
  titleBarBackground: { borderBottomWidth: 2, overflow: 'hidden' },
  titleBarOrnament: { position: 'absolute', left: 12, right: 12, bottom: 0 },
  buttonShine: { position: 'absolute', top: 2, left: 2, right: 2, bottom: 2,
    borderTopWidth: 2, borderLeftWidth: 2, borderColor: '#FFFFFF32' },
  buttonShinePressed: { borderColor: '#00000070' },
  panel: { padding: 16, gap: 12 },
  iconButton: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderBottomWidth: 3, borderColor: color.line, borderBottomColor: color.keyEdge, backgroundColor: color.card },
  button: { minHeight: 44, paddingHorizontal: 13, paddingVertical: 10, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderBottomWidth: 3, borderColor: color.line, borderBottomColor: color.keyEdge, backgroundColor: color.primary },
  buttonText: { color: color.cream, fontFamily: 'BossPixel', fontSize: 9, lineHeight: 17, textAlign: 'center' },
  secondary: { backgroundColor: color.inset },
  earned: { backgroundColor: color.gold, borderColor: color.gold },
  pressed: { opacity: 0.65 },
  meterFrame: { borderWidth: 1, padding: 2 },
  track: { height: 10, backgroundColor: color.inset, overflow: 'hidden' },
  meterTick: { position: 'absolute', top: 2, bottom: 0, width: 2, backgroundColor: '#000000A6' },
  meterShine: { height: 2, marginHorizontal: 1, backgroundColor: '#FFFFFF68' },
  bar: { height: '100%', borderRadius: 3, backgroundColor: color.purple },
  avatar: { borderWidth: 2, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', backgroundColor: color.inset },
  bubble: { gap: 5, minWidth: 0, padding: 12, backgroundColor: color.inset, borderWidth: 2 },
  bubbleInline: { flex: 1, marginLeft: 3 },
  bubbleScene: { alignSelf: 'flex-start', maxWidth: '84%', margin: 13 },
  bubbleWithSpeaker: { marginTop: 16, paddingTop: 16, paddingBottom: 19 },
  speaker: { position: 'absolute', top: -11, left: 8, maxWidth: '92%', borderWidth: 1, paddingHorizontal: 7, paddingVertical: 1 },
  dialogueIndicator: { position: 'absolute', bottom: 7, right: 9, alignItems: 'center' },
  scrim: { flex: 1, backgroundColor: '#090611CC' },
  sheetSafe: { flex: 1 },
  sheetScroll: { flexGrow: 1, justifyContent: 'center', padding: 16 },
  sheet: { alignSelf: 'center', width: '100%', maxWidth: 500, padding: 2 },
  sheetTitleBar: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 12, paddingRight: 4, paddingVertical: 3,
    overflow: 'hidden' },
  sheetBody: { padding: 16, gap: 14 },
  windowClose: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderWidth: 2 },
  field: { flex: 1, gap: 5 },
  input: { color: color.text, backgroundColor: color.inset, borderColor: color.line, borderWidth: 2, minHeight: 48, padding: 12,
    fontFamily: 'BossSans', fontSize: 16, lineHeight: 22 },
  chip: { paddingHorizontal: 10, paddingVertical: 8, minHeight: 44, justifyContent: 'center', borderWidth: 2, borderBottomWidth: 3, borderColor: color.line, borderBottomColor: color.keyEdge, backgroundColor: color.inset },
  selected: { backgroundColor: color.primary, borderColor: color.purple, borderBottomColor: color.keyEdge },
  selectedText: { color: color.cream },
  toast: { position: 'absolute', bottom: 88, alignSelf: 'center', padding: 12, gap: 5, maxWidth: '90%' },
  tabFace: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 1, marginHorizontal: 3, marginVertical: 4,
    borderWidth: 2 },
  tabLabel: { fontFamily: 'BossPixel', fontSize: 7, lineHeight: 13 },
  tabCursor: { position: 'absolute', top: 8, left: 7 },
  dayCursor: { position: 'absolute', top: 6, left: 5 },
  celebration: { alignItems: 'center', gap: 10, paddingVertical: 10 },
});
