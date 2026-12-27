import {
  AdaptationDirective,
  BebopLineExercise,
  ShedAttemptRecord,
  ShedMotion,
  SkillRoadmapState,
  SkillTier,
} from './exerciseTypes';
import { DEFAULT_MILESTONES, loadShedStorage, saveRoadmap } from './shedStorage';

const TIER_MOTIONS: Record<SkillTier, ShedMotion[]> = {
  1: ['static_key'],
  2: ['static_key', 'circle_of_fourths', 'chromatic', 'ii_v_i_chain'],
  3: ['circle_of_fourths', 'circle_of_fifths', 'chromatic', 'minor_thirds', 'ii_v_i_chain'],
  4: ['circle_of_fourths', 'circle_of_fifths', 'chromatic', 'minor_thirds', 'ii_v_i_chain'],
};

const TIER_BARS: Record<SkillTier, number> = { 1: 1, 2: 2, 3: 3, 4: 4 };
const TIER_BASE_BPM: Record<SkillTier, number> = { 1: 80, 2: 100, 3: 120, 4: 140 };

const MOTION_SIMPLIFICATION: Record<ShedMotion, ShedMotion> = {
  chromatic: 'circle_of_fourths',
  minor_thirds: 'circle_of_fourths',
  circle_of_fifths: 'circle_of_fourths',
  ii_v_i_chain: 'circle_of_fourths',
  circle_of_fourths: 'static_key',
  static_key: 'static_key',
};

const ALL_KEYS = ['C', 'Bb', 'Eb', 'F', 'G', 'D', 'A'];

export function buildRoadmap(): SkillRoadmapState {
  return loadShedStorage().roadmap;
}

/** Count consecutive same-rating attempts at the tail of history. */
function consecutiveRating(attempts: ShedAttemptRecord[], rating: ShedAttemptRecord['rating']): number {
  let count = 0;
  for (let i = attempts.length - 1; i >= 0; i--) {
    if (attempts[i].rating === rating) count++;
    else break;
  }
  return count;
}

/**
 * Compute readiness (0–100) for advancing from `tier` based on local history:
 * achievable ratings push up, too_advanced pull down, too_easy push up faster.
 */
export function computeTierReadiness(tier: SkillTier): number {
  const attempts = loadShedStorage().attempts.filter(a => a.tier === tier);
  if (attempts.length === 0) return tier === 1 ? 40 : 20;
  let score = 50;
  for (const a of attempts.slice(-10)) {
    if (a.rating === 'achievable') score += 8;
    else if (a.rating === 'too_easy') score += 15;
    else score -= 15;
  }
  return Math.max(0, Math.min(100, score));
}

/** Mark the next incomplete milestone(s) for a tier as completed. */
export function completeMilestoneForTier(tier: SkillTier): SkillRoadmapState {
  const state = loadShedStorage();
  const roadmap = { ...state.roadmap, milestones: state.roadmap.milestones.map(m => ({ ...m })) };
  const next = roadmap.milestones.find(m => m.tier === tier && !m.completed);
  if (next) {
    next.completed = true;
    next.completedAt = Date.now();
  }
  saveRoadmap(roadmap);
  return roadmap;
}

/**
 * Derive the next AdaptationDirective from the roadmap state and the
 * exercise that was just rated. Deterministic — no randomness.
 */
