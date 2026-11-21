import { Text, View } from 'react-native';

import { companions } from '../../data/companions';
import { Avatar, Button, color, Header, Icon, Page, ui } from '../components/game-ui';
import { useGame } from '../game/use-game';

export default function LairScreen() {
  const { game, companion, speech, selectCompanion } = useGame();
  if (!game) return null;

  return (
    <Page>
      <Header title="Логово" />
      <View style={[ui.card, ui.panel, { borderTopColor: companion.accent }]}>
        <Text style={ui.badge}>АКТИВНЫЙ КОМПАНЬОН</Text>
        <View style={ui.row}>
          <Avatar companion={companion} emotion={speech?.emotion} size={84} />
          <View style={[ui.flex, ui.stack]}>
            <Text style={ui.rank}>{companion.name}</Text>
            <Text style={ui.muted}>{companion.title}</Text>
          </View>
        </View>
        <Text style={ui.body}>{companion.personality}</Text>
        {speech && <Text style={ui.body}>{speech.line}</Text>}
      </View>
      <View style={ui.between}>
        <Text style={ui.title}>Коллекция</Text>
        <View style={ui.row}>
          <Icon name="diamond-outline" tint={color.lime} size={18} />
          <Text style={ui.reward}>{game.coins} Кристаллов</Text>
        </View>
      </View>
      {companions.map(item => {
        const active = item.id === companion.id;
        const unlocked = active || game.unlocked.includes(item.id);
        return (
          <View key={item.id} style={[ui.card, ui.panel]}>
            <View style={ui.row}>
              <Avatar companion={item} />
              <View style={[ui.flex, ui.stack]}>
                <Text style={ui.title}>{item.name}</Text>
                <Text style={ui.muted}>{item.title}</Text>
              </View>
              <Icon name={unlocked ? 'checkmark-circle-outline' : 'lock-closed-outline'} tint={item.accent} size={20} />
            </View>
            {active ? <Text style={ui.badge}>В КОМАНДЕ</Text> : (
              <Button secondary={unlocked} disabled={!unlocked && game.coins < item.price}
                label={unlocked ? 'Выбрать' : `Открыть · ${item.price} Кристаллов`} onPress={() => selectCompanion(item.id)} />
            )}
          </View>
        );
      })}
    </Page>
  );
}
