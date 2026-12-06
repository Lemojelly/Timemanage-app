import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as Haptics from 'expo-haptics';
import { AccessibilityInfo, Animated, Image, type ImageSourcePropType, Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';

import { type Companion, type Emotion, pickLine } from '../../data/companions';
import { beginStroke, isPetStroke, moveStroke, type PetStroke } from '../game/pet-stroke';
import { color, CommsBubble, CompanionSprite, ui, usePageScroll } from './game-ui';

const glyphs = {
  coffee: ['01010000', '00100000', '11111100', '10000111', '10000101', '01001010', '00110000', '11111100'],
  scheme: ['00100100', '11011011', '10100101', '10100101', '10100101', '10100101', '11011011', '00100100'],
  artifact: ['00101000', '01111100', '00101000', '11111110', '10010010', '11111110', '10010010', '11111110'],
  praise: ['00100000', '01110000', '11111001', '01110011', '00100001', '00001000', '00011100', '00001000'],
  plans: ['01000010', '11111111', '10000001', '11111111', '10101001', '10010101', '10000001', '11111111'],
  rituals: ['00010000', '00111000', '00111000', '01110100', '11011110', '11011110', '11111110', '01111100'],
  focus: ['11111111', '01000010', '00100100', '00011000', '00011000', '00100100', '01011010', '11111111'],
  lair: ['00111100', '01111110', '11011011', '11011011', '11111111', '01111110', '00100100', '00111100'],
  heart: ['00000000', '01100110', '11111111', '11111111', '01111110', '00111100', '00011000', '00000000'],
};

export function PixelGlyph({ action, tint, unit = 3 }: { action: keyof typeof glyphs; tint: string; unit?: number }) {
  return <View accessible={false} style={{ width: unit * 8, height: unit * 8 }}>
    {glyphs[action].map((row, y) => row.split('').map((on, x) => on === '1' &&
      <View key={y * 8 + x} style={[styles.pixel, { width: unit, height: unit, left: x * unit, top: y * unit, backgroundColor: tint }]} />))}
  </View>;
}

const observatory = require('../../assets/images/companions/background_beta.png');

export function CompanionScene({ companion, emotion = 'normal', line, compact = false, background = observatory, focusing = false, lair = false }: {
  companion: Companion; emotion?: Emotion; line?: string; compact?: boolean; background?: ImageSourcePropType; focusing?: boolean; lair?: boolean;
}) {
  const [idle] = useState(() => new Animated.Value(0));
  const [bounce] = useState(() => new Animated.Value(0));
  const [reduced, setReduced] = useState(true);
  const [reaction, setReaction] = useState<{ line: string; pet: boolean }>();
  const scrollGesture = usePageScroll();
  const dragEnd = useRef(0);
  const axis = useRef<'x' | 'y'>('x');
  const stroke = useRef<PetStroke>(undefined);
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
    return () => { motion.stop(); idle.setValue(0); bounce.stopAnimation(); bounce.setValue(0); };
  }, [bounce, idle, reduced]));

  const reactTo = useCallback((action: 'tap' | 'pet') => {
    const kind = focusing ? 'focusNudge' : action;
    const next = pickLine(companion, kind, previous.current);
    previous.current = next;
    setReaction({ line: next, pet: kind === 'pet' });
    if (kind === 'pet') void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    clearTimeout(reactionTimer.current);
    reactionTimer.current = setTimeout(() => setReaction(undefined), 3800);
    if (reduced || focusing) return;
    bounce.stopAnimation();
    bounce.setValue(0);
    Animated.sequence([
      Animated.timing(bounce, { toValue: -16, duration: 140, useNativeDriver: true }),
      Animated.timing(bounce, { toValue: 0, duration: 210, useNativeDriver: true }),
    ]).start();
  }, [bounce, companion, focusing, reduced]);

  // Gesture Handler registers these callbacks here and runs them later on the JS thread.
  /* eslint-disable react-hooks/refs, react-hooks/purity */
  const pan = useMemo(() => {
    const gesture = Gesture.Pan().minDistance(8).maxPointers(1).runOnJS(true)
      .onStart(event => {
        dragEnd.current = Number.POSITIVE_INFINITY;
        axis.current = Math.abs(event.translationX) >= Math.abs(event.translationY) ? 'x' : 'y';
        if (focusing) reactTo('tap');
        else stroke.current = beginStroke(0, Date.now());
      })
      .onUpdate(event => {
        if (!stroke.current) return;
        const position = axis.current === 'x' ? event.translationX : event.translationY;
        const next = moveStroke(stroke.current, position, Date.now());
        stroke.current = next;
        if (isPetStroke(next)) {
          stroke.current = undefined;
          reactTo('pet');
        }
      })
      .onEnd(() => { dragEnd.current = Date.now(); })
      .onFinalize(() => {
        stroke.current = undefined;
        if (dragEnd.current === Number.POSITIVE_INFINITY) dragEnd.current = Date.now();
      });
    if (scrollGesture) gesture.blocksExternalGesture(scrollGesture);
    return gesture;
  }, [focusing, reactTo, scrollGesture]);
  /* eslint-enable react-hooks/refs, react-hooks/purity */

  const float = idle.interpolate({ inputRange: [0, 1], outputRange: [0, -5] });
  const shimmer = idle.interpolate({ inputRange: [0, 1], outputRange: [0.18, 0.9] });
  const message = reaction?.line ?? line;
  const spriteEmotion = reaction?.pet ? 'happy' : emotion;
  const reactionVariant = reaction?.pet ? 'pet' : focusing ? 'focus' : undefined;
  const hasReactionSprite = reactionVariant && companion.avatar[reactionVariant];
  const hasEmotionSprite = spriteEmotion !== 'normal' && companion.avatar[spriteEmotion];
  const lairIdle = lair && !!companion.avatar.lairIdle && !hasReactionSprite && !hasEmotionSprite;

  return (
    <View style={[styles.scene, compact && styles.compact, { borderColor: companion.accent + '85', boxShadow: `0px 0px 13px ${companion.accent}30` }]}>
      <Image source={background} style={[StyleSheet.absoluteFill, ui.full]} resizeMode="cover" />
      <Animated.View pointerEvents="none" style={[styles.spark, styles.sparkLeft, { opacity: shimmer }]} />
      <Animated.View pointerEvents="none" style={[styles.spark, styles.sparkRight, { opacity: idle }]} />
      {message && <View pointerEvents="none" style={styles.quote}>
        <CommsBubble tint={companion.accent} toward="down">
          <Text accessibilityLiveRegion="polite" style={ui.body}>{message}</Text>
        </CommsBubble>
      </View>}
      <GestureDetector gesture={pan} touchAction="none">
        <Pressable accessibilityRole="button" accessibilityLabel={`Позвать персонажа ${companion.name}`}
          onPress={() => { if (Date.now() - dragEnd.current > 250) reactTo('tap'); }}
          style={[styles.pet, lairIdle && styles.lairIdleSprite]}>
          <Animated.View style={[ui.full, styles.center, { transform: [{ translateY: float }, { translateY: bounce }] }]}>
            <CompanionSprite companion={companion} emotion={spriteEmotion}
              variant={lairIdle ? 'lairIdle' : reactionVariant} />
          </Animated.View>
        </Pressable>
      </GestureDetector>
      {reaction?.pet && <View pointerEvents="none" style={styles.heart}><PixelGlyph action="heart" tint={color.pink} /></View>}
    </View>
  );
}

const pixelPalette = { ink: '#100C1F', bright: '#FFDB8B' };

const styles = StyleSheet.create({
  scene: { flexGrow: 1, minHeight: 320, maxHeight: 540, aspectRatio: 0.95, width: '100%', overflow: 'hidden', backgroundColor: pixelPalette.ink,
    borderWidth: 1, borderColor: color.line, borderRadius: 12 },
  compact: { minHeight: 238, maxHeight: 355, aspectRatio: 1.18, flexGrow: 0 },
  pet: { position: 'absolute', bottom: 10, left: '10%', width: '80%', height: '76%' },
  lairIdleSprite: { left: 0, width: '100%', height: '95%' },
  heart: { position: 'absolute', right: '18%', top: '44%' },
  center: { justifyContent: 'center', alignItems: 'center' },
  spark: { position: 'absolute', width: 5, height: 5, backgroundColor: pixelPalette.bright },
  sparkLeft: { left: '22%', top: '45%' },
  sparkRight: { right: '19%', top: '30%' },
  quote: { zIndex: 1 },
  pixel: { position: 'absolute' },
});
