import { GoogleGenAI } from '@google/genai';
import { Transposition } from './types';
import {
  AdaptationDirective,
  BebopLineExercise,
  LineSegment,
  ShedMotion,
  SkillTier,
} from './music/exerciseTypes';
import { ALL_KEYS, TIER_BASE_BPM, TIER_BARS } from './music/progressionEngine';

export interface GenerateExerciseInput {
  prompt?: string;
  roadmapState: { currentTier: SkillTier };
  directive: AdaptationDirective;
  transposition: Transposition;
  /** User-picked concert key override (e.g. "Bb"). */
  keyOverride?: string;
}

function envVar(name: string): string | undefined {
  try {
    const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
    return env?.[name];
  } catch {
    return undefined;
  }
}

function envApiKey(): string | undefined {
  const viteKey = envVar('VITE_GEMINI_API_KEY') || envVar('GEMINI_API_KEY');
  if (viteKey) return viteKey;
  // AI Studio / legacy builds may inject process.env.API_KEY.
  try {
    const procEnv = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env;
    return procEnv?.API_KEY || procEnv?.GEMINI_API_KEY;
  } catch {
    return undefined;
  }
}

function envModel(): string {
  return envVar('VITE_GEMINI_MODEL') || 'gemini-4-hydrogen';
}

const RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    title: { type: 'string' },
    idea: { type: 'string' },
    goal: { type: 'string' },
    startingKeyConcert: { type: 'string' },
    chordsConcert: { type: 'array', items: { type: 'string' } },
    lineConcert: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          note: { type: 'string' },
          beats: { type: 'number' },
          chord: { type: 'string' },
        },
        required: ['note', 'beats'],
      },
    },
    bars: { type: 'number' },
    bpm: { type: 'number' },
    motion: { type: 'string' },
    mentalKeys: { type: 'array', items: { type: 'string' } },
    mentalInstructions: { type: 'array', items: { type: 'string' } },
  },
  required: ['title', 'idea', 'goal', 'startingKeyConcert', 'chordsConcert', 'lineConcert', 'bars', 'bpm', 'motion', 'mentalKeys', 'mentalInstructions'],
} as const;

const VALID_MOTIONS: ShedMotion[] = [
  'static_key', 'circle_of_fourths', 'circle_of_fifths', 'chromatic', 'minor_thirds', 'ii_v_i_chain',
];

