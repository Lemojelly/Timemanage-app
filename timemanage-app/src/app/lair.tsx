import { PixelPressable } from '../components/pixel-pressable';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { companions, type Interaction } from '../../data/companions';
import { Avatar, Button, color, Header, Icon, Page, ui } from '../components/game-ui';
import { CompanionScene, PixelGlyph, pixelPalette } from '../components/lair-scene';
import { allianceFor, interactionPrice, interactions, maxLoyalty, recruitPrice } from '../game/model';
import { useGame } from '../game/use-game';

const sections = [
  { id: 'active', label: 'Компаньон' },
  { id: 'council', label: 'Совет злодеев' },
] as const;
const actions = Object.keys(interactions) as Interaction[];
const shortLabels: Record<Interaction, string> = { coffee: 'Кофе', scheme: 'План', artifact: 'Артефакт', praise: 'Похвала' };

export default function LairScreen() {
  const { game, companion, speech, selectCompanion, interact } = useGame();
  const [section, setSection] = useState<typeof sections[number]['id']>('active');
  if (!game) return null;

  const points = game.loyalty[companion.id] ?? 0;
  const alliance = allianceFor(points);
  const full = points === maxLoyalty;
  const canAffordInteraction = actions.some(action => game.coins >= interactions[action].price);

  return (
    <Page fill={section === 'active'}>
      <View style={ui.between}>
        <Header title="Логово" />
        <View style={[ui.row, styles.balance]}>
          <Icon name="diamond-outline" tint={color.lime} size={17} />
          <Text style={[ui.reward, styles.pixelText]}>{game.coins}</Text>
        </View>
      </View>

      <View accessibilityRole="tablist" style={styles.tabs}>
        {sections.map(item => {
          const selected = item.id === section;
          return (
            <PixelPressable key={item.id} accessibilityRole="tab" accessibilityState={{ selected }}
              onPress={() => setSection(item.id)}
              style={[styles.tab, selected && { borderColor: companion.accent, backgroundColor: companion.accent + '24' }]}>
              <Text style={[ui.title, ui.center, styles.pixelText, selected && { color: companion.highlight }]}>{item.label}</Text>
            </PixelPressable>
          );
        })}
      </View>

      {section === 'active' ? <>
        <View style={[styles.identity, styles.hud]}>
          <Text accessibilityRole="header" style={ui.rank}>{companion.name}</Text>
          <Text style={[ui.muted, { color: companion.highlight }]}>{companion.title}</Text>
          <View style={styles.loyalty}>
            <View style={ui.between}>
              <Text style={[ui.muted, ui.flex]} accessibilityLiveRegion="polite">Лояльность · {alliance.current.title}</Text>
              <Text style={[ui.badge, styles.pixelText, { color: companion.highlight }]}>{points} / {maxLoyalty}</Text>
            </View>
            <View style={styles.meter} accessibilityRole="progressbar" accessibilityLabel="Лояльность"
              accessibilityValue={{ min: 0, max: maxLoyalty, now: points }}>
              <View style={[ui.bar, { backgroundColor: companion.highlight, width: `${points}%` }]} />
            </View>
          </View>
        </View>

        <CompanionScene key={companion.id} companion={companion} emotion={speech?.emotion} line={speech?.line} />

        {!full && !canAffordInteraction && <Text style={ui.muted}>Кристаллы начисляются за выполненные планы и ритуалы.</Text>}
        {full && <Text style={ui.reward}>Максимальная лояльность · действия бесплатны</Text>}
        <View style={styles.actions}>
        {actions.map(action => {
          const { label, points: bonus } = interactions[action];
          const price = interactionPrice(points, action);
          const disabled = price > 0 && game.coins < price;
          const gain = Math.min(bonus, maxLoyalty - points);
          return (
            <PixelPressable key={action} accessibilityRole="button" accessibilityState={{ disabled }}
              accessibilityLabel={full ? `${label}. Бесплатно` : `${label}. Цена: ${price} Кристаллов. Лояльность: плюс ${gain}`}
              disabled={disabled} onPress={() => interact(companion.id, action)}
              style={({ pressed }) => [styles.action, (pressed || disabled) && ui.pressed]}>
              <View style={[styles.actionIcon, { backgroundColor: companion.accent + '22' }]}>
                <PixelGlyph action={action} tint={companion.highlight} />
              </View>
              <Text style={[ui.muted, ui.center]}>{shortLabels[action]}</Text>
              {!full && <View style={styles.price}>
                <Icon name="diamond-outline" tint={color.lime} size={12} />
                <Text style={[ui.reward, styles.pixelText]}>{price}</Text>
              </View>}
            </PixelPressable>
          );
        })}
        </View>
      </> : companions.map(item => {
        const active = item.id === companion.id;
        const unlocked = game.unlocked.includes(item.id);
        const price = recruitPrice(game, item);
        const shortfall = price > 0 ? Math.max(0, price - game.coins) : 0;
        return (
          <View key={item.id} style={[ui.panel, styles.hud, { borderTopColor: item.accent }]}>
            <View style={ui.row}>
              <Avatar companion={item} size={58} />
              <View style={[ui.flex, styles.identity]}>
                <Text style={ui.title}>{item.name}</Text>
                <Text style={[ui.muted, { color: item.highlight }]}>{item.title}</Text>
              </View>
              {!unlocked && <Icon name="lock-closed-outline" tint={color.muted} size={18} />}
            </View>
            <Text style={ui.body}>{item.personality}</Text>
            {unlocked && <Text style={ui.muted}>{allianceFor(game.loyalty[item.id] ?? 0).current.title}</Text>}
            {!unlocked && (
              <Text style={ui.reward}>
                {price > 0 ? `${price} Кристаллов${item.freeAtLevel ? ` или бесплатно с ур. ${item.freeAtLevel}` : ''}` : 'Доступна бесплатная вербовка'}
              </Text>
            )}
            {active ? <Text style={[ui.badge, { color: item.highlight }]}>АКТИВЕН</Text> : (
              <Button label={unlocked ? 'Сделать активным' : 'Завербовать'} accent={item.accent}
                secondary={unlocked} disabled={!unlocked && shortfall > 0} onPress={() => {
                  if (selectCompanion(item.id)) setSection('active');
                }} />
            )}
            {!unlocked && shortfall > 0 && <Text style={ui.muted}>Не хватает Кристаллов · {shortfall}</Text>}
          </View>
        );
      })}
    </Page>
  );
}

