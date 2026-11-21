import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { pickLine } from '../../data/companions';
import { ActiveFocus, FocusPicker } from '../components/focus-panel';
import { BossPanel, Button, Checkbox, Chip, color, Field, Header, Icon, IconButton, Page, Sheet, ui } from '../components/game-ui';
import { ReminderSettings } from '../components/reminder-settings';
import { categories, dayOffset, days, difficulties, newId, type Plan, timePattern, weekFor } from '../game/model';
import { criticalProject, deadlineAt } from '../game/operations';
import { useGame } from '../game/use-game';

function PlanEditor({ plan, existing, onClose }: { plan: Plan; existing: boolean; onClose: () => void }) {
  const { savePlan, removePlan } = useGame();
  const [draft, setDraft] = useState(plan);
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  function save() {
    const title = draft.title.trim();
    const start = draft.start.trim();
    const end = draft.end.trim();
    if (!title) return setError('Введи название операции.');
    if (!timePattern.test(start) || !timePattern.test(end)) return setError('Введи время в формате ЧЧ:ММ.');
    if (end <= start) return setError('Конец должен быть позже начала в тот же день.');
    savePlan({ ...draft, title, start, end });
    onClose();
  }

  return (
    <Sheet title={confirmDelete ? 'Удалить операцию?' : existing ? 'Изменить операцию' : 'Новая операция'} onClose={onClose}>
      {confirmDelete ? <>
        {plan.completed && <Text style={ui.muted}>Полученная награда останется у Босса.</Text>}
        <Button label="Удалить" onPress={() => { removePlan(plan.id); onClose(); }} />
        <Button label="Вернуться" secondary onPress={() => setConfirmDelete(false)} />
      </> : <>
        <Text style={ui.badge}>{plan.date.split('-').reverse().join('.')}</Text>
        <Field label="Название" value={draft.title} maxLength={100} onChangeText={title => setDraft({ ...draft, title })} />
        <View style={ui.row}>
          <Field label="Начало · ЧЧ:ММ" value={draft.start} maxLength={5} onChangeText={start => setDraft({ ...draft, start })} />
          <Field label="Конец · ЧЧ:ММ" value={draft.end} maxLength={5} onChangeText={end => setDraft({ ...draft, end })} />
        </View>
        <Text style={ui.badge}>Категория</Text>
        <View style={ui.wrap}>
          {categories.map(category => <Chip key={category} label={category} selected={draft.category === category}
            onPress={() => setDraft({ ...draft, category })} />)}
        </View>
        <Text style={ui.badge}>Сложность</Text>
        <View style={ui.wrap}>
          {difficulties.map((difficulty, index) => <Chip key={difficulty.label} label={difficulty.label}
            selected={draft.difficulty === index} onPress={() => setDraft({ ...draft, difficulty: index as Plan['difficulty'] })} />)}
        </View>
        {draft.completed && draft.difficulty !== plan.difficulty &&
          <Text style={ui.muted}>Новая сложность повлияет на награду при следующем выполнении.</Text>}
        <Text style={ui.reward}>+{difficulties[draft.difficulty].xp} XP · +{difficulties[draft.difficulty].coins} Кристаллов</Text>
        {!!error && <Text accessibilityLiveRegion="polite" style={ui.error}>{error}</Text>}
        <Button label="Сохранить" onPress={save} />
        {existing && <Button label="Удалить операцию" secondary onPress={() => setConfirmDelete(true)} />}
      </>}
    </Sheet>
  );
}

