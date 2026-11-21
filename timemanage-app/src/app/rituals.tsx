import { useState } from 'react';
import { Text, View } from 'react-native';

import { Button, Checkbox, Chip, color, Field, Icon, IconButton, Page, Sheet, ui, TerminalCard } from '../components/game-ui';
import { Projects } from '../components/projects';
import { RitualsCompanion } from '../components/rituals-companion';
import { newId, ritualReward, streak } from '../game/model';
import { useGame } from '../game/use-game';

export default function RitualsScreen() {
  const { game, companion, today, addRitual, toggleRitual } = useGame();
  const [title, setTitle] = useState<string>();
  const [projects, setProjects] = useState(false);
  const [creating, setCreating] = useState(false);
  const rituals = game?.rituals ?? [];
  return (
    <Page overlay={<RitualsCompanion key={companion.id + String(projects)} companion={companion} projects={projects} />}>
      <View style={ui.between}>
        <View style={[ui.wrap, ui.flex]}>
          <Chip label="Ритуалы" selected={!projects} onPress={() => setProjects(false)} />
          <Chip label="Мегапроекты" selected={projects} onPress={() => setProjects(true)} />
        </View>
        <IconButton name="add" primary onPress={() => projects ? setCreating(true) : setTitle('')}
          label={projects ? 'Добавить мегапроект' : 'Добавить ритуал'} />
      </View>
      {projects ? <Projects creating={creating} close={() => setCreating(false)} /> : <>
      <TerminalCard style={ui.panel}>
        <View style={ui.between}>
          <Text style={ui.title}>Отметки на сегодня</Text>
          <Text style={ui.badge}>{rituals.filter(ritual => ritual.dates.includes(today)).length} / {rituals.length}</Text>
        </View>
        <Text style={ui.reward}>За отметку · +{ritualReward.xp} XP · +{ritualReward.coins} Кристаллов</Text>
      </TerminalCard>
      {rituals.map(ritual => (
        <TerminalCard key={ritual.id} style={[ui.panel, ui.between]}>
          <View style={[ui.flex, ui.stack]}>
            <Text style={ui.title}>{ritual.title}</Text>
            <View style={ui.row}>
              <Icon name="flame" size={17} tint={color.pink} />
              <Text style={ui.muted}>Серия · {streak(ritual.dates, today)}</Text>
            </View>
          </View>
          <Checkbox checked={ritual.dates.includes(today)} label={ritual.title} onPress={() => toggleRitual(ritual.id)} />
        </TerminalCard>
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
