import type { Reward } from './model';

export type Project = {
  id: string;
  title: string;
  deadline: string;
  stages: { id: string; title: string; done: boolean; earned?: Reward }[];
  jackpotEarned?: Reward;
};

export const stageReward = { xp: 9, coins: 4 };
export const jackpot = { xp: 40, coins: 20 };
const legacyStageReward = { xp: 35, coins: 15 };
const legacyJackpot = { xp: 150, coins: 75 };
export const focusMinutes = [15, 25, 45] as const;
export const focusLimits = { work: 180, rest: 60, rounds: 12 };
export type FocusSettings = { minutes: number; interval?: { restMinutes: number; rounds: number } };
export type Focus = FocusSettings & { id: string; endsAt: number; promisedReward?: Reward };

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
  return { xp: Math.max(1, Math.floor(work / 2)), coins: Math.max(1, Math.floor(work / 5)) };
}

export function activeFocusReward(focus: Focus): Reward {
  if (focus.promisedReward) return focus.promisedReward;
  // An in-progress session from an older save keeps the payout it displayed at launch.
  const work = focus.minutes * (focus.interval?.rounds ?? 1);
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
  const undo = stage.done;
  const step = undo ? stage.earned ?? legacyStageReward : stageReward;
  const updated = { ...project, stages: project.stages.map(item => item.id === id
    ? { ...item, done: !undo, earned: undo ? undefined : step }
    : item) };
  const bonus = projectProgress(undo ? project : updated).complete;
  const bonusAmount = bonus ? (undo ? project.jackpotEarned ?? legacyJackpot : jackpot) : undefined;
  updated.jackpotEarned = undo ? undefined : bonusAmount;
  return {
    project: updated, undo, bonus, title: bonus ? project.title : stage.title,
    amount: { xp: step.xp + (bonusAmount?.xp ?? 0), coins: step.coins + (bonusAmount?.coins ?? 0) },
  };
}
