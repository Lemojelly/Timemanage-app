import { useState } from 'react';
import { Linking, Text, View } from 'react-native';

import { remindersSupported, requestReminders } from '../game/reminders';
import { useGame } from '../game/use-game';
import { Button, Sheet, ui, useInterfacePalette } from './game-ui';
import { PixelPressable } from './pixel-pressable';

export function ReminderSettings({ close }: { close: () => void }) {
  const palette = useInterfacePalette();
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
  const enabled = game?.reminders ?? false;
  const disabled = !remindersSupported || pending;
  return (
    <Sheet title="Настройки уведомлений" onClose={close}>
      <View style={ui.between}>
        <Text style={[ui.title, ui.flex]}>Напоминать за 15 минут до плана</Text>
        <PixelPressable accessibilityRole="switch" accessibilityState={{ checked: enabled, disabled }} disabled={disabled}
          accessibilityLabel="Напоминать за 15 минут до плана" onPress={() => { void change(!enabled); }}
          style={[ui.iconButton, { width: 58, borderColor: palette.line, borderBottomColor: palette.keyEdge,
            backgroundColor: enabled ? companion.accent : palette.inset }, disabled && ui.pressed]}>
          <Text style={[ui.badge, { color: enabled ? palette.bg : palette.lilac }]}>{enabled ? 'ВКЛ' : 'ВЫКЛ'}</Text>
        </PixelPressable>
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
