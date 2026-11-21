import storage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { createContext, type ReactNode, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { companions, type Emotion, pickLine, type Situation } from '../../data/companions';
import { dateKey, difficulties, type Game, initialGame, levelFor, type Plan, type Reward, type Ritual, ritualReward } from './model';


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
  const [today, setToday] = useState(dateKey);
  const companion = companions.find(item => item.id === game?.active) ?? companions[0];

  function persist(next: Game) {
    writes.current = writes.current.then(async () => {
      try {
        await storage.setItem(key, JSON.stringify(next));
        setStorageError(undefined);
      } catch {
        setStorageError('write');
      }
    });
  }

  useEffect(() => {
    let cancelled = false;
    void storage.getItem(key).then(raw => {
      if (cancelled) return;
      const next: Game = raw ? JSON.parse(raw) : initialGame(companions[0].id);
      if (!next || !Array.isArray(next.plans) || !Array.isArray(next.rituals) || !Array.isArray(next.unlocked)
        || !Number.isFinite(next.xp) || !Number.isFinite(next.coins) || typeof next.active !== 'string') {
        throw new Error('Invalid save');
      }
      current.current = next;
      setGame(next);
      setStorageError(undefined);
      if (!raw) persist(next);
    }).catch(() => {
      if (!cancelled) setStorageError('read');
    });
    return () => { cancelled = true; };
  }, [loadAttempt]);

  useEffect(() => {
    const update = () => setToday(dateKey());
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

  function commit(next: Game) {
    current.current = next;
    setGame(next);
    persist(next);
  }

  const speak = useCallback((situation: Situation, emotion: Emotion = 'normal', variables?: Parameters<typeof pickLine>[3],
    active = companion) => {
    const line = pickLine(active, situation, previousLine.current, variables);
    previousLine.current = line;
    setSpeech({ line, emotion });
  }, [companion]);

  function reward(next: Game, amount: Reward, undo: boolean, title: string, situation: 'task' | 'ritual') {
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
  }

  return {
    game, companion, today, speech, speak, feedback, storageError,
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
      setToday(date);
      const undo = ritual.dates.includes(date);
      const dates = undo ? ritual.dates.filter(item => item !== date) : [...ritual.dates, date];
      const rituals = state.rituals.map(item => item.id === id ? { ...item, dates } : item);
      reward({ ...state, rituals }, ritualReward, undo, ritual.title, 'ritual');
    },
    selectCompanion(id: string) {
      const state = current.current;
      const item = companions.find(candidate => candidate.id === id);
      if (!state || !item) return;
      const unlocked = state.unlocked.includes(id);
      if (!unlocked && state.coins < item.price) return;
      commit({
        ...state, active: id,
        coins: state.coins - (unlocked ? 0 : item.price),
        unlocked: unlocked ? state.unlocked : [...state.unlocked, id],
      });
      speak('greeting', 'normal', undefined, item);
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
