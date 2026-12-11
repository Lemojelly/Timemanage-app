import { PixelPressable } from '../components/pixel-pressable';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { pickLine } from '../../data/companions';
import { DateField, TimeField } from '../components/date-time-fields';
import { Badge, BossPanel, Button, ButtonShine, Chip, color, Field, Icon, IconButton, Page, PixelCursor, Sheet, ui, TerminalCard, useInterfacePalette } from '../components/game-ui';
import { CompanionDossier, CompletionCheckbox, OverdueMessage } from '../components/plan-details';
import { categories, dayOffset, days, difficulties, newId, type Plan, streak, timePattern, weekFor } from '../game/model';
import { criticalProject, deadlineAt } from '../game/operations';
import { useGame } from '../game/use-game';

function PlanEditor({ plan, existing, onClose }: { plan: Plan; existing: boolean; onClose: () => void }) {
  const { savePlan, removePlan, today } = useGame();
  const [draft, setDraft] = useState(plan);
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  function save() {
    const title = draft.title.trim();
    const start = draft.start.trim();
    const end = draft.end.trim();
    if (!title) return setError('Введи название операции.');
    if (!timePattern.test(start) || !timePattern.test(end)) return setError('Выбери время начала и конца.');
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
        <DateField label="Дата" value={draft.date} today={today} onChange={date => setDraft({ ...draft, date })} />
        <Field label="Название" value={draft.title} maxLength={100} onChangeText={title => setDraft({ ...draft, title })} />
        <TimeField label="Начало" value={draft.start} onChange={start => setDraft({ ...draft, start })} />
        <TimeField label="Конец" value={draft.end} fallback="10:00" onChange={end => setDraft({ ...draft, end })} />
        <Badge>Категория</Badge>
        <View style={ui.wrap}>
          {categories.map(category => <Chip key={category} label={category} selected={draft.category === category}
            onPress={() => setDraft({ ...draft, category })} />)}
        </View>
        <Badge>Сложность</Badge>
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
  const palette = useInterfacePalette();
  const { today, now, game, companion, speak, togglePlan, checkIn } = useGame();
  const checkIns = game?.checkIns ?? [];
  const [selected, setSelected] = useState<string>();
  const [editor, setEditor] = useState<{ plan: Plan; existing: boolean }>();
  const [dossierOpen, setDossierOpen] = useState(false);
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
      <BossPanel onOpenDossier={() => setDossierOpen(true)} />
      <TerminalCard style={ui.panel}>
        <View style={ui.between}>
          <Text style={[ui.title, ui.flex]}>Ежедневная отметка</Text>
          <Badge>Серия · {streak(checkIns, today)}</Badge>
        </View>
        {checkIns.includes(today) ? <Text accessibilityLiveRegion="polite" style={ui.reward}>Сегодня отмечено</Text>
          : <Button label="Отметиться сегодня" onPress={checkIn} accent={companion.accent} />}
      </TerminalCard>
      {critical && <CriticalMessage key={`${companion.id}:${critical.id}`} title={critical.title} />}
      <View style={ui.stack}>
        <View style={ui.between}>
          <IconButton name="chevron-back" label="Предыдущая неделя" onPress={() => setSelected(dayOffset(date, -7))} />
          <Badge>{week[0].slice(5).split('-').reverse().join('.')} — {week[6].slice(5).split('-').reverse().join('.')}</Badge>
          <IconButton name="chevron-forward" label="Следующая неделя" onPress={() => setSelected(dayOffset(date, 7))} />
        </View>
        <View style={styles.week}>
          {week.map((day, index) => (
            <PixelPressable key={day} accessibilityRole="button" accessibilityLabel={`${days[index]}, ${day}${day === today ? ', сегодня' : ''}`}
              accessibilityState={{ selected: day === date }} onPress={() => setSelected(day === today ? undefined : day)}
              style={[styles.day, { backgroundColor: palette.card, borderColor: palette.line, borderBottomColor: palette.keyEdge }, day === today && { borderColor: companion.accent },
                day === date && { backgroundColor: palette.primary, borderColor: companion.accent, borderBottomColor: palette.keyEdge }]}>
              <ButtonShine pressed={day === date} />
              {day === date && <View pointerEvents="none" style={ui.dayCursor}><PixelCursor tint={companion.highlight} /></View>}
              <Text style={[ui.muted, day === date && ui.selectedText]}>{days[index]}</Text>
              <Text style={[ui.title, day === date && ui.selectedText]}>{Number(day.slice(-2))}</Text>
            </PixelPressable>
          ))}
        </View>
      </View>
      <View style={ui.between}>
        <Text style={ui.title}>Операции</Text>
        <View style={ui.row}>
          <Text style={ui.muted}>{plans.filter(plan => plan.completed).length} / {plans.length} выполнено</Text>
          <IconButton name="add" label="Добавить операцию" onPress={add} primary accent={companion.accent} />
        </View>
      </View>
      {empty && <TerminalCard style={styles.empty}>
        <Icon name="moon-outline" size={29} />
        <Text style={ui.title}>На этот день планов нет</Text>
        <Button label="Добавить операцию" secondary onPress={add} />
      </TerminalCard>}
      {plans.map(plan => (
        <TerminalCard key={plan.id}>
          <View style={styles.plan}>
            <PixelPressable accessibilityRole="button" accessibilityLabel={`Изменить операцию: ${plan.title}`}
              onPress={() => setEditor({ existing: true, plan })} style={({ pressed }) => [styles.details, pressed && ui.pressed]}>
              <Badge>{plan.start} — {plan.end}</Badge>
              <Text style={ui.title}>{plan.title}</Text>
              <Text style={ui.muted}>{plan.category} · {difficulties[plan.difficulty].label}</Text>
            </PixelPressable>
            <CompletionCheckbox checked={Boolean(plan.completed)} label={plan.title} onPress={() => togglePlan(plan.id)} />
          </View>
          {!plan.completed && new Date(`${plan.date}T${plan.end}:00`).getTime() <= now &&
            <OverdueMessage key={`${companion.id}:${plan.title}`} companion={companion} title={plan.title} />}
        </TerminalCard>
      ))}
      {editor && <PlanEditor plan={editor.plan} existing={editor.existing} onClose={() => setEditor(undefined)} />}
      {dossierOpen && <CompanionDossier companion={companion} close={() => setDossierOpen(false)} />}
    </Page>
  );
}

function CriticalMessage({ title }: { title: string }) {
  const { companion } = useGame();
  const [line] = useState(() => pickLine(companion, 'critical', undefined, { task: title }));
  return (
    <TerminalCard style={ui.panel} tint={color.pink + '80'}>
      <Text style={ui.error}>Критическая фаза! · {title}</Text>
      <Text style={[ui.badge, { color: companion.highlight }]}>{companion.name}</Text>
      <Text accessibilityLiveRegion="polite" style={ui.body}>{line}</Text>
    </TerminalCard>
  );
}

const styles = StyleSheet.create({
  week: { flexDirection: 'row', gap: 4 },
  day: { flex: 1, minHeight: 52, alignItems: 'center', justifyContent: 'center', gap: 2,
    borderWidth: 2, borderBottomWidth: 3, borderColor: color.line, borderBottomColor: color.keyEdge, backgroundColor: color.card },
  plan: { flexDirection: 'row', alignItems: 'center', paddingRight: 12, gap: 4 },
  details: { flex: 1, padding: 16, gap: 6 },
  empty: { alignItems: 'center', padding: 20, gap: 12 },
});
