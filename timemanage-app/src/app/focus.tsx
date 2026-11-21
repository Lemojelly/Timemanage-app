import { useEffect, useState } from 'react';
import { AppState, StyleSheet, Text, View } from 'react-native';

import { type Companion, pickLine } from '../../data/companions';
import { Button, Chip, CompanionSprite, Header, Page, Sheet, ui } from '../components/game-ui';
import { type Focus, type FocusMinutes, focusMinutes, focusReward } from '../game/operations';
import { useGame } from '../game/use-game';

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

  const seconds = Math.max(0, Math.ceil((focus.endsAt - now) / 1000));
  return <Text style={[styles.clock, { color: accent }]}>{formatClock(seconds)}</Text>;
}

function FocusCompanion({ companion, running }: { companion: Companion; running: boolean }) {
  const [line, setLine] = useState(() => pickLine(companion, 'focus'));
  useEffect(() => {
    if (!running) return;
    const talk = setInterval(() => setLine(previous => pickLine(companion, 'focus', previous)), 60000);
    return () => clearInterval(talk);
  }, [companion, running]);

  return (
    <View style={styles.stage}>
      <View style={[styles.glow, { backgroundColor: companion.accent + '14', borderColor: companion.accent + '38' }]} />
      <View style={styles.sprite}><CompanionSprite companion={companion} /></View>
      <Text style={[ui.badge, ui.center, { color: companion.highlight }]}>{companion.name}</Text>
      {running && <Text accessibilityLiveRegion="polite" style={[ui.body, ui.center]}>{line}</Text>}
    </View>
  );
}

export default function FocusScreen() {
  const { game, companion, startFocus, cancelFocus } = useGame();
  const [minutes, setMinutes] = useState<FocusMinutes>(25);
  const [confirm, setConfirm] = useState<string>();
  const focus = game?.focus;
  const bonus = focusReward(focus?.minutes ?? minutes);

  return (
    <Page fill>
      <Header title="Режим заговора" />
      <FocusCompanion key={companion.id} companion={companion} running={Boolean(focus)} />
      <View style={styles.controls}>
        {focus ? <Countdown key={focus.id} focus={focus} accent={companion.highlight} /> :
          <Text style={[styles.clock, { color: companion.highlight }]}>{formatClock(minutes * 60)}</Text>}
        {!focus && <View style={styles.presets}>
          {focusMinutes.map(preset => <Chip key={preset} label={`${preset} мин`} selected={preset === minutes}
            onPress={() => setMinutes(preset)} />)}
        </View>}
        <Text style={[ui.reward, ui.center]}>За спринт · +{bonus.xp} XP · +{bonus.coins} Кристаллов</Text>
        {focus ? <Button label="Прервать спринт" onPress={() => setConfirm(focus.id)} secondary />
          : <Button label="Начать спринт" onPress={() => startFocus(minutes)} accent={companion.accent} />}
      </View>
      {focus && confirm === focus.id && <Sheet title="Прервать спринт?" onClose={() => setConfirm(undefined)}>
        <Text style={ui.body}>Бонус начисляется за полный спринт.</Text>
        <Button label="Прервать" onPress={() => { setConfirm(undefined); cancelFocus(); }} />
        <Button label="Продолжить спринт" secondary onPress={() => setConfirm(undefined)} />
      </Sheet>}
    </Page>
  );
}

const styles = StyleSheet.create({
  stage: { flexGrow: 1, minHeight: 240, justifyContent: 'center', alignItems: 'center', paddingBottom: 12, gap: 5 },
  sprite: { width: 245, height: 230, maxWidth: '100%', alignItems: 'center', justifyContent: 'center' },
  glow: { position: 'absolute', width: 190, height: 190, top: '45%', marginTop: -95, borderWidth: 1, borderRadius: 95 },
  controls: { gap: 12 },
  clock: { fontVariant: ['tabular-nums'], fontSize: 64, fontWeight: '900', textAlign: 'center' },
  presets: { flexDirection: 'row', justifyContent: 'center', gap: 8 },
});