export default function PlansScreen() {
  const { today, now, game, companion, speak, togglePlan } = useGame();
  const [selected, setSelected] = useState<string>();
  const [editor, setEditor] = useState<{ plan: Plan; existing: boolean }>();
  const [settings, setSettings] = useState(false);
  const [focusPicker, setFocusPicker] = useState(false);
  const focus = game?.focus;
  const critical = game?.projects.filter(project => criticalProject(project, now))
    .sort((a, b) => deadlineAt(a) - deadlineAt(b))[0];
  const date = selected ?? today;
  const week = weekFor(date);
  const plans = (game?.plans ?? []).filter(plan => plan.date === date)
    .sort((first, second) => first.start.localeCompare(second.start) || first.end.localeCompare(second.end));
  const empty = plans.length === 0;

  useEffect(() => {
    speak(empty ? 'empty' : 'greeting');
  }, [date, empty, speak]);

  function add() {
    setEditor({ existing: false, plan: { id: newId(), date, title: '', start: '', end: '', category: 'Дела', difficulty: 0 } });
  }

  return (
    <Page>
      <View style={ui.between}>
        <Header title="Планы" />
        <View style={ui.row}>
          <IconButton name="settings-outline" label="Настройки уведомлений" onPress={() => setSettings(true)} />
          <IconButton name="add" label="Добавить операцию" onPress={add} primary accent={companion.accent} />
        </View>
      </View>
      <BossPanel />
      {critical && <CriticalMessage key={`${companion.id}:${critical.id}`} title={critical.title} />}
      {focus ? <ActiveFocus key={`${focus.id}:${companion.id}`} focus={focus} companion={companion} />
        : <Button label="Режим заговора" secondary onPress={() => setFocusPicker(true)} />}
      <View style={ui.stack}>
        <View style={ui.between}>
          <IconButton name="chevron-back" label="Предыдущая неделя" onPress={() => setSelected(dayOffset(date, -7))} />
          <Text style={ui.badge}>{week[0].slice(5).split('-').reverse().join('.')} — {week[6].slice(5).split('-').reverse().join('.')}</Text>
          <IconButton name="chevron-forward" label="Следующая неделя" onPress={() => setSelected(dayOffset(date, 7))} />
        </View>
        <View style={styles.week}>
          {week.map((day, index) => (
            <Pressable key={day} accessibilityRole="button" accessibilityLabel={`${days[index]}, ${day}${day === today ? ', сегодня' : ''}`}
              accessibilityState={{ selected: day === date }} onPress={() => setSelected(day === today ? undefined : day)}
              style={[styles.day, day === today && { borderColor: companion.accent },
                day === date && { backgroundColor: companion.accent, borderColor: companion.accent }]}>
              <Text style={[ui.muted, day === date && ui.selectedText]}>{days[index]}</Text>
              <Text style={[ui.title, day === date && ui.selectedText]}>{Number(day.slice(-2))}</Text>
            </Pressable>
          ))}
        </View>
      </View>
      <View style={ui.between}>
        <Text style={ui.title}>Операции</Text>
        <Text style={ui.muted}>{plans.filter(plan => plan.completed).length} / {plans.length} выполнено</Text>
      </View>
      {empty && <View style={[ui.card, styles.empty]}>
        <Icon name="moon-outline" size={29} />
        <Text style={ui.title}>На этот день планов нет</Text>
        <Button label="Добавить операцию" secondary onPress={add} />
      </View>}
      {plans.map(plan => (
        <View key={plan.id} style={[ui.card, styles.plan]}>
          <Pressable accessibilityRole="button" accessibilityLabel={`Изменить операцию: ${plan.title}`}
            onPress={() => setEditor({ existing: true, plan })} style={({ pressed }) => [styles.details, pressed && ui.pressed]}>
            <Text style={ui.badge}>{plan.start} — {plan.end}</Text>
            <Text style={ui.title}>{plan.title}</Text>
            <Text style={ui.muted}>{plan.category} · {difficulties[plan.difficulty].label}</Text>
          </Pressable>
          <Checkbox checked={Boolean(plan.completed)} label={plan.title} onPress={() => togglePlan(plan.id)} />
        </View>
      ))}
      {editor && <PlanEditor plan={editor.plan} existing={editor.existing} onClose={() => setEditor(undefined)} />}
      {settings && <ReminderSettings close={() => setSettings(false)} />}
      {focusPicker && <FocusPicker close={() => setFocusPicker(false)} />}
    </Page>
  );
}

function CriticalMessage({ title }: { title: string }) {
  const { companion } = useGame();
  const [line] = useState(() => pickLine(companion, 'critical', undefined, { task: title }));
  return (
    <View style={[ui.card, ui.panel, { borderTopColor: color.pink }]}>
      <Text style={ui.error}>Критическая фаза! · {title}</Text>
      <Text style={[ui.badge, { color: companion.highlight }]}>{companion.name}</Text>
      <Text accessibilityLiveRegion="polite" style={ui.body}>{line}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  week: { flexDirection: 'row', gap: 4 },
  day: { flex: 1, minHeight: 52, alignItems: 'center', justifyContent: 'center', gap: 2, borderRadius: 10,
    borderWidth: 1, borderColor: color.line, backgroundColor: color.card },
  plan: { flexDirection: 'row', alignItems: 'center', paddingRight: 12, gap: 4 },
  details: { flex: 1, padding: 13, gap: 5 },
  empty: { alignItems: 'center', padding: 20, gap: 12 },
});
