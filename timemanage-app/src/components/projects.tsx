import { useState } from 'react';
import { Text, View } from 'react-native';

import { newId } from '../game/model';
import { criticalProject, jackpot, projectProgress, stageReward, validDate } from '../game/operations';
import { useGame } from '../game/use-game';
import { DateField } from './date-time-fields';
import { Button, Checkbox, color, EnergyMeter, Field, Icon, Sheet, ui, TerminalCard, useInterfacePalette } from './game-ui';

function ProjectForm({ close }: { close: () => void }) {
  const { addProject, today } = useGame();
  const [title, setTitle] = useState('');
  const [deadline, setDeadline] = useState(today);
  const [stageList, setStageList] = useState('');
  const [error, setError] = useState('');

  return (
    <Sheet title="Новый мегапроект" onClose={close}>
      <Field label="Название цели" value={title} onChangeText={setTitle} maxLength={100} />
      <DateField label="Дедлайн" value={deadline} today={today} onChange={setDeadline} />
      <Text style={ui.muted}>Срок истекает в конце указанного дня.</Text>
      <Field label="Этапы · по одному на строку" value={stageList} onChangeText={setStageList} multiline maxLength={3000} />
      {!!error && <Text accessibilityLiveRegion="polite" style={ui.error}>{error}</Text>}
      <Button label="Создать мегапроект" onPress={() => {
        const stages = stageList.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
        if (!title.trim() || !stages.length) return setError('Введи название цели и хотя бы один этап.');
        if (stages.some(stage => stage.length > 100)) return setError('Для каждого этапа доступно до 100 символов.');
        if (!validDate(deadline)) return setError('Выбери дату дедлайна.');
        addProject({
          id: newId(), title: title.trim(), deadline,
          stages: stages.map(title => ({ id: newId(), title, done: false })),
        });
        close();
      }} />
    </Sheet>
  );
}

export function Projects({ creating, close }: { creating: boolean; close: () => void }) {
  const palette = useInterfacePalette();
  const { game, now, companion, addStage, markStage } = useGame();
  const [editor, setEditor] = useState<{ id: string; title: string }>();
  const projects = game?.projects ?? [];
  return (
    <>
      <TerminalCard style={ui.panel}>
        <Text style={ui.title}>Награды за мегапроекты</Text>
        <Text style={ui.reward}>Этап · +{stageReward.xp} XP · +{stageReward.coins} Кристаллов</Text>
        <Text style={ui.reward}>Джекпот · +{jackpot.xp} XP · +{jackpot.coins} Кристаллов</Text>
        {projects.length === 0 && <Text style={ui.muted}>Нажми «+», чтобы добавить цель и разбить её на этапы.</Text>}
      </TerminalCard>
      {projects.map(project => {
        const progress = projectProgress(project);
        const critical = criticalProject(project, now);
        return (
          <TerminalCard key={project.id} style={ui.panel} tint={critical ? color.pink + '85' : undefined}>
            <Text accessibilityRole="header" style={ui.title}>{project.title}</Text>
            <Text style={ui.muted}>Дедлайн · {project.deadline.split('-').reverse().join('.')}</Text>
            {critical && <View style={ui.row}>
              <Icon name="warning-outline" tint={color.pink} size={17} />
              <Text style={ui.error}>Критическая фаза!</Text>
            </View>}
            <Text style={progress.complete ? ui.reward : [ui.badge, { color: palette.lilac }]}>Готовность плана · {progress.percent}%</Text>
            <EnergyMeter current={progress.done} max={progress.total} tint={critical ? color.pink : companion.accent} label="Готовность плана" />
            {project.stages.map(stage => (
              <View key={stage.id} style={ui.between}>
                <Text style={[ui.body, ui.flex]}>{stage.title}</Text>
                <Checkbox checked={stage.done} label={stage.title} onPress={() => markStage(project.id, stage.id)} />
              </View>
            ))}
            {progress.complete ? <Text style={ui.reward}>Джекпот получен</Text> :
              <Button label="Добавить этап" secondary onPress={() => setEditor({ id: project.id, title: '' })} />}
          </TerminalCard>
        );
      })}
      {creating && <ProjectForm close={close} />}
      {editor && <Sheet title="Новый этап" onClose={() => setEditor(undefined)}>
        <Field label="Название этапа" value={editor.title} maxLength={100} onChangeText={title => setEditor({ ...editor, title })} />
        <Button label="Добавить этап" disabled={!editor.title.trim()} onPress={() => {
          addStage(editor.id, editor.title.trim());
          setEditor(undefined);
        }} />
      </Sheet>}
    </>
  );
}
