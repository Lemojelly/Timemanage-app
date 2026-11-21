import { useState } from 'react';
import { Text, View } from 'react-native';

import { Button, Checkbox, color, Field, Header, Icon, Page, Sheet, ui } from '../components/game-ui';
import { newId, ritualReward, streak } from '../game/model';
import { useGame } from '../game/use-game';

export default function RitualsScreen() {
  const { game, today, addRitual, toggleRitual } = useGame();
  const [title, setTitle] = useState<string>();
  const rituals = game?.rituals ?? [];
  return (
    <Page>
      <Header title="Ритуалы" action={() => setTitle('')} label="Добавить ритуал" />
      <View style={[ui.card, ui.panel]}>
        <View style={ui.between}>
          <Text style={ui.title}>Отметки на сегодня</Text>
          <Text style={ui.badge}>{rituals.filter(ritual => ritual.dates.includes(today)).length} / {rituals.length}</Text>
        </View>
        <Text style={ui.reward}>За отметку · +{ritualReward.xp} XP · +{ritualReward.coins} Кристаллов</Text>
      </View>
      {rituals.map(ritual => (
        <View key={ritual.id} style={[ui.card, ui.panel, ui.between]}>
          <View style={[ui.flex, ui.stack]}>
            <Text style={ui.title}>{ritual.title}</Text>
            <View style={ui.row}>
              <Icon name="flame" size={17} tint={color.pink} />
              <Text style={ui.muted}>Серия · {streak(ritual.dates, today)}</Text>
            </View>
          </View>
          <Checkbox checked={ritual.dates.includes(today)} label={ritual.title} onPress={() => toggleRitual(ritual.id)} />
        </View>
      ))}
      {title !== undefined && (
        <Sheet title="Новый ритуал" onClose={() => setTitle(undefined)}>
          <Field label="Название" value={title} onChangeText={setTitle} maxLength={100} />
          <Button label="Добавить" disabled={!title.trim()} onPress={() => {
            addRitual({ id: newId(), title: title.trim(), dates: [] });
            setTitle(undefined);
          }} />
        </Sheet>
      )}
    </Page>
  );
}
