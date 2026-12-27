import {
  BebopLineExercise,
  FeedbackRating,
  RoadmapMilestone,
  ShedAttemptRecord,
  SkillRoadmapState,
  SkillTier,
} from './exerciseTypes';

const STORAGE_KEY = 'jazzmaster.shed.v1';
const SCHEMA_VERSION = 1;

export interface ShedStoragePayload {
  version: number;
  attempts: ShedAttemptRecord[];
  exercises: BebopLineExercise[];
  roadmap: SkillRoadmapState;
}

export const DEFAULT_MILESTONES: RoadmapMilestone[] = [
  { id: 't1-foundations', tier: 1, label: 'Chord-tone targets', description: 'Arpeggios and guide tones in one bar.', completed: false },
  { id: 't1-voice-leading', tier: 1, label: '3rds & 7ths voice leading', description: 'Resolve guide tones across a ii-V-I.', completed: false },
  { id: 't2-enclosures', tier: 2, label: 'Chromatic enclosures', description: 'Enclose chord tones on approach notes.', completed: false },
  { id: 't2-ii-v-i', tier: 2, label: '2-bar ii-V-I resolutions', description: 'Target the I chord across two bars.', completed: false },
  { id: 't2-circle4', tier: 2, label: 'Circle of fourths keys', description: 'Carry a cell through 2–3 familiar keys.', completed: false },
  { id: 't3-connecting', tier: 3, label: '2–3 bar connecting phrases', description: 'Pickups, displacement, secondary dominants.', completed: false },
  { id: 't3-minor-thirds', tier: 3, label: 'Minor-thirds diagonal shift', description: 'Move cells by minor thirds across the form.', completed: false },
  { id: 't4-long-lines', tier: 4, label: '4+ bar bebop lines', description: 'Uninterrupted phrasing with nested enclosures.', completed: false },
  { id: 't4-multi-key', tier: 4, label: 'Multi-key mental chains', description: 'Silent-bar time checks across key changes.', completed: false },
];

export function defaultRoadmap(): SkillRoadmapState {
  return {
    currentTier: 1,
    unlockedTier: 1,
    milestones: DEFAULT_MILESTONES.map(m => ({ ...m })),
    consecutiveTooAdvanced: 0,
    consecutiveTooEasy: 0,
    updatedAt: Date.now(),
  };
}

function isValidAttempt(a: unknown): a is ShedAttemptRecord {
  if (!a || typeof a !== 'object') return false;
  const r = a as ShedAttemptRecord;
  return (
    typeof r.id === 'string' &&
    typeof r.exerciseId === 'string' &&
    typeof r.rating === 'string' &&
    ['too_advanced', 'achievable', 'too_easy'].includes(r.rating) &&
    typeof r.bpm === 'number' &&
    typeof r.timestamp === 'number'
  );
}

function isValidExercise(e: unknown): e is BebopLineExercise {
  if (!e || typeof e !== 'object') return false;
  const x = e as BebopLineExercise;
  return (
    typeof x.id === 'string' &&
    typeof x.idea === 'string' &&
    typeof x.goal === 'string' &&
    typeof x.startingKeyConcert === 'string' &&
    Array.isArray(x.lineConcert) &&
    Array.isArray(x.mentalKeys) &&
    [1, 2, 3, 4].includes(x.tier)
  );
}

function sanitizeRoadmap(raw: unknown): SkillRoadmapState {
  const base = defaultRoadmap();
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Partial<SkillRoadmapState>;
  const tier = (t: unknown): SkillTier =>
    t === 2 || t === 3 || t === 4 ? (t as SkillTier) : 1;
  return {
    currentTier: tier(r.currentTier),
    unlockedTier: Math.min(4, Math.max(tier(r.unlockedTier), tier(r.currentTier))) as SkillTier,
    milestones: Array.isArray(r.milestones) && r.milestones.length > 0
      ? r.milestones
          .filter(m => m && typeof m.id === 'string')
          .map(m => ({ ...m, completed: !!m.completed }))
      : base.milestones,
    consecutiveTooAdvanced: typeof r.consecutiveTooAdvanced === 'number' ? r.consecutiveTooAdvanced : 0,
    consecutiveTooEasy: typeof r.consecutiveTooEasy === 'number' ? r.consecutiveTooEasy : 0,
    lastExerciseId: typeof r.lastExerciseId === 'string' ? r.lastExerciseId : undefined,
    updatedAt: typeof r.updatedAt === 'number' ? r.updatedAt : Date.now(),
  };
}

export function loadShedStorage(): ShedStoragePayload {
  const fallback: ShedStoragePayload = {
    version: SCHEMA_VERSION,
    attempts: [],
    exercises: [],
    roadmap: defaultRoadmap(),
  };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<ShedStoragePayload>;
    if (parsed.version !== SCHEMA_VERSION) return fallback;
    return {
      version: SCHEMA_VERSION,
      attempts: Array.isArray(parsed.attempts) ? parsed.attempts.filter(isValidAttempt) : [],
      exercises: Array.isArray(parsed.exercises) ? parsed.exercises.filter(isValidExercise) : [],
      roadmap: sanitizeRoadmap(parsed.roadmap),
    };
  } catch (e) {
    console.error('Failed to load shed storage', e);
    return fallback;
  }
}

export function saveShedStorage(payload: ShedStoragePayload): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...payload, version: SCHEMA_VERSION }));
  } catch (e) {
    console.error('Failed to save shed storage', e);
  }
}

export function recordAttempt(attempt: ShedAttemptRecord): ShedStoragePayload {
  const state = loadShedStorage();
  state.attempts = [...state.attempts, attempt].slice(-500);
  saveShedStorage(state);
  return state;
}

export function saveExercise(exercise: BebopLineExercise): ShedStoragePayload {
  const state = loadShedStorage();
  const idx = state.exercises.findIndex(e => e.id === exercise.id);
  if (idx >= 0) state.exercises[idx] = exercise;
  else state.exercises = [...state.exercises, exercise].slice(-200);
  saveShedStorage(state);
  return state;
}

export function saveRoadmap(roadmap: SkillRoadmapState): ShedStoragePayload {
  const state = loadShedStorage();
  state.roadmap = { ...roadmap, updatedAt: Date.now() };
  saveShedStorage(state);
  return state;
}

export function exportShedStorageJson(): string {
  return JSON.stringify(loadShedStorage(), null, 2);
}

export function clearShedStorage(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (e) {
    console.error('Failed to clear shed storage', e);
  }
}

export function recentAttempts(limit = 20): ShedAttemptRecord[] {
  return loadShedStorage().attempts.slice(-limit).reverse();
}

export function attemptsByRating(rating: FeedbackRating): ShedAttemptRecord[] {
  return loadShedStorage().attempts.filter(a => a.rating === rating);
}
