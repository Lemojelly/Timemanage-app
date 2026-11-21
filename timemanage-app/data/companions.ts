import type { ImageSourcePropType } from 'react-native';

export type Emotion = 'normal' | 'happy' | 'surprised';
export type Situation = 'greeting' | 'task' | 'ritual' | 'rank' | 'empty' | 'deadline';
export type Companion = {
  // Уникальный ID для сохранений. Для нового персонажа придумай новый ID.
  id: string;
  // Имя, которое увидит пользователь.
  name: string;
  // Короткая подпись под именем.
  title: string;
  // Описание характера в «Логове».
  personality: string;
  // Цвет рамки и иконки, например #9D6BFF.
  accent: string;
  // Иконка вместо PNG. Выбери shield-half, eye или flame.
  icon: 'shield-half' | 'eye' | 'flame';
  // Портреты. Для PNG используй require('../assets/images/companions/имя.png').
  avatar: {
    // Обычное выражение.
    normal?: ImageSourcePropType;
    // Довольное выражение после выполнения.
    happy?: ImageSourcePropType;
    // Удивлённое выражение при повышении ранга.
    surprised?: ImageSourcePropType;
  };
  // Цена открытия в Кристаллах. Первый персонаж доступен сразу.
  price: number;
  // По 1–20 вариантов в кавычках через запятую для каждой ситуации.
  lines: {
    // Вход в приложение или смена компаньона.
    greeting: string[];
    // Выполнен план. Можно использовать {task}, {xp}, {coins}, {level}.
    task: string[];
    // Отмечен ритуал. Доступны те же подстановки.
    ritual: string[];
    // Повышен уровень. Доступны те же подстановки.
    rank: string[];
    // На выбранный день нет планов.
    empty: string[];
    // Заглушки для будущих напоминаний о сроке.
    deadline: string[];
  };
};

// Поля идут в том же порядке, что и пояснения выше.
export const companions: Companion[] = [
  {
    id: 'curator',
    name: 'Куратор',
    title: '[Титул Куратора]',
    personality: '[Характер Куратора]',
    accent: '#9D6BFF',
    icon: 'shield-half',
    avatar: {},
    price: 0,
    lines: {
      greeting: ['[Приветствие 1]', '[Приветствие 2]'],
      task: ['[Похвала за задачу: {task}]', '[Награда: +{xp} XP, +{coins} Кристаллов]'],
      ritual: ['[Похвала за ритуал: {task}]'],
      rank: ['[Новый ранг: {level}]'],
      empty: ['[Пустой день]'],
      deadline: ['[Напоминание о дедлайне: {task}]'],
    },
  },
  {
    id: 'observer',
    name: 'Наблюдатель',
    title: '[Титул Наблюдателя]',
    personality: '[Характер Наблюдателя]',
    accent: '#B4F03C',
    icon: 'eye',
    avatar: {},
    price: 75,
    lines: {
      greeting: ['[Приветствие Наблюдателя 1]', '[Приветствие Наблюдателя 2]'],
      task: ['[План выполнен: {task}]', '[Получено Кристаллов: {coins}]'],
      ritual: ['[Ритуал выполнен: {task}]'],
      rank: ['[Повышение до уровня {level}]'],
      empty: ['[На сегодня планов нет]'],
      deadline: ['[Срок задачи: {task}]'],
    },
  },
];

type Variables = Partial<Record<'task' | 'xp' | 'coins' | 'level', string | number>>;
const fallbackLines = ['[Босс, я на связи.]', '[Готов к новым планам.]'];

export function pickLine(companion: Companion, situation: Situation, previous?: string, variables: Variables = {}) {
  const options = companion.lines[situation].filter(line => line.trim()).map(line =>
    line.replace(/\{(task|xp|coins|level)\}/g, (token, key: keyof Variables) => String(variables[key] ?? token)),
  );
  const different = options.filter(line => line !== previous);
  const pool = different.length ? different : fallbackLines.filter(line => line !== previous);
  return pool[Math.floor(Math.random() * pool.length)];
}
