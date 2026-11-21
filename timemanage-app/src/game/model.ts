export const days = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
export const categories = ['Учёба', 'Дела', 'Личное', 'Творчество'] as const;
export const difficulties = [
  { label: 'Мелкая шалость', xp: 30, coins: 15 },
  { label: 'Серьёзная схема', xp: 60, coins: 30 },
  { label: 'План уровня босса', xp: 100, coins: 50 },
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
export type Ritual = { id: string; title: string; dates: string[] };
export type Game = {
  plans: Plan[];
  rituals: Ritual[];
  xp: number;
  coins: number;
  unlocked: string[];
  active: string;
};

const ranks = ['Начинающий пакостник', 'Мастер хитрых схем', 'Архитектор хаоса', 'Гений диванных заговоров'];
export const xpPerLevel = 100;
export const levelFor = (xp: number) => Math.floor(xp / xpPerLevel) + 1;
export const rankFor = (level: number) => ranks[level - 1] ?? 'Легенда логова';
export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2);
export const ritualReward = { xp: 20, coins: 10 };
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
    active, unlocked: [active], xp: 0, coins: 0,
    rituals: [{ id: 'starter-ritual', title: 'Коварно выпить стакан воды', dates: [] }],
    plans: [
      { id: 'starter-coffee', date, title: 'Захватить контроль над утренним кофе', start: '09:00', end: '09:15', category: 'Личное', difficulty: 0 },
      { id: 'starter-tasks', date, title: 'Разобраться с горой задач', start: '11:30', end: '12:00', category: 'Дела', difficulty: 1 },
    ],
  };
}
