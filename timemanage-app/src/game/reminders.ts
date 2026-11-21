import { useEffect, useState } from 'react';
import { AppState, Platform } from 'react-native';

import { type Companion, pickLine } from '../../data/companions';
import type { Plan } from './model';

const channelId = 'boss-plan-reminders';
const prefix = 'boss-plan:';
export const remindersSupported = Platform.OS === 'android' || Platform.OS === 'ios';
type Notifications = typeof import('expo-notifications');
let modulePromise: Promise<Notifications> | undefined;
let queue = Promise.resolve();

function notifications() {
  return modulePromise ??= import('expo-notifications').then(api => {
    api.setNotificationHandler({ handleNotification: async () => ({
      shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false,
    }) });
    return api;
  }).catch(error => {
    modulePromise = undefined;
    throw error;
  });
}

function allowed(api: Notifications, permission: Awaited<ReturnType<Notifications['getPermissionsAsync']>>) {
  return permission.granted || permission.ios?.status === api.IosAuthorizationStatus.PROVISIONAL
    || permission.ios?.status === api.IosAuthorizationStatus.EPHEMERAL;
}

export async function requestReminders() {
  if (!remindersSupported) return false;
  const api = await notifications();
  if (Platform.OS === 'android') {
    await api.setNotificationChannelAsync(channelId, { name: 'Напоминания об операциях', importance: api.AndroidImportance.DEFAULT });
  }
  const current = await api.getPermissionsAsync();
  return allowed(api, current) || (current.canAskAgain && allowed(api, await api.requestPermissionsAsync()));
}

async function reconcile(enabled: boolean, plans: Plan[], companion: Companion) {
  const api = await notifications();
  const existing = (await api.getAllScheduledNotificationsAsync()).filter(item => item.identifier.startsWith(prefix));
  const desired = new Map<string, { at: number; task: string; signature: string }>();
  const permitted = enabled && allowed(api, await api.getPermissionsAsync());
  if (permitted) {
    const now = Date.now();
    const candidates = plans.filter(plan => !plan.completed).map(plan => ({
      plan, at: new Date(`${plan.date}T${plan.start}:00`).getTime() - 15 * 60000,
    })).filter(item => item.at > now).sort((a, b) => a.at - b.at);
    // Keep slots free for other local notifications on iOS.
    for (const { plan, at } of Platform.OS === 'ios' ? candidates.slice(0, 60) : candidates) {
      desired.set(prefix + plan.id, { at, task: plan.title, signature: JSON.stringify([
        at, plan.title, companion.id, companion.name, companion.lines.reminder, companion.lines.reminderTitle,
      ]) });
    }
  }

  for (const item of existing) {
    if (desired.get(item.identifier)?.signature === item.content.data?.signature) desired.delete(item.identifier);
    else await api.cancelScheduledNotificationAsync(item.identifier);
  }
  for (const [identifier, item] of desired) {
    if (item.at <= Date.now()) continue;
    const variables = { task: item.task };
    await api.scheduleNotificationAsync({
      identifier,
      content: {
        title: `${companion.name} · ${pickLine(companion, 'reminderTitle', undefined, variables)}`,
        body: pickLine(companion, 'reminder', undefined, variables),
        data: { signature: item.signature },
      },
      trigger: { type: api.SchedulableTriggerInputTypes.DATE, date: new Date(item.at), channelId },
    });
  }
  return enabled && !permitted ? 'permission' as const : undefined;
}

export function useReminders(enabled: boolean | undefined, plans: Plan[] | undefined, companion: Companion) {
  const [status, setStatus] = useState<'permission' | 'error'>();
  useEffect(() => {
    if (!remindersSupported || enabled === undefined || !plans) return;
    let mounted = true;
    const sync = () => {
      queue = queue.then(async () => {
        if (!mounted) return;
        try {
          const result = await reconcile(enabled, plans, companion);
          if (mounted) setStatus(result);
        } catch {
          if (mounted) setStatus('error');
        }
      });
    };
    sync();
    const subscription = AppState.addEventListener('change', state => { if (state === 'active') sync(); });
    return () => { mounted = false; subscription.remove(); };
  }, [enabled, plans, companion]);
  return status;
}
