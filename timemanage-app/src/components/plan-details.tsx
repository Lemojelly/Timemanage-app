import { useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { type Companion, pickLine } from '../../data/companions';
import { Avatar, Checkbox, color, CommsBubble, CompanionSprite, Icon, PixelDivider, Sheet, TerminalCard, ui, useInterfacePalette } from './game-ui';

const particles = [
  [-64, -30], [-50, -58], [-27, -65], [-9, -48], [10, -61], [23, -39],
  [-53, 5], [-27, 13], [21, -10],
];

export function CompletionCheckbox({ checked, label, onPress }: { checked: boolean; label: string; onPress: () => void }) {
  const theme = useInterfacePalette();
  const palette = [color.gold, theme.lilac, color.pink, '#89E6D0'];
  const previous = useRef(checked);
  const [burst] = useState(() => new Animated.Value(0));
  const reduced = useReducedMotion();

  useEffect(() => {
    const started = checked && !previous.current;
    previous.current = checked;
    if (!started || reduced) return;
    burst.setValue(0);
    const animation = Animated.timing(burst, { toValue: 1, duration: 620, useNativeDriver: true, isInteraction: false });
    animation.start();
    return () => { animation.stop(); burst.setValue(0); };
  }, [burst, checked, reduced]);

  const opacity = burst.interpolate({ inputRange: [0, 0.06, 0.63, 1], outputRange: [0, 1, 1, 0] });
  return (
    <View style={styles.check}>
      <Checkbox checked={checked} label={label} onPress={onPress} />
      {!reduced && <Animated.View pointerEvents="none" style={[styles.burst, { opacity }]}>
        {particles.map(([x, y], index) => <Animated.View key={index} style={[styles.particle, {
          backgroundColor: palette[index % palette.length],
          transform: [
            { translateX: burst.interpolate({ inputRange: [0, 1], outputRange: [0, x] }) },
            { translateY: burst.interpolate({ inputRange: [0, 0.63, 1], outputRange: [0, y, y + 13] }) },
            { rotate: burst.interpolate({ inputRange: [0, 1], outputRange: ['0deg', index % 2 ? '190deg' : '-120deg'] }) },
          ],
        }]} />)}
      </Animated.View>}
    </View>
  );
}

export function OverdueMessage({ companion, title }: { companion: Companion; title: string }) {
  const [line] = useState(() => pickLine(companion, 'overdue', undefined, { task: title }));
  return (
    <View style={[ui.row, styles.overdue]}>
      <Avatar companion={companion} size={32} />
      <CommsBubble tint={companion.accent}>
        <Text style={ui.error}>Просрочено</Text>
        <Text style={ui.muted}>{line}</Text>
      </CommsBubble>
    </View>
  );
}

export function CompanionDossier({ companion, close }: { companion: Companion; close: () => void }) {
  const palette = useInterfacePalette();
  const { dossier } = companion;
  const fields = [
    { label: 'История', value: dossier.lore, icon: 'book-outline' },
    { label: 'Любимое злодеяние', value: dossier.favorite, icon: 'sparkles-outline' },
    { label: 'Главная слабость', value: dossier.weakness, icon: 'heart-outline' },
  ] as const;
  return (
    <Sheet title="Досье компаньона" onClose={close}>
      <TerminalCard style={styles.identity} tint={companion.accent}>
        <View style={[styles.sprite, { backgroundColor: palette.inset, borderColor: palette.line }]}>
          <CompanionSprite companion={companion} variant="sceneIdle" />
        </View>
        <View style={styles.identityCaption}>
          <Text accessibilityRole="header" style={[ui.rank, ui.center]}>{companion.name}</Text>
          <Text style={[ui.muted, ui.center, { color: companion.highlight }]}>{companion.title}</Text>
          <PixelDivider tint={companion.accent + 'A0'} />
          <View style={[styles.threat, { borderColor: palette.gold + '90', backgroundColor: palette.inset }]}>
            <Icon name="shield-half" tint={palette.gold} size={16} />
            <View style={styles.threatText}>
              <Text style={[ui.badge, { color: palette.gold }]}>Уровень угрозы</Text>
              <Text style={ui.body}>{dossier.threat}</Text>
            </View>
          </View>
        </View>
      </TerminalCard>
      {fields.map(({ label, value, icon }) => (
        <TerminalCard key={label} style={styles.entry}>
          <View style={ui.row}>
            <Icon name={icon} tint={companion.highlight} size={17} />
            <Text accessibilityRole="header" style={[ui.badge, { color: companion.highlight }]}>{label}</Text>
          </View>
          <Text style={ui.body}>{value}</Text>
        </TerminalCard>
      ))}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  check: { zIndex: 1 },
  burst: { position: 'absolute', top: '50%', left: '50%', width: 0, height: 0 },
  particle: { position: 'absolute', width: 5, height: 5, left: -2, top: -2 },
  overdue: { paddingHorizontal: 16, paddingBottom: 14 },
  identity: { padding: 10, gap: 12 },
  sprite: { width: '100%', height: 220, borderWidth: 1 },
  identityCaption: { gap: 6, paddingHorizontal: 4, paddingBottom: 4 },
  threat: { alignSelf: 'center', maxWidth: '100%', flexDirection: 'row', alignItems: 'center', gap: 8,
    paddingHorizontal: 10, paddingVertical: 6, borderWidth: 1 },
  threatText: { flexShrink: 1 },
  entry: { padding: 12, gap: 7 },
});
