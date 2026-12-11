import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as Haptics from 'expo-haptics';
import { AccessibilityInfo, Animated, Image, Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';

import { type Companion, type Emotion, pickLine } from '../../data/companions';
import { beginStroke, isPetStroke, moveStroke, type PetStroke } from '../game/pet-stroke';
import { color, CommsBubble, CompanionSprite, crimsonPalette, ui, useInterfacePalette, usePageScroll } from './game-ui';

const glyphs = {
  coffee: ['01010000', '00100000', '11111100', '10000111', '10000101', '01001010', '00110000', '11111100'],
  scheme: ['00100100', '11011011', '10100101', '10100101', '10100101', '10100101', '11011011', '00100100'],
  artifact: ['00101000', '01111100', '00101000', '11111110', '10010010', '11111110', '10010010', '11111110'],
  praise: ['00100000', '01110000', '11111001', '01110011', '00100001', '00001000', '00011100', '00001000'],
  plans: ['01000010', '11111111', '10000001', '11111111', '10101001', '10010101', '10000001', '11111111'],
  rituals: ['00010000', '00111000', '00111000', '01110100', '11011110', '11011110', '11111110', '01111100'],
  focus: ['11111111', '01000010', '00100100', '00011000', '00011000', '00100100', '01011010', '11111111'],
  lair: ['00111100', '01111110', '11011011', '11011011', '11111111', '01111110', '00100100', '00111100'],
};

export function PixelGlyph({ action, tint, unit = 3 }: { action: keyof typeof glyphs; tint: ViewStyle['backgroundColor']; unit?: number }) {
  return <View accessible={false} style={{ width: unit * 8, height: unit * 8 }}>
    {glyphs[action].map((row, y) => row.split('').map((on, x) => on === '1' &&
      <View key={y * 8 + x} style={[styles.pixel, { width: unit, height: unit, left: x * unit, top: y * unit, backgroundColor: tint }]} />))}
  </View>;
}

const background = require('../../assets/images/companions/back4.jpg');

export function CompanionScene({ companion, emotion = 'normal', line, compact = false, focusing = false,
  translucentDialogue = false }: {
  companion: Companion; emotion?: Emotion; line?: string; compact?: boolean; focusing?: boolean;
  translucentDialogue?: boolean;
}) {
  const [idle] = useState(() => new Animated.Value(0));
  const [reduced, setReduced] = useState(true);
  const [reaction, setReaction] = useState<{ line: string; pet: boolean }>();
  const scrollGesture = usePageScroll();
  const dragEnd = useRef(0);
  const petStroke = useRef<{ axis: 'x' | 'y'; stroke: PetStroke } | undefined>(undefined);
  const previous = useRef<string>(undefined);
  const reactionTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(reactionTimer.current), []);

  useEffect(() => {
    let mounted = true;
    void AccessibilityInfo.isReduceMotionEnabled().then(value => { if (mounted) setReduced(value); }).catch(() => {});
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => { mounted = false; subscription.remove(); };
  }, []);

  useFocusEffect(useCallback(() => {
    if (reduced) return;
    const motion = Animated.loop(Animated.sequence([
      Animated.timing(idle, { toValue: 1, duration: 1000, useNativeDriver: true, isInteraction: false }),
      Animated.timing(idle, { toValue: 0, duration: 1000, useNativeDriver: true, isInteraction: false }),
    ]));
    motion.start();
    return () => { motion.stop(); idle.setValue(0); };
  }, [idle, reduced]));

  const reactTo = useCallback((action: 'tap' | 'pet') => {
    const kind = focusing ? 'focusNudge' : action;
    const next = pickLine(companion, kind, previous.current);
    previous.current = next;
    setReaction({ line: next, pet: kind === 'pet' });
    if (kind === 'pet' && companion.avatar.pet) {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    clearTimeout(reactionTimer.current);
    reactionTimer.current = setTimeout(() => setReaction(undefined), 3800);
  }, [companion, focusing]);

  // Gesture Handler registers these callbacks here and runs them later on the JS thread.
  /* eslint-disable react-hooks/refs, react-hooks/purity */
  const pan = useMemo(() => {
    const gesture = Gesture.Pan().minDistance(8).maxPointers(1).runOnJS(true)
      .onStart(event => {
        dragEnd.current = Number.POSITIVE_INFINITY;
        if (focusing) {
          reactTo('tap');
          return;
        }
        const axis = Math.abs(event.translationX) >= Math.abs(event.translationY) ? 'x' : 'y';
        petStroke.current = {
          axis,
          stroke: beginStroke(axis === 'x' ? event.translationX : event.translationY, Date.now()),
        };
      })
      .onUpdate(event => {
        const pending = petStroke.current;
        if (!pending) return;
        const position = pending.axis === 'x' ? event.translationX : event.translationY;
        const stroke = moveStroke(pending.stroke, position, Date.now());
        if (isPetStroke(stroke)) {
          petStroke.current = undefined;
          reactTo('pet');
          return;
        }
        pending.stroke = stroke;
      })
      .onFinalize(() => {
        petStroke.current = undefined;
        if (dragEnd.current === Number.POSITIVE_INFINITY) dragEnd.current = Date.now();
      });
    if (scrollGesture) gesture.blocksExternalGesture(scrollGesture);
    return gesture;
  }, [focusing, reactTo, scrollGesture]);
  /* eslint-enable react-hooks/refs, react-hooks/purity */

  const shimmer = idle.interpolate({ inputRange: [0, 1], outputRange: [0.18, 0.9] });
  const palette = useInterfacePalette();
  const isCrimson = palette === crimsonPalette;
  const message = reaction?.line ?? line;
  const spriteEmotion = reaction?.pet ? 'happy' : emotion;
  const reactionVariant = reaction?.pet ? 'pet' : focusing ? 'focus' : undefined;
  const hasSceneIdle = !!companion.avatar.sceneIdle;
  const spriteVariant = hasSceneIdle && !(reactionVariant && companion.avatar[reactionVariant])
    ? 'sceneIdle'
    : reactionVariant;

  return (
    <View style={[styles.scene, compact && styles.compact, isCrimson
      ? { borderColor: palette.line, boxShadow: '3px 3px 0px #080507' }
      : { borderColor: companion.accent + '85', boxShadow: `0px 0px 13px ${companion.accent}30` }]}>
      <Image source={background} style={[StyleSheet.absoluteFill, ui.full]} resizeMode="cover" />
      <Animated.View pointerEvents="none" style={[styles.spark, styles.sparkLeft,
        isCrimson && { left: '6%', top: '53%', backgroundColor: palette.gold }, { opacity: shimmer }]} />
      <Animated.View pointerEvents="none" style={[styles.spark, styles.sparkRight,
        isCrimson && { right: '6%', top: '36%', backgroundColor: palette.gold }, { opacity: idle }]} />
      {message && <View pointerEvents="none" style={[styles.quote, isCrimson && styles.crimsonQuote]}>
        <CommsBubble tint={companion.accent} speaker={companion.name} toward="down" translucent={translucentDialogue || isCrimson}>
          <Text accessibilityLiveRegion="polite" style={[ui.body, isCrimson && { color: palette.text }]}>{message}</Text>
        </CommsBubble>
      </View>}
      <GestureDetector gesture={pan} touchAction="none">
        <Pressable accessibilityRole="button" accessibilityLabel={`Позвать персонажа ${companion.name}`}
          onPress={() => { if (Date.now() - dragEnd.current > 250) reactTo('tap'); }}
          style={[styles.pet, hasSceneIdle && styles.fullSprite]}>
          <View style={[ui.full, styles.center]}>
            <CompanionSprite companion={companion} emotion={spriteEmotion}
              variant={spriteVariant} />
          </View>
        </Pressable>
      </GestureDetector>
    </View>
  );
}

const pixelPalette = { ink: '#100C1F', bright: '#FFDB8B' };

const styles = StyleSheet.create({
  scene: { flexGrow: 1, minHeight: 320, maxHeight: 540, aspectRatio: 0.95, width: '100%', overflow: 'hidden', backgroundColor: pixelPalette.ink,
    borderWidth: 2, borderColor: color.line },
  compact: { minHeight: 238, maxHeight: 355, aspectRatio: 1.18, flexGrow: 0 },
  pet: { position: 'absolute', bottom: 10, left: '10%', width: '80%', height: '76%' },
  fullSprite: { left: 0, width: '100%', height: '95%' },
  center: { justifyContent: 'center', alignItems: 'center' },
  spark: { position: 'absolute', width: 5, height: 5, backgroundColor: pixelPalette.bright },
  sparkLeft: { left: '22%', top: '45%' },
  sparkRight: { right: '19%', top: '30%' },
  quote: { zIndex: 1 },
  crimsonQuote: { maxWidth: '90%' },
  pixel: { position: 'absolute' },
});
