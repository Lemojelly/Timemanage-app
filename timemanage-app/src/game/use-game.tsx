import storage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { createContext, type ReactNode, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { companions, type Emotion, type Interaction, pickLine, type Situation } from '../../data/companions';
import { activateCompanion, applyInteraction, dateKey, difficulties, type Game, initialGame, levelFor, newId, type Plan, restoreCompanions, type Reward, type Ritual, ritualReward } from './model';
import { focusDuration, focusReward, type FocusSettings, type Project, projectProgress, toggleStage, validFocus } from './operations';
import { useReminders } from './reminders';


const key = 'boss-lair:game-v1';
type Speech = { line: string; emotion: Emotion };
type Feedback = Reward & { rank?: number };

function useGameController() {
  const [game, setGame] = useState<Game | null>(null);
  const current = useRef<Game | null>(null);
  const writes = useRef(Promise.resolve());
  const previousLine = useRef<string>(undefined);
  const [speech, setSpeech] = useState<Speech>();
  const [feedback, setFeedback] = useState<Feedback>();
  const [storageError, setStorageError] = useState<'read' | 'write'>();
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [now, setNow] = useState(Date.now);
  const today = dateKey(new Date(now));
  const companion = companions.find(item => item.id === game?.active) ?? companions[0];
  const reminderStatus = useReminders(game?.reminders, game?.plans, companion);

  const speak = useCallback((situation: Situation, emotion: Emotion = 'normal', variables?: Parameters<typeof pickLine>[3]) => {
    const state = current.current;
    const active = companions.find(item => item.id === state?.active) ?? companions[0];
    const line = pickLine(active, situation, previousLine.current, { level: levelFor(state?.xp ?? 0), ...variables });
    previousLine.current = line;
    setSpeech({ line, emotion });
  }, []);

  const persist = useCallback((next: Game) => {
    writes.current = writes.current.then(async () => {
      try {
        await storage.setItem(key, JSON.stringify(next));
        setStorageError(undefined);
      } catch {
        setStorageError('write');
      }
    });
  }, []);

  useEffect(() => {
    let cancelled = false;
    void storage.getItem(key).then(raw => {
      if (cancelled) return;
      const saved: Parameters<typeof restoreCompanions>[0] = raw ? JSON.parse(raw) : initialGame(companions[0].id);
      if (!saved || !Array.isArray(saved.plans) || !Array.isArray(saved.rituals) || !Array.isArray(saved.unlocked)
        || !saved.unlocked.every(id => typeof id === 'string')
        || !Number.isFinite(saved.xp) || !Number.isFinite(saved.coins) || typeof saved.active !== 'string') {
        throw new Error('Invalid save');
      }
      const next = restoreCompanions(saved, companions);
      current.current = next;
      setGame(next);
      setStorageError(undefined);
      speak('greeting');
      if (raw !== JSON.stringify(next)) persist(next);
    }).catch(() => {
      if (!cancelled) setStorageError('read');
    });
    return () => { cancelled = true; };
  }, [loadAttempt, persist, speak]);

  useEffect(() => {
    const update = () => setNow(Date.now());
    const interval = setInterval(update, 15000);
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') update();
    });
    return () => { clearInterval(interval); subscription.remove(); };
  }, []);

  useEffect(() => {
    if (!feedback || feedback.rank) return;
    const timeout = setTimeout(() => setFeedback(undefined), 2600);
    return () => clearTimeout(timeout);
  }, [feedback]);

  const commit = useCallback((next: Game) => {
    current.current = next;
    setGame(next);
    persist(next);
  }, [persist]);

  const reward = useCallback((next: Game, amount: Reward, undo: boolean, title: string, situation: Situation) => {
    const multiplier = undo ? -1 : 1;
    const xp = next.xp + multiplier * amount.xp;
    const coins = next.coins + multiplier * amount.coins;
    commit({ ...next, xp, coins });
    if (undo) {
      setFeedback(undefined);
      speak('greeting');
      return;
    }
    const level = levelFor(xp);
    const promoted = level > levelFor(next.xp);
    setFeedback({ ...amount, rank: promoted ? level : undefined });
    speak(promoted ? 'rank' : situation, promoted ? 'surprised' : 'happy', { ...amount, level, task: title });
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  }, [commit, speak]);

  const finishFocus = useCallback(() => {
    const state = current.current;
    if (!state?.focus || state.focus.endsAt > Date.now()) return;
    reward({ ...state, focus: undefined }, focusReward(state.focus), false, 'Спринт концентрации', 'focusDone');
  }, [reward]);

  const focusEnd = game?.focus?.endsAt;
  useEffect(() => {
    if (focusEnd === undefined) return;
    const timeout = setTimeout(finishFocus, Math.max(0, focusEnd - Date.now()));
    const subscription = AppState.addEventListener('change', state => { if (state === 'active') finishFocus(); });
    return () => { clearTimeout(timeout); subscription.remove(); };
  }, [finishFocus, focusEnd]);

  return {
    game, companion, today, now, speech, speak, feedback, storageError, reminderStatus,
    checkIn() {
      const state = current.current;
      const now = Date.now();
      const date = dateKey(new Date(now));
      setNow(now);
      if (!state || state.checkIns.includes(date)) return;
      commit({ ...state, checkIns: [...state.checkIns, date] });
    },
    setReminders(enabled: boolean) {
      const state = current.current;
      if (state) commit({ ...state, reminders: enabled });
    },
    startFocus(settings: FocusSettings) {
      const state = current.current;
      if (!state || state.focus || !validFocus(settings)) return;
      commit({ ...state, focus: { ...settings, id: newId(), endsAt: Date.now() + focusDuration(settings) } });
    },
    cancelFocus() {
      const state = current.current;
      if (!state?.focus) return;
      if (state.focus.endsAt <= Date.now()) finishFocus();
      else commit({ ...state, focus: undefined });
    },
    addProject(project: Project) {
      const state = current.current;
      if (state) commit({ ...state, projects: [...state.projects, project] });
    },
    addStage(id: string, title: string) {
      const state = current.current;
      const project = state?.projects.find(item => item.id === id);
      if (!state || !project || projectProgress(project).complete) return;
      const updated = { ...project, stages: [...project.stages, { id: newId(), title, done: false }] };
      commit({ ...state, projects: state.projects.map(item => item.id === id ? updated : item) });
    },
    markStage(projectId: string, stageId: string) {
      const state = current.current;
      const project = state?.projects.find(item => item.id === projectId);
      if (!state || !project) return;
      const result = toggleStage(project, stageId);
      if (!result) return;
      const projects = state.projects.map(item => item.id === projectId ? result.project : item);
      reward({ ...state, projects }, result.amount, result.undo, result.title, result.bonus ? 'jackpot' : 'stage');
    },
    retryStorage() {
      if (current.current) persist(current.current);
      else setLoadAttempt(attempt => attempt + 1);
    },
    dismissFeedback: () => setFeedback(undefined),
    savePlan(plan: Plan) {
      const state = current.current;
      if (!state) return;
      const existing = state.plans.find(item => item.id === plan.id);
      const plans = existing
        ? state.plans.map(item => item.id === plan.id ? { ...plan, completed: item.completed } : item)
        : [...state.plans, plan];
      commit({ ...state, plans });
    },
    removePlan(id: string) {
      const state = current.current;
      if (state) commit({ ...state, plans: state.plans.filter(item => item.id !== id) });
    },
    togglePlan(id: string) {
      const state = current.current;
      const plan = state?.plans.find(item => item.id === id);
      if (!state || !plan) return;
      const amount = plan.completed ?? difficulties[plan.difficulty];
      const plans = state.plans.map(item => item.id === id
        ? { ...item, completed: plan.completed ? undefined : { xp: amount.xp, coins: amount.coins } }
        : item);
      reward({ ...state, plans }, amount, Boolean(plan.completed), plan.title, 'task');
    },
    addRitual(ritual: Ritual) {
      const state = current.current;
      if (state) commit({ ...state, rituals: [...state.rituals, ritual] });
    },
    toggleRitual(id: string) {
      const state = current.current;
      const ritual = state?.rituals.find(item => item.id === id);
      if (!state || !ritual) return;
      const date = dateKey();
      setNow(Date.now());
      const undo = ritual.dates.includes(date);
      const dates = undo ? ritual.dates.filter(item => item !== date) : [...ritual.dates, date];
      const rituals = state.rituals.map(item => item.id === id ? { ...item, dates } : item);
      reward({ ...state, rituals }, ritualReward, undo, ritual.title, 'ritual');
    },
    selectCompanion(id: string) {
      const state = current.current;
      const item = companions.find(candidate => candidate.id === id);
      if (!state || !item) return false;
      const next = activateCompanion(state, item);
      if (!next) return false;
      const recruited = !state.unlocked.includes(id);
      commit(next);
      speak(recruited ? 'recruit' : 'greeting', recruited ? 'surprised' : 'normal');
      return true;
    },
    interact(id: string, action: Interaction) {
      const state = current.current;
      if (!state) return;
      const next = applyInteraction(state, id, action);
      if (!next) return;
      commit(next);
      speak(action, action === 'artifact' ? 'surprised' : 'happy');
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    },
  };
}

const GameContext = createContext<ReturnType<typeof useGameController> | null>(null);

export function GameProvider({ children }: { children: ReactNode }) {
  const value = useGameController();
  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export function useGame() {
  const value = useContext(GameContext);
  if (!value) throw new Error('GameProvider is missing');
  return value;
}