export function deriveAdaptationDirective(
  exercise: BebopLineExercise,
  rating: ShedAttemptRecord['rating'],
): AdaptationDirective {
  const state = loadShedStorage().roadmap;
  const tier = state.currentTier;

  let bars = exercise.bars;
  let motion = exercise.motion;
  let bpmDeltaPercent = 0;
  let anchorBarsToRender = exercise.anchorBarsToRender;
  let rotateKey = false;
  let reason = '';

  const tooAdvancedStreak = rating === 'too_advanced'
    ? state.consecutiveTooAdvanced + 1
    : 0;
  const tooEasyStreak = rating === 'too_easy'
    ? state.consecutiveTooEasy + 1
    : 0;

  if (rating === 'too_advanced' || tooAdvancedStreak >= 2) {
    bars = Math.max(1, bars - 1);
    motion = MOTION_SIMPLIFICATION[motion];
    bpmDeltaPercent = -10;
    anchorBarsToRender = Math.max(1, anchorBarsToRender - (bars <= 1 ? 0 : 1));
    reason = 'Reduced phrase length, simplified motion, and lowered BPM after repeated "too advanced" ratings.';
  } else if (rating === 'too_easy' || tooEasyStreak >= 2 || computeTierReadiness(tier) >= 80) {
    const canAdvance = tier < 4 && (tooEasyStreak >= 2 || computeTierReadiness(tier) >= 85);
    if (canAdvance) {
      reason = `Readiness high at Tier ${tier} — advancing to Tier ${tier + 1}.`;
      // Directive targets next tier defaults; generator will build accordingly.
      return {
        tier: (tier + 1) as SkillTier,
        bars: TIER_BARS[(tier + 1) as SkillTier],
        motion: TIER_MOTIONS[(tier + 1) as SkillTier][0],
        bpmDeltaPercent: 6,
        anchorBarsToRender: 2,
        rotateKey: true,
        reason,
      };
    }
    bars = Math.min(TIER_BARS[4], bars + 1);
    bpmDeltaPercent = 6;
    rotateKey = true;
    reason = 'Lengthened phrase, raised BPM, and rotated key after "too easy" rating.';
  } else {
    // achievable: keep tier, rotate key/motion for variety.
    rotateKey = true;
    const options = TIER_MOTIONS[tier].filter(m => m !== exercise.motion);
    if (options.length > 0) {
      motion = options[exercise.id.length % options.length];
    }
    reason = 'Solid — rotating starting key and motion variant for the next rep.';
  }

  return {
    tier,
    bars,
    motion,
    bpmDeltaPercent,
    anchorBarsToRender,
    rotateKey,
    reason,
  };
}

/** Update roadmap counters after a rating is recorded. */
export function applyRatingToRoadmap(
  rating: ShedAttemptRecord['rating'],
  tier: SkillTier,
): SkillRoadmapState {
  const state = loadShedStorage();
  const roadmap: SkillRoadmapState = {
    ...state.roadmap,
    milestones: state.roadmap.milestones.map(m => ({ ...m })),
    updatedAt: Date.now(),
  };

  if (rating === 'too_advanced') {
    roadmap.consecutiveTooAdvanced += 1;
    roadmap.consecutiveTooEasy = 0;
    if (roadmap.consecutiveTooAdvanced >= 2 && roadmap.currentTier > 1) {
      roadmap.currentTier = (roadmap.currentTier - 1) as SkillTier;
      roadmap.consecutiveTooAdvanced = 0;
    }
  } else if (rating === 'too_easy') {
    roadmap.consecutiveTooEasy += 1;
    roadmap.consecutiveTooAdvanced = 0;
    const readiness = computeTierReadiness(tier);
    if ((roadmap.consecutiveTooEasy >= 2 || readiness >= 85) && roadmap.currentTier < 4) {
      roadmap.currentTier = (roadmap.currentTier + 1) as SkillTier;
      roadmap.unlockedTier = Math.max(roadmap.unlockedTier, roadmap.currentTier) as SkillTier;
      roadmap.consecutiveTooEasy = 0;
      completeMilestoneForTier(tier);
    }
  } else {
    roadmap.consecutiveTooAdvanced = 0;
    roadmap.consecutiveTooEasy = 0;
    completeMilestoneForTier(tier);
    if (computeTierReadiness(tier) >= 85 && roadmap.currentTier < roadmap.unlockedTier) {
      roadmap.currentTier = roadmap.unlockedTier;
    }
  }

  saveRoadmap(roadmap);
  return roadmap;
}

/** Personalized roadmap summary for the UI. */
export function roadmapSummary(): {
  currentTier: SkillTier;
  unlockedTier: SkillTier;
  completedCount: number;
  totalCount: number;
  nextMilestone?: string;
  readiness: number;
} {
  const roadmap = buildRoadmap();
  const completed = roadmap.milestones.filter(m => m.completed).length;
  const next = roadmap.milestones.find(m => !m.completed);
  return {
    currentTier: roadmap.currentTier,
    unlockedTier: roadmap.unlockedTier,
    completedCount: completed,
    totalCount: roadmap.milestones.length,
    nextMilestone: next ? `${next.label} (Tier ${next.tier})` : undefined,
    readiness: computeTierReadiness(roadmap.currentTier),
  };
}

export { ALL_KEYS, TIER_MOTIONS, TIER_BARS, TIER_BASE_BPM, MOTION_SIMPLIFICATION };
