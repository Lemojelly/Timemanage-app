import { useState } from 'react';
import { Text, View } from 'react-native';

import { Button, Checkbox, Chip, color, Field, Header, Icon, Page, Sheet, ui } from '../components/game-ui';
import { Projects } from '../components/projects';
import { newId, ritualReward, streak } from '../game/model';
import { useGame } from '../game/use-game';

export default function RitualsScreen() {
  const { game, today, addRitual, toggleRitual } = useGame();
  const [title, setTitle] = useState<string>();
  const [projects, setProjects] = useState(false);
  const [creating, setCreating] = useState(false);
  const rituals = game?.rituals ?? [];
  return (
    <Page>
      <Header title={projects ? 'Мегапроекты' : 'Ритуалы'}
        action={() => projects ? setCreating(true) : setTitle('')}
        label={projects ? 'Добавить мегапроект' : 'Добавить ритуал'} />
      <View style={ui.wrap}>
        <Chip label="Ритуалы" selected={!projects} onPress={() => setProjects(false)} />
        <Chip label="Мегапроекты" selected={projects} onPress={() => setProjects(true)} />
      </View>
      {projects ? <Projects creating={creating} close={() => setCreating(false)} /> : <>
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
      </>}
    </Page>
  );
}
