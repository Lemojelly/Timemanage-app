import { PixelPressable } from '../components/pixel-pressable';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { companions, type Interaction } from '../../data/companions';
import { Avatar, Button, ButtonShine, color, EnergyMeter, Icon, Page, ui, TerminalCard, useInterfacePalette } from '../components/game-ui';
import { CompanionScene, PixelGlyph } from '../components/lair-scene';
import { allianceFor, interactionPrice, interactions, isCompanionAvailable, maxLoyalty, recruitPrice } from '../game/model';
import { useGame } from '../game/use-game';

const sections = [
  { id: 'active', label: 'Компаньон' },
  { id: 'council', label: 'Совет злодеев' },
] as const;
const councilProfiles: Partial<Record<string, { name?: string; tint: string }>> = {
  vex: { tint: '#F07884' },
  iskriks: { name: 'Дурман', tint: '#FFAD66' },
  mrakoshlyop: { name: 'Аконит', tint: '#C4A0FF' },
  'glitch-9': { name: 'Гельземий', tint: '#F5D76B' },
};
const actions = Object.keys(interactions) as Interaction[];
const shortLabels: Record<Interaction, string> = { coffee: 'Кофе', scheme: 'План', artifact: 'Артефакт', praise: 'Похвала' };

export default function LairScreen() {
  const palette = useInterfacePalette();
  const { game, companion, speech, selectCompanion, interact } = useGame();
  const [section, setSection] = useState<typeof sections[number]['id']>('active');
  if (!game) return null;

  const points = game.loyalty[companion.id] ?? 0;
  const alliance = allianceFor(points);
  const full = points === maxLoyalty;
  const canAffordInteraction = actions.some(action => game.coins >= interactions[action].price);

  return (
    <Page fill={section === 'active'}>
      <View accessibilityRole="tablist" style={[styles.tabs, { backgroundColor: palette.inset }]}>
        {sections.map(item => {
          const selected = item.id === section;
          return (
            <PixelPressable key={item.id} accessibilityRole="tab" accessibilityState={{ selected }}
              onPress={() => setSection(item.id)}
              style={[styles.tab, { borderColor: palette.line, borderBottomColor: palette.keyEdge },
                selected && { borderColor: companion.accent, borderBottomColor: palette.keyEdge, backgroundColor: companion.accent + '24' }]}>
              <ButtonShine pressed={selected} />
              <Text style={[ui.body, ui.center, selected && { color: companion.highlight }]}>{item.label}</Text>
            </PixelPressable>
          );
        })}
      </View>

      {section === 'active' ? <>
        <TerminalCard style={ui.panel}>
          <Text accessibilityRole="header" style={ui.rank}>{companion.name}</Text>
          <Text style={[ui.muted, { color: companion.highlight }]}>{companion.title}</Text>
          <View style={styles.loyalty}>
            <View style={ui.between}>
              <Text style={[ui.muted, ui.flex]} accessibilityLiveRegion="polite">Лояльность · {alliance.current.title}</Text>
              <Text style={[ui.badge, styles.pixelText, { color: companion.highlight }]}>{points} / {maxLoyalty}</Text>
            </View>
            <EnergyMeter current={points} max={maxLoyalty} tint={companion.highlight} label="Лояльность" />
          </View>
        </TerminalCard>

        <CompanionScene key={companion.id} companion={companion} emotion={speech?.emotion} line={speech?.line} translucentDialogue />

        {!full && !canAffordInteraction && <Text style={ui.muted}>Кристаллы начисляются за выполненные планы и ритуалы.</Text>}
        {full && <Text style={ui.reward} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>Макс. лояльность · действия бесплатны</Text>}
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
              <View style={[styles.actionIcon, { borderColor: palette.line, borderBottomColor: palette.keyEdge, backgroundColor: companion.accent + '22' }]}>
                <PixelGlyph action={action} tint={companion.highlight} />
              </View>
              <Text style={[ui.muted, ui.center]}>{shortLabels[action]}</Text>
              {!full && <View style={styles.price}>
                <Icon name="diamond-outline" tint={color.gold} size={12} />
                <Text style={[ui.reward, styles.pixelText]}>{price}</Text>
              </View>}
            </PixelPressable>
          );
        })}
        </View>
      </> : companions.map(item => {
        const available = isCompanionAvailable(item.id);
        const profile = councilProfiles[item.id];
        const profileTint = profile && { color: profile.tint };
        const active = item.id === companion.id;
        const unlocked = game.unlocked.includes(item.id);
        const price = recruitPrice(game, item);
        const shortfall = price > 0 ? Math.max(0, price - game.coins) : 0;
        return (
          <TerminalCard key={item.id} style={ui.panel} tint={active ? item.accent + '85' : undefined}>
            <View style={ui.row}>
              {item.id === 'vex' && <Avatar companion={item} variant="plans" size={58} />}
              <View style={[ui.flex, styles.identity]}>
                <Text style={[ui.title, profileTint]}>{profile?.name ?? item.name}</Text>
                <Text style={[ui.muted, { color: profile?.tint ?? item.highlight }]}>{item.title}</Text>
              </View>
              {(!available || !unlocked) && (
                <View accessible accessibilityLabel="Закрыто" style={[styles.lock, { borderColor: palette.line, backgroundColor: palette.inset }]}>
                  <Icon name="lock-closed" tint={palette.gold} size={16} />
                </View>
              )}
            </View>
            <Text style={[ui.body, profileTint]}>{item.personality}</Text>
            {!available ? <Text style={[ui.badge, { color: palette.muted }]}>Закрыто в этой версии</Text> : <>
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
            </>}
          </TerminalCard>
        );
      })}
    </Page>
  );
}

const styles = StyleSheet.create({
  pixelText: { fontFamily: 'BossPixel', fontWeight: 'normal', fontSize: 10, lineHeight: 16 },
  tabs: { flexDirection: 'row', backgroundColor: color.inset, padding: 4, gap: 6 },
  tab: { flex: 1, justifyContent: 'center', minHeight: 44, paddingHorizontal: 8, borderWidth: 1,
    borderColor: color.line, borderBottomWidth: 3, borderBottomColor: color.keyEdge },
  loyalty: { gap: 8, marginTop: 3 },
  actions: { flexDirection: 'row', paddingVertical: 10, gap: 6 },
  action: { flex: 1, alignItems: 'center', justifyContent: 'flex-start', gap: 4, paddingVertical: 3 },
  actionIcon: { width: 46, height: 46, borderWidth: 2, borderBottomWidth: 3, borderColor: color.line, borderBottomColor: color.keyEdge, alignItems: 'center', justifyContent: 'center' },
  price: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  identity: { gap: 4 },
  lock: { width: 34, height: 34, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});
