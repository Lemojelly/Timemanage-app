import type { Reward } from './model';

export type Project = {
  id: string;
  title: string;
  deadline: string;
  stages: { id: string; title: string; done: boolean }[];
};

export const stageReward = { xp: 35, coins: 15 };
export const jackpot = { xp: 150, coins: 75 };
export const focusMinutes = [15, 25, 45] as const;
export const focusLimits = { work: 180, rest: 60, rounds: 12 };
export type FocusSettings = { minutes: number; interval?: { restMinutes: number; rounds: number } };
export type Focus = FocusSettings & { id: string; endsAt: number };

export function validFocus({ minutes, interval }: FocusSettings) {
  const inRange = (value: number, min: number, max: number) => Number.isInteger(value) && value >= min && value <= max;
  return inRange(minutes, 1, focusLimits.work) && (!interval ||
    (inRange(interval.restMinutes, 1, focusLimits.rest) && inRange(interval.rounds, 2, focusLimits.rounds)));
}

export function focusDuration({ minutes, interval }: FocusSettings) {
  return (minutes * (interval?.rounds ?? 1) + (interval ? interval.restMinutes * (interval.rounds - 1) : 0)) * 60000;
}

export function focusPhase(focus: Focus, now: number) {
  const work = focus.minutes * 60000;
  const rest = (focus.interval?.restMinutes ?? 0) * 60000;
  const rounds = focus.interval?.rounds ?? 1;
  const elapsed = Math.min(focusDuration(focus), Math.max(0, now - focus.endsAt + focusDuration(focus)));
  const round = Math.min(rounds - 1, Math.floor(elapsed / (work + rest)));
  const within = elapsed - round * (work + rest);
  const resting = round < rounds - 1 && within >= work;
  const remaining = Math.max(0, (resting ? work + rest : work) - within);
  return { resting, round: round + 1, rounds, seconds: Math.ceil(remaining / 1000) };
}

export function focusReward({ minutes, interval }: FocusSettings): Reward {
  const work = minutes * (interval?.rounds ?? 1);
  return { xp: work * 2, coins: work };
}

export function validDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + 'T12:00:00');
  return date.getFullYear() === Number(value.slice(0, 4))
    && date.getMonth() + 1 === Number(value.slice(5, 7)) && date.getDate() === Number(value.slice(8));
}

export function deadlineAt(project: Project) {
  const date = new Date(project.deadline + 'T00:00:00');
  date.setDate(date.getDate() + 1);
  return date.getTime();
}

export function projectProgress(project: Project) {
  const done = project.stages.filter(stage => stage.done).length;
  const total = project.stages.length;
  return { done, total, complete: total > 0 && done === total, percent: total ? Math.floor(done * 100 / total) : 0 };
}

export function criticalProject(project: Project, now: number) {
  return !projectProgress(project).complete && deadlineAt(project) - now < 86400000;
}

export function toggleStage(project: Project, id: string) {
  const stage = project.stages.find(item => item.id === id);
  if (!stage) return;
  const updated = { ...project, stages: project.stages.map(item => item.id === id ? { ...item, done: !item.done } : item) };
  const bonus = stage.done ? projectProgress(project).complete : projectProgress(updated).complete;
  return {
    project: updated, undo: stage.done, bonus, title: bonus ? project.title : stage.title,
    amount: { xp: stageReward.xp + (bonus ? jackpot.xp : 0), coins: stageReward.coins + (bonus ? jackpot.coins : 0) },
  };
}
