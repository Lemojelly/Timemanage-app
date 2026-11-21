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
export type FocusMinutes = typeof focusMinutes[number];
export type Focus = { id: string; endsAt: number; minutes: FocusMinutes };

export function focusReward(minutes: FocusMinutes): Reward {
  return { xp: minutes * 2, coins: minutes };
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
