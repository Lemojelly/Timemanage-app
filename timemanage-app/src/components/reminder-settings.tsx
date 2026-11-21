import { useState } from 'react';
import { Linking, Switch, Text, View } from 'react-native';

import { remindersSupported, requestReminders } from '../game/reminders';
import { useGame } from '../game/use-game';
import { Button, color, Sheet, ui } from './game-ui';

export function ReminderSettings({ close }: { close: () => void }) {
  const { game, companion, setReminders, reminderStatus } = useGame();
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<'permission' | 'error'>();

  async function change(enabled: boolean) {
    if (!enabled) {
      setMessage(undefined);
      setReminders(false);
      return;
    }
    setPending(true);
    setMessage(undefined);
    try {
      if (await requestReminders()) setReminders(true);
      else setMessage('permission');
    } catch {
      setMessage('error');
    } finally {
      setPending(false);
    }
  }

  const status = message ?? reminderStatus;
  return (
    <Sheet title="Настройки уведомлений" onClose={close}>
      <View style={ui.between}>
        <Text style={[ui.title, ui.flex]}>Напоминать за 15 минут до плана</Text>
        <Switch value={game?.reminders ?? false} disabled={!remindersSupported || pending}
          accessibilityLabel="Напоминать за 15 минут до плана" onValueChange={change}
          trackColor={{ true: companion.accent, false: color.line }} />
      </View>
      <Text style={ui.muted}>{remindersSupported
        ? 'Активный компаньон напомнит о предстоящих операциях. Разрешение запрашивается при включении.'
        : 'Локальные напоминания доступны в мобильном приложении.'}</Text>
      {status === 'permission' && <>
        <Text style={ui.muted}>Разреши уведомления в настройках устройства, чтобы получать напоминания.</Text>
        <Button label="Открыть настройки устройства" secondary
          onPress={() => { void Linking.openSettings().catch(() => setMessage('error')); }} />
      </>}
      {status === 'error' && <Text style={ui.error}>Уведомления сейчас недоступны. Попробуй снова или проверь настройки устройства.</Text>}
    </Sheet>
  );
}
