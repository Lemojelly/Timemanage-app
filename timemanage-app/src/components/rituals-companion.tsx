import { Image as ExpoImage } from 'expo-image';
import { useEffect, useRef, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';

import { type Companion, pickLine } from '../../data/companions';
import { CommsBubble, ui } from './game-ui';
import { PixelPressable } from './pixel-pressable';

const sectionSprite = require('../../assets/images/companions/rituals-sprite.png');

export function RitualsCompanion({ companion, projects }: { companion: Companion; projects: boolean }) {
  const ritualSprite = projects ? undefined : companion.avatar.rituals;
  const [line, setLine] = useState<string>();
  const previous = useRef<string>(undefined);
  const timeout = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timeout.current), []);

  function talk() {
    const message = pickLine(companion, projects ? 'projectTip' : 'ritualTip', previous.current);
    previous.current = message;
    setLine(message);
    clearTimeout(timeout.current);
    timeout.current = setTimeout(() => setLine(undefined), 5500);
  }

  return (
    <View style={styles.dock} pointerEvents="box-none">
      <PixelPressable accessibilityRole="button" accessibilityLabel={`Спросить ${projects ? 'о мегапроектах' : 'о ритуалах'}: ${companion.name}`}
        onPress={talk} style={styles.sprite}>
        {typeof ritualSprite === 'number' ? (
          <ExpoImage source={ritualSprite} style={ui.full} contentFit="contain" />
        ) : (
          <Image source={ritualSprite ?? sectionSprite} style={styles.image} resizeMode="contain" />
        )}
      </PixelPressable>
      {line && <CommsBubble tint={companion.accent} pointerEvents="none">
        <Text style={[ui.badge, { color: companion.highlight }]}>{companion.name}</Text>
        <Text accessibilityLiveRegion="polite" style={ui.muted}>{line}</Text>
      </CommsBubble>}
    </View>
  );
}

const styles = StyleSheet.create({
  dock: { width: '100%', maxWidth: 660, alignSelf: 'center', flexDirection: 'row', alignItems: 'center',
    gap: 8, paddingHorizontal: 18, paddingTop: 4, paddingBottom: 5 },
  sprite: { width: 104, height: 106, overflow: 'hidden' },
  image: { position: 'absolute', width: 168, height: 168, left: -36, top: -23 },
});
