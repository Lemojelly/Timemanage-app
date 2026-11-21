import { useEffect, useState } from 'react';
import { AppState, StyleSheet, Text, View } from 'react-native';

import { type Companion, pickLine } from '../../data/companions';
import { Button, Chip, Field, Page, Sheet, ui, TerminalCard } from '../components/game-ui';
import { CompanionScene } from '../components/lair-scene';
import { activeFocusReward, type Focus, focusDuration, focusLimits, focusMinutes, focusPhase, focusReward, validFocus } from '../game/operations';
import { useGame } from '../game/use-game';

const focusBackground = require('../../assets/images/companions/background_beta.png');

function formatClock(seconds: number) {
  return [Math.floor(seconds / 60), seconds % 60].map(value => String(value).padStart(2, '0')).join(':');
}

function Countdown({ focus, accent }: { focus: Focus; accent: string }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const update = () => setNow(Date.now());
    const tick = setInterval(update, 250);
    const subscription = AppState.addEventListener('change', state => { if (state === 'active') update(); });
    return () => { clearInterval(tick); subscription.remove(); };
  }, []);

  const phase = focusPhase(focus, now);
  return (
    <View>
      <Text accessibilityLiveRegion="polite" style={[ui.muted, ui.center, { color: accent }]}>
        {focus.interval ? `${phase.resting ? 'Перерыв' : 'Работа'} · Раунд ${phase.round} из ${phase.rounds}` : 'Спринт идёт'}
      </Text>
      <Text style={[styles.clock, { color: accent }]}>{formatClock(phase.seconds)}</Text>
    </View>
  );
}

function FocusCompanion({ companion, running }: { companion: Companion; running: boolean }) {
  const [line, setLine] = useState(() => pickLine(companion, 'focus'));
  useEffect(() => {
    if (!running) return;
    const talk = setInterval(() => setLine(previous => pickLine(companion, 'focus', previous)), 60000);
    return () => clearInterval(talk);
  }, [companion, running]);

  return (
    <View style={ui.stack}>
      <CompanionScene key={String(running)} focusing={running} companion={companion} line={running ? line : undefined} background={focusBackground} compact />
      <Text style={[ui.muted, ui.center, { color: companion.highlight }]}>{companion.name}</Text>
    </View>
  );
}

export default function FocusScreen() {
  const { game, companion, startFocus, cancelFocus } = useGame();
  const [work, setWork] = useState('25');
  const [rest, setRest] = useState('5');
  const [rounds, setRounds] = useState('4');
  const [interval, setIntervalMode] = useState(false);
  const [confirm, setConfirm] = useState<string>();
  const focus = game?.focus;
  const settings = { minutes: Number(work), interval: interval ? { restMinutes: Number(rest), rounds: Number(rounds) } : undefined };
  const valid = validFocus(settings);
  const bonus = focus ? activeFocusReward(focus) : focusReward(settings);

  return (
    <Page fill>
      <FocusCompanion key={companion.id} companion={companion} running={Boolean(focus)} />
      <TerminalCard style={[ui.panel, styles.controls]}>
        {focus ? <Countdown key={focus.id} focus={focus} accent={companion.highlight} /> :
          <Text style={[styles.clock, { color: companion.highlight }]}>{valid ? formatClock(settings.minutes * 60) : '—:—'}</Text>}
        {!focus && <>
          <View style={styles.presets}>
            <Chip label="Один спринт" selected={!interval} onPress={() => setIntervalMode(false)} />
            <Chip label="Интервалы" selected={interval} onPress={() => setIntervalMode(true)} />
          </View>
          <View style={styles.presets}>
            {focusMinutes.map(preset => <Chip key={preset} label={`${preset} мин`} selected={String(preset) === work}
              onPress={() => setWork(String(preset))} />)}
          </View>
          <Field label="Работа, мин" keyboardType="number-pad" maxLength={3} value={work} onChangeText={setWork} />
          {interval && <View style={ui.row}>
            <Field label="Перерыв, мин" keyboardType="number-pad" maxLength={2} value={rest} onChangeText={setRest} />
            <Field label="Раунды" keyboardType="number-pad" maxLength={2} value={rounds} onChangeText={setRounds} />
          </View>}
          {!valid && <Text style={ui.error}>Работа 1–{focusLimits.work} мин{interval ? `, перерыв 1–${focusLimits.rest} мин, раунды 2–${focusLimits.rounds}` : ''}.</Text>}
          {valid && interval && <Text style={[ui.muted, ui.center]}>Вместе с перерывами · {focusDuration(settings) / 60000} мин</Text>}
        </>}
        {(focus || valid) && <Text style={[ui.reward, ui.center]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>Бонус · +{bonus.xp} XP · +{bonus.coins} Кристаллов</Text>}
        {focus ? <Button label="Прервать спринт" onPress={() => setConfirm(focus.id)} secondary />
          : <Button label={interval ? 'Начать интервалы' : 'Начать спринт'} disabled={!valid}
              onPress={() => startFocus(settings)} accent={companion.accent} />}
      </TerminalCard>
      {focus && confirm === focus.id && <Sheet title="Прервать спринт?" onClose={() => setConfirm(undefined)}>
        <Text style={ui.body}>Бонус начисляется после завершения {focus.interval ? 'всех раундов' : 'спринта'}.</Text>
        <Button label="Прервать" onPress={() => { setConfirm(undefined); cancelFocus(); }} />
        <Button label="Продолжить спринт" secondary onPress={() => setConfirm(undefined)} />
      </Sheet>}
    </Page>
  );
}

const styles = StyleSheet.create({
  controls: { gap: 12 },
  clock: { fontFamily: 'BossPixel', fontSize: 40, lineHeight: 52, textAlign: 'center' },
  presets: { flexDirection: 'row', justifyContent: 'center', gap: 8 },
});