const NOTE_RE = /^[A-Ga-g][#b]?\d$/;

function isValidSegment(s: unknown): s is LineSegment {
  if (!s || typeof s !== 'object') return false;
  const seg = s as LineSegment;
  return typeof seg.note === 'string' && NOTE_RE.test(seg.note) && typeof seg.beats === 'number' && seg.beats > 0 && seg.beats <= 4;
}

function sanitizeGeminiExercise(raw: unknown, directive: AdaptationDirective, transposition: Transposition, keyOverride?: string): BebopLineExercise | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.title !== 'string' || typeof r.idea !== 'string' || typeof r.goal !== 'string') return null;
  if (typeof r.startingKeyConcert !== 'string' || !Array.isArray(r.chordsConcert)) return null;
  if (!Array.isArray(r.lineConcert) || r.lineConcert.length === 0 || !r.lineConcert.every(isValidSegment)) return null;
  if (!Array.isArray(r.mentalKeys) || r.mentalKeys.length === 0) return null;
  if (!Array.isArray(r.mentalInstructions)) return null;

  const totalBeats = (r.lineConcert as LineSegment[]).reduce((s, seg) => s + seg.beats, 0);
  const bars = Math.max(1, Math.min(8, Math.round(totalBeats / 4) || (typeof r.bars === 'number' ? r.bars : directive.bars)));
  const bpm = typeof r.bpm === 'number' && r.bpm >= 40 && r.bpm <= 260
    ? Math.round(r.bpm)
    : Math.round(TIER_BASE_BPM[directive.tier] * (1 + directive.bpmDeltaPercent / 100));
  const motion = VALID_MOTIONS.includes(r.motion as ShedMotion) ? (r.motion as ShedMotion) : directive.motion;

  return {
    id: `gemini-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    tier: directive.tier,
    title: r.title.slice(0, 120),
    idea: r.idea.slice(0, 500),
    goal: r.goal.slice(0, 500),
    startingKeyConcert: (keyOverride || r.startingKeyConcert).slice(0, 8),
    chordsConcert: (r.chordsConcert as unknown[]).filter(c => typeof c === 'string').slice(0, 16) as string[],
    lineConcert: r.lineConcert as LineSegment[],
    bars,
    bpm,
    motion,
    mentalKeys: (r.mentalKeys as unknown[]).filter(k => typeof k === 'string').slice(0, 8) as string[],
    mentalInstructions: (r.mentalInstructions as unknown[]).filter(i => typeof i === 'string').slice(0, 8) as string[],
    anchorBarsToRender: Math.max(1, Math.min(2, directive.anchorBarsToRender)),
    anchorBarIndices: [0, 1].slice(0, Math.max(1, Math.min(2, directive.anchorBarsToRender))),
    source: 'gemini',
    createdAt: Date.now(),
  };
}

// ---------- deterministic fallback drills ----------

interface FallbackTemplate {
  idea: string;
  goal: string;
  chords: string[]; // per bar
  /** note names per bar, each entry = [note, beats] */
  bars: [string, number][][];
  motion: ShedMotion;
  instructions: string[];
}

const FALLBACKS: Record<SkillTier, FallbackTemplate[]> = {
  1: [
    {
      idea: 'Chord-tone ladder',
      goal: 'Outline the arpeggio of a single major-7 chord, one note per beat.',
      chords: ['Cmaj7'],
      bars: [[['C4', 1], ['E4', 1], ['G4', 1], ['B4', 1]]],
      motion: 'static_key',
      instructions: ['Play the line in C only. Sing each note before you play it.', 'Memorize the shape, then hide the score.'],
    },
    {
      idea: 'Guide-tone skeleton',
      goal: 'Connect the 3rd and 7th of Dm7 to G7 to Cmaj7 — pure voice leading.',
      chords: ['Dm7', 'G7', 'Cmaj7'],
      bars: [
        [['F4', 1], ['C4', 1], ['A4', 1], ['F4', 1]],
        [['B4', 1], ['F4', 1], ['D5', 1], ['B4', 1]],
        [['E4', 1], ['G4', 1], ['B4', 1], ['D5', 1]],
      ],
      motion: 'ii_v_i_chain',
      instructions: ['Only play 3rds and 7ths — nothing else.', 'Hear the half-step resolutions into the Cmaj7.'],
    },
  ],
  2: [
    {
      idea: 'Enclosure approach',
      goal: 'Approach each chord tone from a half step below and above.',
      chords: ['Dm7', 'G7', 'Cmaj7'],
      bars: [
        [['C#4', 0.5], ['D4', 0.5], ['F4', 1], ['E4', 0.5], ['F4', 0.5], ['A4', 1], ['G4', 0.5], ['A4', 0.5]],
        [['A#4', 0.5], ['B4', 0.5], ['D5', 1], ['C5', 0.5], ['D5', 0.5], ['F5', 1], ['E5', 0.5], ['F5', 0.5]],
        [['D#4', 0.5], ['E4', 0.5], ['G4', 1], ['F#4', 0.5], ['G4', 0.5], ['B4', 1], ['A4', 0.5], ['B4', 0.5]],
      ],
      motion: 'ii_v_i_chain',
      instructions: ['The enclosure is upper-lower-target. Keep it relaxed at first.', 'Transpose the whole cell to Bb and Eb mentally.'],
    },
    {
      idea: 'Circle-of-fourths cell',
      goal: 'Same rhythmic cell, new key each bar — C, F, Bb.',
      chords: ['Cmaj7', 'Fmaj7', 'Bbmaj7'],
      bars: [
        [['C4', 1], ['E4', 1], ['G4', 1], ['B4', 1]],
        [['F4', 1], ['A4', 1], ['C5', 1], ['E5', 1]],
        [['Bb3', 1], ['D4', 1], ['F4', 1], ['A4', 1]],
      ],
      motion: 'circle_of_fourths',
      instructions: ['Keep the fingering pattern identical; only the key moves.', 'Sing the root of each new key before you play.'],
    },
  ],
  3: [
    {
      idea: 'Displaced ii-V-I',
      goal: 'Delay the resolution by an eighth note — anticipation creates forward motion.',
      chords: ['Dm7', 'G7', 'Cmaj7', 'Fmaj7'],
      bars: [
        [['F4', 1.5], ['E4', 0.5], ['F4', 1], ['A4', 1]],
        [['B4', 1.5], ['A4', 0.5], ['B4', 1], ['D5', 1]],
        [['E4', 1.5], ['D4', 0.5], ['E4', 1], ['G4', 1]],
        [['A4', 1.5], ['G4', 0.5], ['A4', 1], ['C5', 1]],
      ],
      motion: 'ii_v_i_chain',
      instructions: ['The dotted-quarter/eighth pattern is the engine — keep it even.', 'Practice starting on beat 2 (delay) once you have it on beat 1.'],
    },
    {
      idea: 'Minor-thirds diagonal',
      goal: 'Shift the same cell up by minor thirds: C → Eb → Gb.',
      chords: ['Cmaj7', 'Ebmaj7', 'Gbmaj7'],
      bars: [
        [['C4', 1], ['E4', 1], ['G4', 1], ['B4', 1]],
        [['Eb4', 1], ['G4', 1], ['Bb4', 1], ['D5', 1]],
        [['Gb4', 1], ['Bb4', 1], ['Db5', 1], ['F5', 1]],
      ],
      motion: 'minor_thirds',
      instructions: ['Hear each new key as a half-step-darker color of the last.', 'Chain all three keys without stopping between bars.'],
    },
  ],
  4: [
    {
      idea: 'Long bebop line with nested enclosures',
      goal: 'Four bars of continuous eighth-note motion resolving through a ii-V-I-vi.',
      chords: ['Dm7', 'G7', 'Cmaj7', 'Am7'],
      bars: [
        [['F4', 0.5], ['E4', 0.5], ['F4', 0.5], ['A4', 0.5], ['G4', 0.5], ['F4', 0.5], ['E4', 0.5], ['F4', 0.5]],
        [['B4', 0.5], ['A4', 0.5], ['B4', 0.5], ['D5', 0.5], ['C5', 0.5], ['B4', 0.5], ['A4', 0.5], ['B4', 0.5]],
        [['E4', 0.5], ['D4', 0.5], ['E4', 0.5], ['G4', 0.5], ['F4', 0.5], ['E4', 0.5], ['D4', 0.5], ['E4', 0.5]],
        [['C5', 0.5], ['B4', 0.5], ['A4', 0.5], ['G4', 0.5], ['A4', 0.5], ['B4', 0.5], ['C5', 0.5], ['E5', 0.5]],
      ],
      motion: 'ii_v_i_chain',
      instructions: ['No breath marks — the line is one gesture.', 'Every 4 bars, check the time silently before continuing.'],
    },
    {
      idea: 'Altered dominant chain',
      goal: 'Upper-structure lines over G7alt → Cmaj7 → Fmaj7 → Bbmaj7.',
      chords: ['G7alt', 'Cmaj7', 'Fmaj7', 'Bbmaj7'],
      bars: [
        [['F#4', 0.5], ['G4', 0.5], ['Ab4', 0.5], ['A4', 0.5], ['Bb4', 0.5], ['B4', 0.5], ['C5', 0.5], ['Db5', 0.5]],
        [['E4', 0.5], ['G4', 0.5], ['B4', 0.5], ['D5', 0.5], ['C5', 0.5], ['B4', 0.5], ['A4', 0.5], ['G4', 0.5]],
        [['A4', 0.5], ['C5', 0.5], ['E5', 0.5], ['G5', 0.5], ['F5', 0.5], ['E5', 0.5], ['D5', 0.5], ['C5', 0.5]],
        [['Bb4', 0.5], ['D5', 0.5], ['F5', 0.5], ['A5', 0.5], ['G5', 0.5], ['F5', 0.5], ['E5', 0.5], ['D5', 0.5]],
      ],
      motion: 'circle_of_fourths',
      instructions: ['The altered scale is the color — trust the chromatic approach.', 'Transpose mentally down a fifth each rep.'],
    },
  ],
};

function rotateKeyForDirective(baseKey: string, rotate: boolean, seed: number): string {
  if (!rotate) return baseKey;
  const idx = ALL_KEYS.indexOf(baseKey);
  const offset = idx >= 0 ? idx : 0;
  return ALL_KEYS[(offset + 1 + (seed % 2)) % ALL_KEYS.length];
}

/** Transpose fallback note names by a key offset (semitones from C major). */
const KEY_SEMITONES: Record<string, number> = {
  C: 0, Bb: -2, Eb: -3, F: -1, G: 7, D: 2, A: 9,
};

function transposeFallbackNote(note: string, semitoneShift: number): string {
  const m = note.match(/^([A-G])([#b]?)(\d)$/);
  if (!m) return note;
  const base: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const acc = m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0;
  const names = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
  const midi = (parseInt(m[3], 10) + 1) * 12 + base[m[1]] + acc + semitoneShift;
  const octave = Math.floor(midi / 12) - 1;
  return `${names[((midi % 12) + 12) % 12]}${octave}`;
}

function transposeFallbackChord(chord: string, semitoneShift: number): string {
  const m = chord.match(/^([A-G])([#b]?)(.*)$/);
  if (!m) return chord;
  const base: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const acc = m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0;
  const names = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
  const idx = (base[m[1]] + acc + semitoneShift + 120) % 12;
  return `${names[idx]}${m[3]}`;
}

export function buildFallbackExercise(
  directive: AdaptationDirective,
  transposition: Transposition,
  prompt?: string,
  keyOverride?: string,
): BebopLineExercise {
  const tier = directive.tier;
  const templates = FALLBACKS[tier];
  const template = templates[(directive.bars + directive.motion.length) % templates.length];

  const targetBars = Math.max(1, Math.min(template.bars.length, directive.bars || TIER_BARS[tier]));
  const baseKey = template.chords[0].replace(/[^A-G]/g, '') || 'C';
  const key = keyOverride && ALL_KEYS.includes(keyOverride)
    ? keyOverride
    : rotateKeyForDirective(baseKey, directive.rotateKey, directive.bars);
  const shift = KEY_SEMITONES[key] ?? 0;

  const lineConcert: LineSegment[] = [];
  const chordsConcert: string[] = [];
  for (let b = 0; b < targetBars; b++) {
    const chord = transposeFallbackChord(template.chords[b % template.chords.length], shift);
    chordsConcert.push(chord);
    for (const [note, beats] of template.bars[b % template.bars.length]) {
      lineConcert.push({ note: transposeFallbackNote(note, shift), beats, chord });
    }
  }

  const bpm = Math.round(TIER_BASE_BPM[tier] * (1 + directive.bpmDeltaPercent / 100));
  const motion = directive.motion && VALID_MOTIONS.includes(directive.motion) ? directive.motion : template.motion;
  const mentalKeys = motion === 'static_key'
    ? [key]
    : motion === 'minor_thirds'
      ? [key, transposeFallbackChord(key + 'maj7', 3).replace('maj7', ''), transposeFallbackChord(key + 'maj7', 6).replace('maj7', '')]
      : motion === 'circle_of_fourths'
        ? [key, transposeFallbackChord(key + 'maj7', 5).replace('maj7', ''), transposeFallbackChord(key + 'maj7', 10).replace('maj7', '')]
        : [key, transposeFallbackChord(key + 'maj7', 7).replace('maj7', ''), transposeFallbackChord(key + 'maj7', 2).replace('maj7', '')];

  return {
    id: `fallback-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    tier,
    title: prompt ? `${template.idea} — ${prompt.slice(0, 40)}` : template.idea,
    idea: template.idea,
    goal: template.goal,
    startingKeyConcert: key,
    chordsConcert,
    lineConcert,
    bars: targetBars,
    bpm: Math.max(50, bpm),
    motion,
    mentalKeys,
    mentalInstructions: template.instructions,
    anchorBarsToRender: Math.max(1, Math.min(2, directive.anchorBarsToRender)),
    anchorBarIndices: Array.from({ length: Math.max(1, Math.min(2, directive.anchorBarsToRender)) }, (_, i) => i),
    source: 'fallback',
    createdAt: Date.now(),
  };
}

