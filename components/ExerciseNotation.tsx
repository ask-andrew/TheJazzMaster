import React, { useEffect, useRef } from 'react';
import {
  Renderer,
  Stave,
  StaveNote,
  Voice,
  Formatter,
  Beam,
  Annotation,
  Accidental,
  Curve,
} from 'vexflow';
import { TransposedAnchorScore } from '../music/exerciseTypes';

interface ExerciseNotationProps {
  score: TransposedAnchorScore;
  width?: number;
}

const BEATS_PER_BAR = 4;

function durationForBeats(beats: number): string {
  // beats are quarter-note units; returns a VexFlow duration string.
  if (beats === 0.25) return '16';
  if (beats === 0.5) return '8';
  if (beats === 0.75) return '8d';
  if (beats === 1) return 'q';
  if (beats === 1.5) return 'qd';
  if (beats === 2) return 'h';
  if (beats === 3) return 'hd';
  if (beats === 4) return 'w';
  if (beats === 6) return 'wd';
  return 'q';
}

/** "Bb3" -> vexflow key "bb/3" */
function toVexKey(note: string): string {
  const m = note.match(/^([A-Ga-g])([#b]?)(-?\d)$/);
  if (!m) return 'c/4';
  const letter = m[1].toLowerCase();
  const acc = m[2] === '#' ? '#' : m[2] === 'b' ? 'b' : '';
  return `${letter}${acc}/${m[3]}`;
}

/** Accidentals implied by each key signature (letter -> '#' | 'b'). */
const KEY_SIG_ACCIDENTALS: Record<string, Record<string, '#' | 'b'>> = {
  C: {},
  G: { F: '#' },
  D: { F: '#', C: '#' },
  A: { F: '#', C: '#', G: '#' },
  E: { F: '#', C: '#', G: '#', D: '#' },
  B: { F: '#', C: '#', G: '#', D: '#', A: '#' },
  'F#': { F: '#', C: '#', G: '#', D: '#', A: '#', E: '#' },
  'C#': { F: '#', C: '#', G: '#', D: '#', A: '#', E: '#', B: '#' },
  F: { B: 'b' },
  Bb: { B: 'b', E: 'b' },
  Eb: { B: 'b', E: 'b', A: 'b' },
  Ab: { B: 'b', E: 'b', A: 'b', D: 'b' },
  Db: { B: 'b', E: 'b', A: 'b', D: 'b', G: 'b' },
  Gb: { B: 'b', E: 'b', A: 'b', D: 'b', G: 'b', C: 'b' },
  Cb: { F: 'b', C: 'b', G: 'b', D: 'b', A: 'b', E: 'b', B: 'b' },
};

/** VexFlow key signatures we can render safely. */
const SUPPORTED_KEY_SIGS = new Set(Object.keys(KEY_SIG_ACCIDENTALS));

/** Decide which accidental glyph (if any) a note needs given the key signature. */
function neededAccidental(note: string, keySig?: string): 'b' | '#' | 'n' | null {
  const m = note.match(/^([A-Ga-g])([#b]?)(-?\d)$/);
  if (!m) return null;
  const letter = m[1].toUpperCase();
  const acc = m[2] === '#' ? '#' : m[2] === 'b' ? 'b' : null;
  const sigAcc = keySig ? KEY_SIG_ACCIDENTALS[keySig]?.[letter] : undefined;

  if (acc === sigAcc) return null; // already in the key signature
  if (acc) return acc;
  if (sigAcc) return 'n'; // natural cancels a key-signature accidental
  return null;
}

const ExerciseNotation: React.FC<ExerciseNotationProps> = ({ score, width = 640 }) => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || score.segments.length === 0) return;

    container.innerHTML = '';
    const renderer = new Renderer(container, Renderer.Backends.SVG);
    renderer.resize(width, 140);
    const ctx = renderer.getContext();

    // Group segments into bars of 4 beats.
    const bars: { segIndex: number; note: string; beats: number; chord?: string }[][] = [];
    let currentBar: typeof bars[number] = [];
    let barBeats = 0;
    score.segments.forEach((seg, idx) => {
      if (barBeats + seg.beats > BEATS_PER_BAR && currentBar.length > 0) {
        bars.push(currentBar);
        currentBar = [];
        barBeats = 0;
      }
      currentBar.push({ segIndex: idx, note: seg.note, beats: seg.beats, chord: seg.chord });
      barBeats += seg.beats;
    });
    if (currentBar.length > 0) bars.push(currentBar);

    const barWidth = Math.max(120, (width - 40) / Math.max(1, bars.length));
    const staveHeight = 110;

    bars.forEach((barSegs, barIdx) => {
      const x = 20 + barIdx * barWidth;
      const stave = new Stave(x, 30, barWidth - 20);
      if (barIdx === 0) {
        stave.addClef('treble');
        if (score.keySignature && SUPPORTED_KEY_SIGS.has(score.keySignature)) {
          stave.addKeySignature(score.keySignature);
        }
      }
      if (barIdx === bars.length - 1) stave.setEndBarType(1); // final barline
      stave.setContext(ctx).draw();

      const notes: StaveNote[] = [];
      const beams: Beam[] = [];
      let beamGroup: StaveNote[] = [];

      barSegs.forEach((entry, i) => {
        const duration = durationForBeats(entry.beats);
        const key = toVexKey(entry.note);
        const note = new StaveNote({
          keys: [key],
          duration,
          clef: 'treble',
          autoStem: true,
        });
        const acc = neededAccidental(entry.note, score.keySignature);
        if (acc) note.addModifier(new Accidental(acc), 0);

        // Chord symbol above the first note of the bar.
        if (i === 0 && entry.chord) {
          note.addModifier(
            new Annotation(entry.chord)
              .setFont('Arial', 13, 'bold')
              .setPosition(Annotation.Position.ABOVE),
            0,
          );
        }

        notes.push(note);

        // Beam consecutive eighth/sixteenth notes.
        if (duration === '8' || duration === '16') {
          beamGroup.push(note);
        } else {
          if (beamGroup.length > 1) {
            beams.push(new Beam(beamGroup));
          } else if (beamGroup.length === 1) {
            // single unbeamed eighth — nothing to do
          }
          beamGroup = [];
        }
      });
      if (beamGroup.length > 1) beams.push(new Beam(beamGroup));

      if (notes.length > 0) {
        const voice = new Voice({ numBeats: BEATS_PER_BAR, beatValue: 4 });
        voice.addTickables(notes);
        voice.setStrict(false); // tolerate incomplete bars from slicing
        new Formatter().joinVoices([voice]).format([voice], barWidth - 40);
        voice.draw(ctx, stave);
        beams.forEach(b => b.setContext(ctx).draw());

        // Legato curve across the bar — shows the intended connection between notes.
        if (notes.length > 1) {
          new Curve(notes[0], notes[notes.length - 1], {
            openingDirection: 'up',
            thickness: 1.5,
          }).setContext(ctx).draw();
        }
      }
    });

    return () => {
      container.innerHTML = '';
    };
  }, [score, width]);

  if (score.segments.length === 0) {
    return <p className="text-gray-400 text-sm">No anchor notation for this exercise.</p>;
  }

  return (
    <div
      ref={containerRef}
      className="bg-white rounded-md p-2 overflow-x-auto"
      role="img"
      aria-label="Anchor notation"
    />
  );
};

export default ExerciseNotation;
