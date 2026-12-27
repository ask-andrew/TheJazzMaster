import { Transposition } from '../types';

export type { Transposition };

export type SkillTier = 1 | 2 | 3 | 4;

export type FeedbackRating = 'too_advanced' | 'achievable' | 'too_easy';

export type ShedMotion =
  | 'static_key'
  | 'circle_of_fourths'
  | 'circle_of_fifths'
  | 'chromatic'
  | 'minor_thirds'
  | 'ii_v_i_chain';

export type ClickPattern = 'all-4' | '2-and-4' | 'off';

export interface LineSegment {
  /** Concert-pitch note name, e.g. "Bb3", "F#4". */
  note: string;
  /** Duration in beats (1 = quarter, 0.5 = eighth, 1.5 = dotted quarter). */
  beats: number;
  /** Optional chord symbol active during this segment. */
  chord?: string;
}

export interface BebopLineExercise {
  id: string;
  tier: SkillTier;
  title: string;
  /** Podcast-style framing of the musical idea. */
  idea: string;
  /** Concrete harmonic/rhythmic/voice-leading target. */
  goal: string;
  /** Concert key the line is anchored in. */
  startingKeyConcert: string;
  /** Concert-pitch chord progression for the full line. */
  chordsConcert: string[];
  /** Full line as concert-pitch segments (for mental work / audio). */
  lineConcert: LineSegment[];
  /** Number of bars the line spans. */
  bars: number;
  bpm: number;
  motion: ShedMotion;
  /** Keys the mental shed should cycle through, in order. */
  mentalKeys: string[];
  /** Bars to engrave as anchor notation (1–2). */
  anchorBarsToRender: number;
  /** Which bar indices (0-based) to render as anchors. */
  anchorBarIndices: number[];
  /** Free-form mental shed instructions. */
  mentalInstructions: string[];
  source: 'gemini' | 'fallback' | 'custom';
  createdAt: number;
}

export interface MentalShedPlan {
  exerciseId: string;
  motion: ShedMotion;
  keys: string[];
  /** Bar index at which each key step begins. */
  keyStepBars: number[];
  silentBarCheck: boolean;
}

export interface TransposedAnchorScore {
  /** Written-pitch segments for the anchor bars only. */
  segments: LineSegment[];
  /** Written-pitch chord symbols aligned to anchor bars. */
  chords: string[];
  transposition: Transposition;
  /** Written key signature root, e.g. "Bb" or "F#". */
  keySignature?: string;
}

export interface ShedAttemptRecord {
  id: string;
  exerciseId: string;
  exerciseTitle: string;
  tier: SkillTier;
  rating: FeedbackRating;
  bpm: number;
  transposition: Transposition;
  tags: string[];
  notes?: string;
  timestamp: number;
}

export interface RoadmapMilestone {
  id: string;
  tier: SkillTier;
  label: string;
  description: string;
  completed: boolean;
  completedAt?: number;
}

export interface SkillRoadmapState {
  currentTier: SkillTier;
  /** Highest tier the user has demonstrated readiness for. */
  unlockedTier: SkillTier;
  milestones: RoadmapMilestone[];
  /** Consecutive too_advanced count at current tier. */
  consecutiveTooAdvanced: number;
  /** Consecutive too_easy count at current tier. */
  consecutiveTooEasy: number;
  lastExerciseId?: string;
  updatedAt: number;
}

export interface AdaptationDirective {
  tier: SkillTier;
  bars: number;
  motion: ShedMotion;
  bpmDeltaPercent: number;
  anchorBarsToRender: number;
  rotateKey: boolean;
  reason: string;
}

export interface ShedAudioConfig {
  bpm: number;
  clickPattern: ClickPattern;
  /** 'concert' root of the active mental key, e.g. "Bb". */
  droneRootConcert: string;
  droneEnabled: boolean;
  droneVolume: number; // 0..1
  /** Mute click on every Nth bar (0 = off). */
  silentEveryBars: number;
  /** Auto-advance drone/key every N bars (0 = off). */
  advanceKeyEveryBars: number;
}

export const FEEDBACK_TAGS = [
  'time_feel',
  'enclosures',
  'reading_crutch',
  'key_jumps',
] as const;

export type FeedbackTag = (typeof FEEDBACK_TAGS)[number];