const styles = StyleSheet.create({
  pixelText: { fontFamily: 'BossPixel', fontWeight: 'normal', fontSize: 10, lineHeight: 16 },
  balance: { backgroundColor: pixelPalette.panel, borderWidth: 2, borderColor: pixelPalette.trim, paddingHorizontal: 11, paddingVertical: 8, gap: 6 },
  tabs: { flexDirection: 'row', backgroundColor: pixelPalette.ink, gap: 4 },
  tab: { flex: 1, justifyContent: 'center', minHeight: 46, padding: 5, borderWidth: 2, borderColor: pixelPalette.trim },
  hud: { backgroundColor: pixelPalette.panel, borderWidth: 3, borderColor: pixelPalette.trim, padding: 10 },
  loyalty: { gap: 6, marginTop: 3 },
  meter: { height: 10, backgroundColor: pixelPalette.ink, borderWidth: 2, borderColor: pixelPalette.trim, overflow: 'hidden' },
  actions: { flexDirection: 'row', padding: 6, gap: 2, backgroundColor: pixelPalette.panel, borderWidth: 3, borderColor: pixelPalette.trim },
  action: { flex: 1, alignItems: 'center', justifyContent: 'flex-start', gap: 4, paddingVertical: 3 },
  actionIcon: { width: 44, height: 44, borderWidth: 2, borderColor: pixelPalette.trim, alignItems: 'center', justifyContent: 'center' },
  price: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  identity: { gap: 4 },
});
