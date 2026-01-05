
import { Transposition, Pattern, Chord, PatternType, Tune } from './types.ts';

const notes = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];

export function formatMusical(text: string | undefined): string {
  if (!text) return '';
  return text
    .replace(/([A-G1-9])b/g, '$1♭')
    .replace(/([A-G1-9])#/g, '$1♯');
}

export function transposeChord(chordSymbol: string, to: Transposition): string {
  if (to === 'C' || !chordSymbol) return chordSymbol;
  const match = chordSymbol.match(/^([A-G][b#]?)(.*)$/);
  if (!match) return chordSymbol;
  const root = match[1];
  const extension = match[2];
  let semitones = 0;
  if (to === 'Bb') semitones = 2;
  if (to === 'Eb') semitones = 9;
  const rootIndex = notes.indexOf(normalizeNote(root));
  if (rootIndex === -1) return chordSymbol;
  const newIndex = (rootIndex + semitones + 12) % 12;
  return notes[newIndex] + extension;
}

function normalizeNote(note: string): string {
  const map: Record<string, string> = { 'C#': 'Db', 'D#': 'Eb', 'F#': 'Gb', 'G#': 'Ab', 'A#': 'Bb' };
  return map[note] || note;
}

export function getRootNote(symbol: string): string {
  const match = symbol.match(/^([A-G][b#]?)/);
  return match ? normalizeNote(match[1]) : '';
}

export function getRecommendedScale(symbol: string): string {
  const s = symbol.toLowerCase();
  const root = getRootNote(symbol);
  if (s.includes('m7b5') || s.includes('ø')) return `${root} Locrian ♮2`;
  if (s.includes('7alt') || s.includes('alt')) return `${root} Altered`;
  if (s.includes('maj7')) return `${root} Lydian`;
  if (s.includes('m7')) return `${root} Dorian`;
  if (s.includes('7')) return `${root} Mixolydian`;
  if (s.includes('m')) return `${root} Melodic Minor`;
  return `${root} Ionian (Major)`;
}

export interface ScaleRequirement {
  tip: string;
  firstChord: string;
}

export function getRequiredScales(tune: Tune): Map<string, ScaleRequirement> {
  const scaleMap = new Map<string, ScaleRequirement>();
  let currentMeasure = 1;
  let beatCount = 0;
  tune.sections.forEach(section => {
    section.chords.forEach(chord => {
      const fullRecommendedScale = getRecommendedScale(chord.symbol);
      const scaleType = fullRecommendedScale.split(' ').slice(1).join(' ');
      if (!scaleMap.has(scaleType)) {
        scaleMap.set(scaleType, {
          tip: `First seen in ${section.name} (Meas. ${currentMeasure})`,
          firstChord: chord.symbol
        });
      }
      beatCount += chord.duration;
      if (beatCount >= 4) {
        currentMeasure += Math.floor(beatCount / 4);
        beatCount = beatCount % 4;
      }
    });
  });
  return scaleMap;
}

export function getGuideTones(symbol: string): { third: string, seventh: string } {
  const root = getRootNote(symbol);
  const rootIdx = notes.indexOf(root);
  const s = symbol.toLowerCase();
  const isMinor = (s.includes('m') || s.includes('ø')) && !s.includes('maj');
  const isMaj7 = s.includes('maj7');
  const isDom7 = s.includes('7') && !s.includes('maj');
  const thirdIdx = (rootIdx + (isMinor ? 3 : 4)) % 12;
  const seventhIdx = (rootIdx + (isMaj7 ? 11 : (isDom7 || isMinor ? 10 : 11))) % 12;
  return {
    third: notes[thirdIdx],
    seventh: notes[seventhIdx]
  };
}

export interface VoiceLeadChallenge {
  chordA: string;
  chordB: string;
  measureA: number;
  measureB: number;
  sourceTone: { type: '3rd' | '7th', note: string };
  targetTone: { type: '3rd' | '7th', note: string };
  options: string[];
  direction: 'UP' | 'DOWN';
}

export function getVoiceLeadChallenge(chordA: string, chordB: string, m1: number, m2: number): VoiceLeadChallenge {
  const tonesA = getGuideTones(chordA);
  const tonesB = getGuideTones(chordB);
  
  const is7thTo3rd = Math.random() > 0.4;
  const source = is7thTo3rd ? { type: '7th' as const, note: tonesA.seventh } : { type: '3rd' as const, note: tonesA.third };
  const target = is7thTo3rd ? { type: '3rd' as const, note: tonesB.third } : { type: '7th' as const, note: tonesB.seventh };
  
  // Calculate shortest direction
  const sIdx = notes.indexOf(source.note);
  const tIdx = notes.indexOf(target.note);
  let diff = tIdx - sIdx;
  if (diff > 6) diff -= 12;
  if (diff < -6) diff += 12;
  const direction = diff >= 0 ? 'UP' : 'DOWN';

  const decoys = new Set<string>();
  const rootB = getRootNote(chordB);
  const rootBIdx = notes.indexOf(rootB);
  
  while(decoys.size < 3) {
    const randomInterval = [0, 2, 5, 7, 9][Math.floor(Math.random() * 5)];
    const note = notes[(rootBIdx + randomInterval) % 12];
    if (note !== target.note) decoys.add(note);
  }
  
  return {
    chordA,
    chordB,
    measureA: m1,
    measureB: m2,
    sourceTone: source,
    targetTone: target,
    options: [target.note, ...Array.from(decoys)].sort(() => 0.5 - Math.random()),
    direction
  };
}

export function analyzeHarmony(chords: Chord[]): Pattern[] {
  const patterns: Pattern[] = [];
  let currentBeat = 0;
  for (let i = 0; i < chords.length; i++) {
    const c1 = chords[i], c2 = chords[i + 1], c3 = chords[i + 2];
    if (!c1 || !c2) { if (c1) currentBeat += c1.duration; continue; }
    const r1 = getRootNote(c1.symbol), r2 = getRootNote(c2.symbol);
    const s1 = c1.symbol.toLowerCase(), s2 = c2.symbol.toLowerCase(); 
    const getSemitoneDistance = (rootA: string, rootB: string) => (notes.indexOf(rootB) - notes.indexOf(rootA) + 12) % 12;

    if (c3 && (s1.includes('m7b5') || s1.includes('dim') || s1.includes('ø'))) {
      const r3 = getRootNote(c3.symbol), s3 = c3.symbol.toLowerCase();
      if (getSemitoneDistance(r1, r2) === 5 && getSemitoneDistance(r2, r3) === 5 && (s3.includes('m') || s3.includes('m7'))) {
        patterns.push({ id: `auto-min-${i}`, type: 'minor-ii-V-i', key: r3, startBeat: currentBeat, endBeat: currentBeat + c1.duration + c2.duration + c3.duration, chords: [c1.symbol, c2.symbol, c3.symbol] });
        currentBeat += c1.duration; continue;
      }
    } 
    if (c3 && s1.includes('m7') && !s1.includes('b5') && (s2.endsWith('7') || s2.includes('alt'))) {
      const r3 = getRootNote(c3.symbol), s3 = c3.symbol.toLowerCase();
      if ((s3.includes('maj') || s3.includes('6')) && getSemitoneDistance(r1, r2) === 5 && getSemitoneDistance(r2, r3) === 5) {
        patterns.push({ id: `auto-maj-${i}`, type: 'ii-V-I', key: r3, startBeat: currentBeat, endBeat: currentBeat + c1.duration + c2.duration + c3.duration, chords: [c1.symbol, c2.symbol, c3.symbol] });
        currentBeat += c1.duration; continue;
      }
    }
    currentBeat += c1.duration;
  }
  return patterns;
}

export function chunkArray<T>(array: T[], size: number): T[][] {
  const chunks = [];
  for (let i = 0; i < array.length; i += size) { chunks.push(array.slice(i, i + size)); }
  return chunks;
}

export function getIntervalSemitones(degree: string): number {
  const base = parseInt(degree.replace(/[b#]/g, ''));
  let semitones = 0;
  switch (base) {
    case 1: semitones = 0; break;
    case 2: semitones = 2; break;
    case 3: semitones = 4; break;
    case 4: semitones = 5; break;
    case 5: semitones = 7; break;
    case 6: semitones = 9; break;
    case 7: semitones = 11; break;
    case 8: semitones = 12; break;
    default: return -1;
  }
  if (degree.includes('b')) semitones--;
  if (degree.includes('#')) semitones++;
  return semitones;
}

export function getNoteFromSemitones(rootNote: string, semitones: number): string {
  const rootIdx = notes.indexOf(normalizeNote(rootNote));
  if (rootIdx === -1) return '';
  return notes[(rootIdx + semitones + 12) % 12];
}

export function getScaleNotes(rootNote: string, degrees: string[] | undefined): string[] {
  if (!degrees || degrees.length === 0 || !rootNote) return [];
  return degrees.map(degree => getNoteFromSemitones(rootNote, getIntervalSemitones(degree)));
}
