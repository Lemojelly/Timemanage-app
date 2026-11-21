import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { companions, type Interaction } from '../../data/companions';
import { Avatar, Button, color, CompanionSprite, Header, Icon, Page, ui } from '../components/game-ui';
import { allianceFor, interactions, maxLoyalty, recruitPrice } from '../game/model';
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
          <Text style={ui.reward}>{game.coins} Кристаллов</Text>
        </View>
      </View>

      <View accessibilityRole="tablist" style={styles.tabs}>
        {sections.map(item => {
          const selected = item.id === section;
          return (
            <Pressable key={item.id} accessibilityRole="tab" accessibilityState={{ selected }}
              onPress={() => setSection(item.id)}
              style={[styles.tab, selected && { borderColor: companion.accent, backgroundColor: companion.accent + '24' }]}>
              <Text style={[ui.title, ui.center, selected && { color: companion.highlight }]}>{item.label}</Text>
            </Pressable>
          );
        })}
      </View>

      {section === 'active' ? <>
        <View style={styles.identity}>
          <Text accessibilityRole="header" style={ui.rank}>{companion.name}</Text>
          <Text style={[ui.badge, { color: companion.highlight }]}>{companion.title}</Text>
          <View style={styles.loyalty}>
            <View style={ui.between}>
              <Text style={[ui.muted, ui.flex]} accessibilityLiveRegion="polite">Лояльность · {alliance.current.title}</Text>
              <Text style={[ui.badge, { color: companion.highlight }]}>{points} / {maxLoyalty}</Text>
            </View>
            <View style={ui.track} accessibilityRole="progressbar" accessibilityLabel="Лояльность"
              accessibilityValue={{ min: 0, max: maxLoyalty, now: points }}>
              <View style={[ui.bar, { backgroundColor: companion.highlight, width: `${points}%` }]} />
            </View>
          </View>
        </View>

        <View style={styles.stage}>
          <View style={styles.portrait}><CompanionSprite companion={companion} emotion={speech?.emotion} /></View>
          <View style={[styles.quote, { borderColor: companion.accent }]}>
            <View style={[styles.tail, { borderColor: companion.accent }]} />
            <Text accessibilityLiveRegion="polite" style={ui.body}>{speech?.line ?? '…'}</Text>
          </View>
        </View>

        {!full && !canAffordInteraction && <Text style={ui.muted}>Кристаллы начисляются за выполненные планы и ритуалы.</Text>}
        {full && <Text style={ui.muted}>Достигнута максимальная лояльность.</Text>}
        <View style={[ui.card, styles.actions]}>
        {actions.map(action => {
          const { label, icon, price, points: bonus } = interactions[action];
          const disabled = full || game.coins < price;
          const gain = Math.min(bonus, maxLoyalty - points);
          return (
            <Pressable key={action} accessibilityRole="button" accessibilityState={{ disabled }}
              accessibilityLabel={`${label}. Цена: ${price} Кристаллов. Лояльность: плюс ${gain}`}
              disabled={disabled} onPress={() => interact(companion.id, action)}
              style={({ pressed }) => [styles.action, (pressed || disabled) && ui.pressed]}>
              <View style={[styles.actionIcon, { backgroundColor: companion.accent + '22' }]}>
                <Icon name={icon} tint={companion.highlight} />
              </View>
              <Text style={[ui.muted, ui.center]}>{shortLabels[action]}</Text>
              <View style={styles.price}>
                <Icon name="diamond-outline" tint={color.lime} size={12} />
                <Text style={ui.reward}>{price}</Text>
              </View>
            </Pressable>
          );
        })}
        </View>
      </> : companions.map(item => {
        const active = item.id === companion.id;
        const unlocked = game.unlocked.includes(item.id);
        const price = recruitPrice(game, item);
        const shortfall = price > 0 ? Math.max(0, price - game.coins) : 0;
        return (
          <View key={item.id} style={[ui.card, ui.panel, { borderTopColor: item.accent }]}>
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
  balance: { backgroundColor: color.card, borderRadius: 20, paddingHorizontal: 11, paddingVertical: 9, gap: 6 },
  tabs: { flexDirection: 'row', borderRadius: 15, backgroundColor: color.inset, padding: 4, gap: 4 },
  tab: { flex: 1, justifyContent: 'center', minHeight: 46, padding: 8, borderRadius: 11, borderWidth: 1, borderColor: 'transparent' },
  stage: { flexGrow: 1, minHeight: 260, justifyContent: 'flex-start', paddingVertical: 12 },
  portrait: { position: 'absolute', top: 0, bottom: 0, right: 0, width: '75%', alignItems: 'center', justifyContent: 'center' },
  quote: { alignSelf: 'flex-start', width: '40%', maxWidth: 190, minHeight: 50, justifyContent: 'center',
    borderWidth: 1, borderRadius: 16, padding: 10, backgroundColor: color.card, marginTop: 21 },
  tail: { position: 'absolute', right: -5, bottom: 10, width: 9, height: 9, borderTopWidth: 1, borderRightWidth: 1,
    transform: [{ rotate: '45deg' }], backgroundColor: color.card },
  loyalty: { gap: 6, marginTop: 7 },
  actions: { flexDirection: 'row', paddingVertical: 8, paddingHorizontal: 4, gap: 2 },
  action: { flex: 1, alignItems: 'center', justifyContent: 'flex-start', gap: 4, paddingVertical: 3 },
  actionIcon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  price: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  identity: { gap: 4 },
});
