import type { Companion, Interaction } from '../../data/companions';
import type { Focus, Project } from './operations';

export const days = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
export const categories = ['Учёба', 'Дела', 'Личное', 'Творчество'] as const;
export const difficulties = [
  { label: 'Мелкая шалость', xp: 8, coins: 4 },
  { label: 'Серьёзная схема', xp: 16, coins: 8 },
  { label: 'План уровня босса', xp: 28, coins: 14 },
] as const;

export type Reward = { xp: number; coins: number };
export type Plan = {
  id: string;
  date: string;
  title: string;
  start: string;
  end: string;
  category: typeof categories[number];
  difficulty: 0 | 1 | 2;
  completed?: Reward;
};
export type Ritual = { id: string; title: string; dates: string[]; earned?: Record<string, Reward> };
export type Game = {
  plans: Plan[];
  rituals: Ritual[];
  xp: number;
  coins: number;
  unlocked: string[];
  active: string;
  loyalty: Record<string, number>;
  projects: Project[];
  reminders: boolean;
  checkIns: string[];
  focus?: Focus;
};

export const interactions = {
  coffee: { label: 'Угостить зловещим кофе', icon: 'cafe-outline', price: 10, points: 8 },
  scheme: { label: 'Обсудить план захвата мира', icon: 'map-outline', price: 20, points: 18 },
  artifact: { label: 'Подарить редкий артефакт', icon: 'gift-outline', price: 40, points: 38 },
  praise: { label: 'Похвалить за харизму', icon: 'sparkles-outline', price: 5, points: 4 },
} as const;

const alliances = [
  { points: 0, title: 'Случайные сообщники' },
  { points: 25, title: 'Проверенные союзники' },
  { points: 55, title: 'Мастера общего дела' },
  { points: 100, title: 'Непобедимый синдикат' },
];
export const maxLoyalty = alliances[alliances.length - 1].points;

export function allianceFor(points: number) {
  const nextIndex = alliances.findIndex(tier => tier.points > points);
  return nextIndex === -1
    ? { current: alliances[alliances.length - 1], next: undefined }
    : { current: alliances[nextIndex - 1], next: alliances[nextIndex] };
}

export function recruitPrice(game: Game, companion: Companion) {
  return companion.freeAtLevel !== undefined && levelFor(game.xp) >= companion.freeAtLevel ? 0 : companion.price;
}

export function isCompanionAvailable(id: string) {
  return id === 'vex';
}

export function activateCompanion(game: Game, companion: Companion) {
  if (!isCompanionAvailable(companion.id) || game.active === companion.id) return;
  const unlocked = game.unlocked.includes(companion.id);
  const price = unlocked ? 0 : recruitPrice(game, companion);
  if (price > 0 && price > game.coins) return;
  return {
    ...game,
    active: companion.id,
    coins: game.coins - price,
    unlocked: unlocked ? game.unlocked : [...game.unlocked, companion.id],
  };
}

export function applyInteraction(game: Game, id: string, action: Interaction) {
  const { points } = interactions[action];
  const current = game.loyalty[id] ?? 0;
  const price = interactionPrice(current, action);
  if (!isCompanionAvailable(id) || game.active !== id || !game.unlocked.includes(id) || (price > 0 && game.coins < price)) return;
  return {
    ...game,
    coins: game.coins - price,
    loyalty: { ...game.loyalty, [id]: Math.min(maxLoyalty, current + points) },
  };
}

export function interactionPrice(loyalty: number, action: Interaction) {
  return loyalty >= maxLoyalty ? 0 : interactions[action].price;
}

const previousIds: Record<string, string> = { curator: 'vex', observer: 'iskriks' };

export function restoreCompanions(saved: Omit<Game, 'loyalty' | 'projects' | 'reminders' | 'checkIns'>
  & Partial<Pick<Game, 'loyalty' | 'projects' | 'reminders' | 'checkIns'>>, roster: Companion[]): Game {
  const starter = roster[0].id;
  const updateId = (id: string) => Object.hasOwn(previousIds, id) ? previousIds[id] : id;
  const unlocked = [...new Set([starter, ...saved.unlocked.map(updateId)])];
  const active = updateId(saved.active);
  const loyalty = Object.fromEntries(Object.entries(saved.loyalty ?? {}).flatMap(([id, points]) =>
    Number.isFinite(points) && points >= 0 ? [[updateId(id), Math.min(maxLoyalty, Math.floor(points))]] : [],
  ));
  return {
    ...saved, unlocked, loyalty, projects: saved.projects ?? [], reminders: saved.reminders ?? false,
    checkIns: saved.checkIns ?? [],
    active: isCompanionAvailable(active) && unlocked.includes(active) && roster.some(item => item.id === active) ? active : starter,
  };
}

const ranks = ['Начинающий пакостник', 'Мастер хитрых схем', 'Архитектор хаоса', 'Гений диванных заговоров'];
export const xpPerLevel = 100;
export const levelFor = (xp: number) => Math.floor(xp / xpPerLevel) + 1;
export const rankFor = (level: number) => ranks[level - 1] ?? 'Легенда логова';
export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2);
export const ritualReward = { xp: 5, coins: 3 };
const legacyRitualReward = { xp: 20, coins: 10 };

export function updateRitual(ritual: Ritual, date: string) {
  const undo = ritual.dates.includes(date);
  const earned = { ...ritual.earned };
  // Older saves stored the date alone and always used the original reward.
  const amount = undo ? earned[date] ?? legacyRitualReward : ritualReward;
  if (undo) delete earned[date];
  else earned[date] = amount;
  const dates = undo ? ritual.dates.filter(item => item !== date) : [...ritual.dates, date];
  return { ritual: { ...ritual, dates, earned }, amount, undo };
}
export const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;

export function dateKey(date = new Date()) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function dayOffset(key: string, offset: number) {
  const date = new Date(key + 'T12:00:00');
  date.setDate(date.getDate() + offset);
  return dateKey(date);
}

export function weekFor(key: string) {
  const day = new Date(key + 'T12:00:00').getDay();
  const monday = dayOffset(key, -((day + 6) % 7));
  return days.map((_, index) => dayOffset(monday, index));
}

export function streak(dates: string[], today: string) {
  const checked = new Set(dates);
  let cursor = checked.has(today) ? today : dayOffset(today, -1);
  let count = 0;
  while (checked.has(cursor)) {
    count++;
    cursor = dayOffset(cursor, -1);
  }
  return count;
}

export function initialGame(active: string): Game {
  const date = dateKey();
  return {
    active, unlocked: [active], loyalty: {}, projects: [], reminders: false, checkIns: [], xp: 0, coins: 0,
    rituals: [{ id: 'starter-ritual', title: 'Коварно выпить стакан воды', dates: [] }],
    plans: [
      { id: 'starter-coffee', date, title: 'Захватить контроль над утренним кофе', start: '09:00', end: '09:15', category: 'Личное', difficulty: 0 },
      { id: 'starter-tasks', date, title: 'Разобраться с горой задач', start: '11:30', end: '12:00', category: 'Дела', difficulty: 1 },
    ],
  };
}