/** Pull text out of an Interaction: prefer output_text, else last model_output step. */
function extractInteractionText(interaction: unknown): string {
  const i = interaction as {
    output_text?: string;
    steps?: { type?: string; content?: { text?: string; type?: string }[] }[];
  };
  if (typeof i.output_text === 'string' && i.output_text.length > 0) return i.output_text;
  if (Array.isArray(i.steps)) {
    for (let s = i.steps.length - 1; s >= 0; s--) {
      const step = i.steps[s];
      if (step?.type === 'model_output' && Array.isArray(step.content)) {
        const text = step.content
          .filter(c => c?.type === 'text' && typeof c.text === 'string')
          .map(c => c.text)
          .join('');
        if (text) return text;
      }
    }
  }
  return '';
}

export async function generateAdaptiveBebopExercise(
  input: GenerateExerciseInput,
): Promise<BebopLineExercise> {
  const { prompt, directive, transposition, keyOverride } = input;
  const apiKey = envApiKey();

  if (apiKey) {
    try {
      const ai = new GoogleGenAI({ apiKey });
      const tierDesc = [
        'Beginner: chord-tone arpeggios, guide-tone voice leading, single-bar cells, quarter-to-eighth feel.',
        'Intermediate: chromatic/diatonic enclosures, 1-bar bebop scale runs, 2-bar ii-V-I resolutions, circle-of-fourths in 2-3 keys.',
        'Upper-intermediate: 2-3 bar lines with pickups, rhythmic displacement, secondary dominants, minor-thirds diagonal shifts.',
        'Advanced: 4+ bar uninterrupted bebop phrasing, nested enclosures, altered dominant lines, multi-key mental chains.',
      ][directive.tier - 1];

      const interaction = await Promise.race([
        ai.interactions.create({
        model: envModel(),
        store: false,
        input: [
          `You are a jazz bebop educator generating a daily shed exercise.\n` +
          `Tier ${directive.tier} (${tierDesc})\n` +
          `Directive: bars=${directive.bars}, motion=${directive.motion}, bpm≈${Math.round(TIER_BASE_BPM[directive.tier] * (1 + directive.bpmDeltaPercent / 100))}, anchorBars=${directive.anchorBarsToRender}.\n` +
          `Transposition context: ${transposition} (written horn key; concert pitch is what matters for notes).\n` +
          (keyOverride ? `Required startingKeyConcert: ${keyOverride}.\n` : '') +
          (prompt ? `Student request: ${prompt}\n` : '') +
          `Return JSON only. lineConcert notes must be concert pitch like "Bb3". chordsConcert are concert chord symbols.`,
        ].join(''),
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: RESPONSE_SCHEMA as unknown as Record<string, unknown>,
        },
        }),
        new Promise<never>((_, reject) =>
          window.setTimeout(() => reject(new Error('Gemini interaction timed out after 90s')), 90_000),
        ),
      ]);

      const text = extractInteractionText(interaction);
      const parsed = JSON.parse(text || '{}');
      const exercise = sanitizeGeminiExercise(parsed, directive, transposition, keyOverride);
      if (exercise) return exercise;
      console.warn('Gemini exercise failed validation; using fallback.');
    } catch (e) {
      console.warn('Gemini exercise generation failed; using fallback.', e);
    }
  }

  return buildFallbackExercise(directive, transposition, prompt, keyOverride);
}
