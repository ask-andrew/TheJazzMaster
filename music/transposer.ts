import { Transposition } from '../types';
import {
  BebopLineExercise,
  LineSegment,
  TransposedAnchorScore,
} from './exerciseTypes';

const NOTE_SEMITONES: Record<string, number> = {
  C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5,
  'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11,
};

const FLAT_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const SHARP_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

const SHARP_KEY_ROOTS = ['G', 'D', 'A', 'E', 'B', 'F#', 'C#', 'G#', 'D#', 'A#', 'E#', 'B#'];

/** Semitones to add to a concert pitch to get written horn pitch. */
export function transpositionSemitones(mode: Transposition): number {
  switch (mode) {
    case 'Bb': // Bb instruments sound M2 below written
      return 2;
    case 'Eb': // Eb instruments sound m3 below written
      return 9; // +9 ≡ -3 (mod 12)
    default:
      return 0;
  }
}

function preferFlats(keyContext: string): boolean {
  const root = keyContext.trim().match(/^([A-Ga-g])([#b]?)/);
  if (!root) return true;
  const letter = root[1].toUpperCase();
  const acc = root[2];
  if (acc === 'b') return true;   // explicit flat key: Bb, Eb, Ab, Db, Gb, Fb, Cb
  if (acc === '#') return false;  // explicit sharp key
  // Natural root: sharp-side keys spell with sharps, flat-side with flats.
  return !SHARP_KEY_ROOTS.includes(letter);
}

interface ParsedNote {
  letter: string;
  accidental: '' | '#' | 'b';
  octave: number;
}

function parseNote(note: string): ParsedNote | null {
  const m = note.trim().match(/^([A-Ga-g])([#b]?)(-?\d+)$/);
  if (!m) return null;
  return {
    letter: m[1].toUpperCase(),
    accidental: (m[2] || '') as '' | '#' | 'b',
    octave: parseInt(m[3], 10),
  };
}

/** Transpose a note with octave ("Bb3") by semitones with jazz spelling. */
export function transposeNoteWithOctave(
  note: string,
  semitones: number,
  keyContext: string,
): string {
  const parsed = parseNote(note);
  if (!parsed) return note;

  const name = parsed.letter + parsed.accidental;
  const base = NOTE_SEMITONES[name];
  if (base === undefined) return note;

  const names = preferFlats(keyContext) ? FLAT_NAMES : SHARP_NAMES;
  let midi = (parsed.octave + 1) * 12 + base + semitones;
  const newOctave = Math.floor(midi / 12) - 1;
  const newName = names[((midi % 12) + 12) % 12];
  return `${newName}${newOctave}`;
}

/** Transpose a chord symbol root, preserving quality/extensions. */
export function transposeChordSymbol(
  chord: string,
  semitones: number,
  keyContext: string,
): string {
  if (!chord || semitones === 0) return chord;
  const slash = chord.split('/');
  const transposePart = (part: string): string => {
    const m = part.match(/^([A-Ga-g][#b]?)(.*)$/);
    if (!m) return part;
    const root = m[1];
    const suffix = m[2];
    const base = NOTE_SEMITONES[root];
    if (base === undefined) return part;
    const names = preferFlats(keyContext) ? FLAT_NAMES : SHARP_NAMES;
    return `${names[(base + semitones + 120) % 12]}${suffix}`;
  };
  return slash.map(transposePart).join('/');
}

/** Standard written saxophone range: low B♭ below the staff → high F♯ above it. */
const SAX_RANGE_MIN = 'Bb3';
const SAX_RANGE_MAX = 'F#6';

function noteToMidi(note: string): number | null {
  const parsed = parseNote(note);
  if (!parsed) return null;
  const base = NOTE_SEMITONES[parsed.letter + parsed.accidental];
  if (base === undefined) return null;
  return (parsed.octave + 1) * 12 + base;
}

function midiToNoteName(midi: number, preferFlats: boolean): string {
  const names = preferFlats ? FLAT_NAMES : SHARP_NAMES;
  const octave = Math.floor(midi / 12) - 1;
  return `${names[((midi % 12) + 12) % 12]}${octave}`;
}

/**
 * Keep a written note inside the standard sax range by shifting octaves.
 * Letter and accidental are preserved; only the octave moves.
 */
export function clampToSaxRange(note: string, keyContext: string): string {
  const midi = noteToMidi(note);
  if (midi === null) return note;
  const min = noteToMidi(SAX_RANGE_MIN);
  const max = noteToMidi(SAX_RANGE_MAX);
  if (min === null || max === null) return note;
  if (midi >= min && midi <= max) return note;

  const flats = preferFlats(keyContext);
  let m = midi;
  if (midi < min) {
    while (m < min) m += 12;
  } else {
    while (m > max) m -= 12;
  }
  return midiToNoteName(m, flats);
}

/** Transpose a bare root like "Bb" (no octave) — used for key signatures. */
export function transposeRootName(root: string, semitones: number, keyContext: string): string {
  const cleaned = root.replace(/[^A-Ga-g#b]/g, '');
  const m = cleaned.match(/^([A-Ga-g])([#b]?)$/);
  if (!m) return cleaned || 'C';
  const base = NOTE_SEMITONES[(m[1].toUpperCase() + m[2]) as keyof typeof NOTE_SEMITONES];
  if (base === undefined) return cleaned;
  const names = preferFlats(keyContext) ? FLAT_NAMES : SHARP_NAMES;
  return names[(base + semitones + 120) % 12];
}

/** Concert frequency (Hz) for a note like "Bb2" using equal temperament, A4=440. */
export function concertNoteFrequency(note: string): number {
  const parsed = parseNote(note);
  if (!parsed) return 110;
  const name = parsed.letter + parsed.accidental;
  const base = NOTE_SEMITONES[name];
  if (base === undefined) return 110;
  const midi = (parsed.octave + 1) * 12 + base;
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/** Ensure a root like "Bb" becomes a low drone pitch "Bb2". */
export function droneNoteForRoot(root: string): string {
  const cleaned = root.replace(/[^A-Ga-g#b]/g, '');
  return cleaned ? `${cleaned}2` : 'C2';
}

const BEATS_PER_BAR = 4;

/**
 * Build the written-pitch anchor score: transpose only the segments that
 * fall inside the exercise's anchor bars.
 */
export function buildMentalShedScore(
  exercise: BebopLineExercise,
  transposition: Transposition,
): TransposedAnchorScore {
  const semitones = transpositionSemitones(transposition);
  const keyCtx = exercise.startingKeyConcert;

  // Compute cumulative start beat of each segment.
  const segmentsWithStart: { seg: LineSegment; startBeat: number; bar: number }[] = [];
  let cursor = 0;
  for (const seg of exercise.lineConcert) {
    const bar = Math.floor(cursor / BEATS_PER_BAR);
    segmentsWithStart.push({ seg, startBeat: cursor, bar });
    cursor += seg.beats;
  }

  const anchorSet = new Set(exercise.anchorBarIndices);
  const anchorSegments = segmentsWithStart.filter(s => anchorSet.has(s.bar));

  const segments: LineSegment[] = anchorSegments.map(({ seg }) => ({
    ...seg,
    note: transposeNoteWithOctave(seg.note, semitones, keyCtx),
    chord: seg.chord ? transposeChordSymbol(seg.chord, semitones, keyCtx) : undefined,
  }));

  // Chord symbols per anchor bar, deduped, in bar order.
  const chords: string[] = [];
  const seen = new Set<string>();
  for (const { seg, bar } of anchorSegments) {
    if (seg.chord && !seen.has(`${bar}:${seg.chord}`)) {
      seen.add(`${bar}:${seg.chord}`);
      chords.push(transposeChordSymbol(seg.chord, semitones, keyCtx));
    }
  }

  return {
    segments,
    chords,
    transposition,
    keySignature: transposeRootName(exercise.startingKeyConcert, semitones, keyCtx),
  };
}
