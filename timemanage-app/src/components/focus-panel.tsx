import { useEffect, useState } from 'react';
import { AppState, StyleSheet, Text, View } from 'react-native';

import { type Companion, pickLine } from '../../data/companions';
import { type Focus, focusMinutes, focusReward } from '../game/operations';
import { useGame } from '../game/use-game';
import { Avatar, Button, Sheet, ui } from './game-ui';

export function FocusPicker({ close }: { close: () => void }) {
  const { startFocus, companion } = useGame();
  return (
    <Sheet title="Режим заговора" onClose={close}>
      <Text style={ui.body}>Выбери время для одного дела. Спринт продолжится при сворачивании приложения.</Text>
      {focusMinutes.map(minutes => {
        const bonus = focusReward(minutes);
        return <Button key={minutes} label={`${minutes} мин · +${bonus.xp} XP · +${bonus.coins} Кристаллов`}
          accent={companion.accent} onPress={() => { startFocus(minutes); close(); }} />;
      })}
    </Sheet>
  );
}

export function ActiveFocus({ focus, companion }: { focus: Focus; companion: Companion }) {
  const { cancelFocus } = useGame();
  const [now, setNow] = useState(Date.now);
  const [line, setLine] = useState(() => pickLine(companion, 'focus'));
  const [confirm, setConfirm] = useState(false);
  useEffect(() => {
    const update = () => setNow(Date.now());
    const tick = setInterval(update, 250);
    const talk = setInterval(() => setLine(previous => pickLine(companion, 'focus', previous)), 60000);
    const subscription = AppState.addEventListener('change', state => { if (state === 'active') update(); });
    return () => { clearInterval(tick); clearInterval(talk); subscription.remove(); };
  }, [companion]);

  const seconds = Math.max(0, Math.ceil((focus.endsAt - now) / 1000));
  const clock = [Math.floor(seconds / 60), seconds % 60].map(value => String(value).padStart(2, '0')).join(':');
  return (
    <View style={[ui.card, ui.panel, { borderTopColor: companion.accent }]}>
      <Text style={ui.title}>Режим заговора</Text>
      <View style={ui.row}>
        <Avatar companion={companion} />
        <View style={[ui.bubble, { borderLeftColor: companion.accent }]}>
          <Text style={[ui.badge, { color: companion.highlight }]}>{companion.name}</Text>
          <Text style={ui.body}>{line}</Text>
        </View>
      </View>
      <Text style={[ui.rank, ui.center, styles.clock, { color: companion.highlight }]}>{clock}</Text>
      <Button label="Прервать спринт" secondary onPress={() => setConfirm(true)} />
      {confirm && <Sheet title="Прервать спринт?" onClose={() => setConfirm(false)}>
        <Text style={ui.body}>Бонус начисляется за полный спринт.</Text>
        <Button label="Прервать" onPress={cancelFocus} />
        <Button label="Продолжить спринт" secondary onPress={() => setConfirm(false)} />
      </Sheet>}
    </View>
  );
}

const styles = StyleSheet.create({
  clock: { fontVariant: ['tabular-nums'], fontSize: 42 },
});
