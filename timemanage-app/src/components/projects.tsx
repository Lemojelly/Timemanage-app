import { useState } from 'react';
import { Text, View } from 'react-native';

import { newId } from '../game/model';
import { criticalProject, jackpot, projectProgress, stageReward, validDate } from '../game/operations';
import { useGame } from '../game/use-game';
import { Button, Checkbox, color, Field, Icon, Sheet, ui } from './game-ui';

function ProjectForm({ close }: { close: () => void }) {
  const { addProject, today } = useGame();
  const [title, setTitle] = useState('');
  const [deadline, setDeadline] = useState(today);
  const [stageList, setStageList] = useState('');
  const [error, setError] = useState('');

  return (
    <Sheet title="Новый мегапроект" onClose={close}>
      <Field label="Название цели" value={title} onChangeText={setTitle} maxLength={100} />
      <Field label="Дедлайн · ГГГГ-ММ-ДД" value={deadline} onChangeText={setDeadline} maxLength={10} />
      <Text style={ui.muted}>Срок истекает в конце указанного дня.</Text>
      <Field label="Этапы · по одному на строку" value={stageList} onChangeText={setStageList} multiline maxLength={3000} />
      {!!error && <Text accessibilityLiveRegion="polite" style={ui.error}>{error}</Text>}
      <Button label="Создать мегапроект" onPress={() => {
        const stages = stageList.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
        if (!title.trim() || !stages.length) return setError('Введи название цели и хотя бы один этап.');
        if (stages.some(stage => stage.length > 100)) return setError('Для каждого этапа доступно до 100 символов.');
        if (!validDate(deadline)) return setError('Введи существующую дату в формате ГГГГ-ММ-ДД.');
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
  const { game, now, companion, addStage, markStage } = useGame();
  const [editor, setEditor] = useState<{ id: string; title: string }>();
  const projects = game?.projects ?? [];
  return (
    <>
      <View style={[ui.card, ui.panel]}>
        <Text style={ui.title}>Награды за мегапроекты</Text>
        <Text style={ui.reward}>Этап · +{stageReward.xp} XP · +{stageReward.coins} Кристаллов</Text>
        <Text style={ui.reward}>Джекпот · +{jackpot.xp} XP · +{jackpot.coins} Кристаллов</Text>
        {projects.length === 0 && <Text style={ui.muted}>Нажми «+», чтобы добавить цель и разбить её на этапы.</Text>}
      </View>
      {projects.map(project => {
        const progress = projectProgress(project);
        const critical = criticalProject(project, now);
        return (
          <View key={project.id} style={[ui.card, ui.panel, { borderTopColor: critical ? color.pink : companion.accent }]}>
            <Text accessibilityRole="header" style={ui.title}>{project.title}</Text>
            <Text style={ui.muted}>Дедлайн · {project.deadline.split('-').reverse().join('.')}</Text>
            {critical && <View style={ui.row}>
              <Icon name="warning-outline" tint={color.pink} size={17} />
              <Text style={ui.error}>Критическая фаза!</Text>
            </View>}
            <Text style={progress.complete ? ui.reward : ui.badge}>Готовность плана · {progress.percent}%</Text>
            <View style={ui.track} accessibilityRole="progressbar" accessibilityLabel="Готовность плана"
              accessibilityValue={{ min: 0, max: progress.total, now: progress.done }}>
              <View style={[ui.bar, { width: `${progress.percent}%`, backgroundColor: critical ? color.pink : companion.accent }]} />
            </View>
            {project.stages.map(stage => (
              <View key={stage.id} style={ui.between}>
                <Text style={[ui.body, ui.flex]}>{stage.title}</Text>
                <Checkbox checked={stage.done} label={stage.title} onPress={() => markStage(project.id, stage.id)} />
              </View>
            ))}
            {progress.complete ? <Text style={ui.reward}>Джекпот получен</Text> :
              <Button label="Добавить этап" secondary onPress={() => setEditor({ id: project.id, title: '' })} />}
          </View>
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
