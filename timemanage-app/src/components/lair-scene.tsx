import { PixelPressable } from './pixel-pressable';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Image, type ImageSourcePropType, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';

import { type Companion, type Emotion, pickLine } from '../../data/companions';
import { color, CompanionSprite, ui } from './game-ui';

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

const observatory = require('../../assets/images/companions/observatory.png');

export function CompanionScene({ companion, emotion, line, compact = false, background = observatory }: {
  companion: Companion; emotion?: Emotion; line?: string; compact?: boolean; background?: ImageSourcePropType;
}) {
  const [idle] = useState(() => new Animated.Value(0));
  const [bounce] = useState(() => new Animated.Value(0));
  const [reduced, setReduced] = useState(true);
  const [reaction, setReaction] = useState<string>();
  const touchStart = useRef({ x: 0, y: 0 });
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

  const pet = useCallback(() => {
    const next = pickLine(companion, 'pet', previous.current);
    previous.current = next;
    setReaction(next);
    clearTimeout(reactionTimer.current);
    reactionTimer.current = setTimeout(() => setReaction(undefined), 3800);
    if (reduced) return;
    bounce.stopAnimation();
    bounce.setValue(0);
    Animated.sequence([
      Animated.timing(bounce, { toValue: -16, duration: 140, useNativeDriver: true }),
      Animated.timing(bounce, { toValue: 0, duration: 210, useNativeDriver: true }),
    ]).start();
  }, [bounce, companion, reduced]);

  const float = idle.interpolate({ inputRange: [0, 1], outputRange: [0, -5] });
  const shimmer = idle.interpolate({ inputRange: [0, 1], outputRange: [0.18, 0.9] });
  const message = reaction ?? line;

  return (
    <View style={[styles.scene, compact && styles.compact]}>
      <Image source={background} style={[StyleSheet.absoluteFill, ui.full]} resizeMode="cover" />
      <Animated.View pointerEvents="none" style={[styles.spark, styles.sparkLeft, { opacity: shimmer }]} />
      <Animated.View pointerEvents="none" style={[styles.spark, styles.sparkRight, { opacity: idle }]} />
      {message && <View pointerEvents="none" style={[styles.quote, { borderColor: companion.highlight }]}>
        <View style={[styles.tail, { backgroundColor: companion.highlight }]} />
        <Text accessibilityLiveRegion="polite" style={ui.body}>{message}</Text>
      </View>}
      <View style={styles.pet}
        onStartShouldSetResponderCapture={({ nativeEvent }) => {
          touchStart.current = { x: nativeEvent.pageX, y: nativeEvent.pageY };
          return false;
        }}
        onMoveShouldSetResponderCapture={({ nativeEvent }) => {
          const dx = Math.abs(nativeEvent.pageX - touchStart.current.x);
          const dy = Math.abs(nativeEvent.pageY - touchStart.current.y);
          return dx >= 14 && dx > dy * 1.4;
        }}
        onResponderGrant={() => pet()}>
        <PixelPressable accessibilityRole="button" accessibilityLabel={`Погладить персонажа ${companion.name}`}
          onPress={pet} style={ui.full}>
          <Animated.View style={[ui.full, styles.center, { transform: [{ translateY: float }, { translateY: bounce }] }]}>
            <CompanionSprite companion={companion} emotion={reaction ? 'happy' : emotion} />
          </Animated.View>
        </PixelPressable>
      </View>
      {reaction && <View pointerEvents="none" style={styles.heart}><PixelGlyph action="heart" tint={color.pink} /></View>}
      <View pointerEvents="none" style={styles.hint}>
        <Text style={ui.badge}>Проведи по персонажу</Text>
      </View>
    </View>
  );
}

export const pixelPalette = { ink: '#100C1F', panel: '#241A36', trim: '#78658E', bright: '#FFDB8B' };

const styles = StyleSheet.create({
  scene: { flexGrow: 1, minHeight: 320, maxHeight: 540, aspectRatio: 0.95, width: '100%', overflow: 'hidden', backgroundColor: pixelPalette.ink,
    borderWidth: 4, borderColor: pixelPalette.trim, borderBottomColor: '#352640', borderRightColor: '#352640' },
  compact: { minHeight: 238, maxHeight: 355, aspectRatio: 1.18, flexGrow: 0 },
  pet: { position: 'absolute', bottom: 10, left: '10%', width: '80%', height: '76%' },
  heart: { position: 'absolute', right: '18%', top: '44%' },
  hint: { position: 'absolute', bottom: 5, left: 5, backgroundColor: color.bg, paddingHorizontal: 6, paddingVertical: 2 },
  center: { justifyContent: 'center', alignItems: 'center' },
  spark: { position: 'absolute', width: 5, height: 5, backgroundColor: pixelPalette.bright },
  sparkLeft: { left: '22%', top: '45%' },
  sparkRight: { right: '19%', top: '30%' },
  quote: { alignSelf: 'flex-start', maxWidth: '82%', margin: 12, padding: 9,
    backgroundColor: color.bg, borderWidth: 2, zIndex: 1 },
  tail: { width: 7, height: 7, position: 'absolute', bottom: -7, left: 13 },
  pixel: { position: 'absolute' },
});
