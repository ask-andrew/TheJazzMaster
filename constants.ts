

import { Tune, Chord, Section } from './types.ts';

const createSectionDetailed = (id: string, name: string, data: { chord: string, roman?: string, note?: string }[]): Section => {
  return {
    id,
    name,
    chords: data.map(d => ({
      symbol: d.chord,
      duration: 4, 
      roman: d.roman,
      note: d.note
    }))
  };
};

const parseBar = (barStr: string): Chord[] => {
  const chords = barStr.trim().split(/\s+/);
  if (chords.length === 1) return [{ symbol: chords[0], duration: 4 }];
  return chords.map(c => ({ symbol: c, duration: 4 / chords.length }));
};

const createSectionsSimple = (data: Record<string, string[]>): Section[] => {
  return Object.entries(data).map(([name, bars]) => ({
    id: `sec-${name}-${Math.random()}`,
    name,
    chords: bars.flatMap(parseBar)
  }));
};

// Helper function to create sections from structured variant data containing chord details
const createSectionsFromVariantData = (data: Record<string, { bar: number, chord: string; roman?: string; note?: string; scale?: string; iiV?: boolean; secondaryDominant?: boolean }[]>): Section[] => {
  return Object.entries(data).map(([name, chordDataArray]) => ({
    id: `sec-${name}-${Math.random().toString(36).substring(2, 9)}`, // Unique ID for section
    name,
    chords: chordDataArray.flatMap(cd => {
      // Use parseBar to handle cases like "Dm7 G7" within a single chord entry
      const parsedChords = parseBar(cd.chord);
      return parsedChords.map(pc => ({
        ...pc,
        roman: cd.roman, 
        note: cd.note,
      }));
    })
  }));
};

export const SCALE_DEGREES = [
  { name: 'Ionian (Major)', degrees: ['1', '2', '3', '4', '5', '6', '7'], tags: ['Major', 'ii-V-I'] },
  { name: 'Dorian', degrees: ['1', '2', 'b3', '4', '5', '6', 'b7'], tags: ['Minor', 'ii-V-I'] },
  { name: 'Phrygian', degrees: ['1', 'b2', 'b3', '4', '5', 'b6', 'b7'], tags: ['Minor'] },
  { name: 'Lydian', degrees: ['1', '2', '3', '#4', '5', '6', '7'], tags: ['Major', 'Maj7#11'] },
  { name: 'Mixolydian', degrees: ['1', '2', '3', '4', '5', '6', 'b7'], tags: ['Dominant', 'ii-V-I'] },
  { name: 'Aeolian', degrees: ['1', '2', 'b3', '4', '5', 'b6', 'b7'], tags: ['Minor'] },
  { name: 'Locrian', degrees: ['1', 'b2', 'b3', '4', 'b5', 'b6', 'b7'], tags: ['Half-Dim'] },
  { name: 'Locrian ♮2', degrees: ['1', '2', 'b3', '4', 'b5', 'b6', 'b7'], tags: ['Half-Dim', 'minor-ii-V'] },
  { name: 'Melodic Minor', degrees: ['1', '2', 'b3', '4', '5', '6', '7'], tags: ['Minor', 'Tonic-Minor'] },
  { name: 'Harmonic Minor', degrees: ['1', '2', 'b3', '4', '5', 'b6', '7'], tags: ['Minor', 'minor-ii-V'] },
  { name: 'Altered', degrees: ['1', 'b2', 'b3', 'b4', 'b5', 'b6', 'b7'], tags: ['Dominant', 'Altered', 'V-alt'] },
  { name: 'Bebop Major', degrees: ['1', '2', '3', '4', '5', 'b6', '6', '7'], tags: ['Major', 'Bebop'] },
  { name: 'Dorian Bebop', degrees: ['1', '2', 'b3', '3', '4', '5', '6', 'b7'], tags: ['Minor', 'Bebop'] },
  { name: 'Mixolydian Bebop', degrees: ['1', '2', '3', '4', '5', '6', 'b7', '7'], tags: ['Dominant', 'Bebop'] },
  { name: 'Major Blues', degrees: ['1', '2', 'b3', '3', '5', '6'], tags: ['Major', 'Blues'] },
  { name: 'Minor Blues', degrees: ['1', 'b3', '4', 'b5', '5', 'b7'], tags: ['Minor', 'Blues'] },
];

export const SCALE_DATA = [
  { name: 'Major Bebop', intervals: '1 2 3 4 5 b6 6 7', description: 'Major scale with a passing tone between 5 and 6.', targets: ['maj7', '6'] },
  { name: 'Harmonic Minor', intervals: '1 2 b3 4 5 b6 7', description: 'Essential for minor ii-V-i progressions. Use on the V7alt chord.', targets: ['7alt', 'm(maj7)'] },
  { name: 'Melodic Minor', intervals: '1 2 b3 4 5 6 7', description: 'The "Jazz Minor". Used for altered dominants and tonic minor.', targets: ['m6', 'm(maj7)', '7alt'] },
  { name: 'Dorian', intervals: '1 2 b3 4 5 6 b7', description: 'The standard minor sound for ii-V-I progressions.', targets: ['m7'] },
  { name: 'Major Blues', intervals: '1 2 b3 3 5 6', description: 'Sweet blues sound. Great for major standards and country-inflected jazz.', targets: ['maj7', '7'] },
  { name: 'Minor Blues', intervals: '1 b3 4 b5 5 b7', description: 'The "standard" blues scale. Universal language for tension and grit.', targets: ['7', 'm7'] }
];

// Fix: Explicitly type INITIAL_TUNES as Tune[] to ensure type checking
export const INITIAL_TUNES: Tune[] = [
  {
    id: 'autumn-leaves',
    title: 'Autumn Leaves',
    composer: 'Joseph Kosma',
    year: 1945,
    key: 'G minor',
    form: 'AABC (32 bars)',
    tempo: 140,
    style: 'Medium Swing',
    category: 'Medium',
    mastery: 'Learning',
    sections: [
      createSectionDetailed("al-a1", "A1", [
        { chord: "Cm7" }, { chord: "F7" }, { chord: "Bbmaj7" }, { chord: "Ebmaj7" },
        { chord: "Am7b5" }, { chord: "D7alt" }, { chord: "Gm6" }, { chord: "Gm6" }
      ]),
      createSectionDetailed("al-a2", "A2", [
        { chord: "Cm7" }, { chord: "F7" }, { chord: "Bbmaj7" }, { chord: "Ebmaj7" },
        { chord: "Am7b5" }, { chord: "D7alt" }, { chord: "Gm6" }, { chord: "Gm6" }
      ]),
      createSectionDetailed("al-b", "B", [
        { chord: "Am7b5" }, { chord: "D7alt" }, { chord: "Gm6" }, { chord: "Gm6" },
        { chord: "Cm7" }, { chord: "F7" }, { chord: "Bbmaj7" }, { chord: "Ebmaj7" }
      ]),
      createSectionDetailed("al-c", "C", [
        { chord: "Am7b5" }, { chord: "D7alt" }, { chord: "Gm6" }, { chord: "G7alt" }
      ])
    ],
    variants: [
      {
        name: 'Basic Changes',
        description: 'Simplified diatonic movement without extensions.',
        sections: createSectionsSimple({
          "A": ["Cm7", "F7", "Bbmaj7", "Ebmaj7", "Am7b5", "D7", "Gm", "Gm"],
          "B": ["Am7b5", "D7", "Gm", "Gm", "Cm7", "F7", "Bbmaj7", "Ebmaj7"]
        })
      }
    ],
    patterns: [],
    practiceTools: {
      recommendedLoops: [{ name: "Minor ii-V-i", bars: [5, 8], focus: "Internalizing Locrian Natural 2 to Altered" }],
      soloingTips: ["Connect the 7th of F7 (Eb) to the 3rd of Bbmaj7 (D)."]
    }
  },
  {
    id: 'blue-bossa',
    title: 'Blue Bossa',
    composer: 'Kenny Dorham',
    year: 1963,
    key: 'C minor',
    form: '16-bar form',
    tempo: 160,
    style: 'Bossa Nova',
    category: 'Latin',
    mastery: 'Solid',
    sections: [
      createSectionDetailed("bb-a", "Chorus", [
        { chord: "Cm7" }, { chord: "Fm7" }, { chord: "Dm7b5" }, { chord: "G7alt" },
        { chord: "Cm7" }, { chord: "Fm7" }, { chord: "Dm7b5" }, { chord: "G7alt" },
        { chord: "Ebm7" }, { chord: "Ab7" }, { chord: "Dbmaj7" }, { chord: "Dbmaj7" },
        { chord: "Dm7b5" }, { chord: "G7alt" }, { chord: "Cm7" }, { chord: "C7alt" }
      ])
    ],
    variants: [
      {
        name: 'Standard (Clean)',
        description: 'No altered turnarounds.',
        sections: createSectionsSimple({
          "Chorus": ["Cm7", "Fm7", "Dm7b5", "G7", "Cm7", "Fm7", "Dm7b5", "G7", "Ebm7", "Ab7", "Dbmaj7", "Dbmaj7", "Dm7b5", "G7", "Cm7", "G7"]
        })
      }
    ],
    patterns: [],
    practiceTools: {
      recommendedLoops: [{ name: "The Modulation", bars: [9, 12], focus: "Half step shift up to Db Major" }],
      soloingTips: ["C Dorian works for most of the tune except the Db section."]
    }
  },
  {
    id: 'all-the-things',
    title: 'All The Things You Are',
    composer: 'Jerome Kern',
    year: 1939,
    key: 'Ab major',
    form: 'AA\'BA\'\' (36 bars)',
    tempo: 180,
    category: 'Medium',
    mastery: 'Learning',
    sections: [
      createSectionDetailed("atta-a1", "A1", [
        { chord: "Fm7" }, { chord: "Bbm7" }, { chord: "Eb7" }, { chord: "Abmaj7" },
        { chord: "Dbmaj7" }, { chord: "Dm7" }, { chord: "G7" }, { chord: "Cmaj7" }
      ]),
      createSectionDetailed("atta-a2", "A2", [
        { chord: "Cm7" }, { chord: "Fm7" }, { chord: "Bb7" }, { chord: "Ebmaj7" },
        { chord: "Abmaj7" }, { chord: "Am7" }, { chord: "D7" }, { chord: "Gmaj7" }
      ]),
      createSectionDetailed("atta-b", "B", [
        { chord: "Am7" }, { chord: "D7" }, { chord: "Gmaj7" }, { chord: "Gmaj7" },
        { chord: "F#m7" }, { chord: "B7" }, { chord: "Emaj7" }, { chord: "C7alt" }
      ]),
      createSectionDetailed("atta-a3", "A3", [
        { chord: "Fm7" }, { chord: "Bbm7" }, { chord: "Eb7" }, { chord: "Abmaj7" },
        { chord: "Dbmaj7" }, { chord: "Dbm7" }, { chord: "Cm7" }, { chord: "Bdim7" },
        { chord: "Bbm7" }, { chord: "Eb7" }, { chord: "Abmaj7" }, { chord: "G7alt" }
      ])
    ],
    variants: [
      {
        name: 'Basic Changes',
        description: 'Simplified diatonic movement for easier navigation.',
        sections: createSectionsSimple({
          "A": ["Fm7", "Bbm7", "Eb7", "Abmaj7", "Dbmaj7", "G7", "Cmaj7", "Cmaj7"],
          "B": ["Am7", "D7", "Gmaj7", "Gmaj7", "F#m7", "B7", "Emaj7", "C7"]
        })
      }
    ],
    patterns: [],
    practiceTools: {
      recommendedLoops: [{ name: "Chromatic Ending", bars: [29, 32], focus: "Dbmaj7-Dbm7-Cm7-Bdim7" }],
      soloingTips: ["The bridge modulates to G then E major."]
    }
  },
  {
    id: 'fly-me',
    title: 'Fly Me To The Moon',
    composer: 'Bart Howard',
    year: 1954,
    key: 'C major',
    form: 'AB (32 bars)',
    tempo: 120,
    style: 'Swing / Bossa',
    category: 'Medium',
    mastery: 'Learning',
    sections: createSectionsSimple({
      "A": ["Am7", "Dm7", "G7", "Cmaj7", "Fmaj7", "Bm7b5", "E7alt", "Am7 A7"],
      "B": ["Dm7", "G7", "Cmaj7", "Am7", "Dm7", "G7", "Cmaj7", "Bm7b5 E7"]
    }),
    variants: [
      {
        name: 'Basic Changes',
        description: 'Simplified diatonic chords.',
        sections: createSectionsSimple({
          "A": ["Am7", "Dm7", "G7", "Cmaj7", "Fmaj7", "Dm7", "G7", "Cmaj7"],
          "B": ["Dm7", "G7", "Cmaj7", "Am7", "Dm7", "G7", "Cmaj7", "Cmaj7"]
        })
      }
    ],
    patterns: [],
    practiceTools: {
      recommendedLoops: [{ name: "Diatonic Cycle", bars: [1, 5], focus: "Walking through the key of C" }],
      soloingTips: ["Great for practicing standard ii-V-I resolutions."]
    }
  },
  {
    id: 'take-the-a-train',
    title: 'Take The A Train',
    composer: 'Billy Strayhorn',
    year: 1939,
    key: 'C major',
    form: 'AABA (32 bars)',
    tempo: 160,
    style: 'Swing',
    category: 'Medium',
    mastery: 'Familiar',
    sections: createSectionsSimple({
      "A1": ["Cmaj7", "Cmaj7", "D7b5", "D7b5", "Dm7", "G7", "Cmaj7", "Dm7 G7"],
      "A2": ["Cmaj7", "Cmaj7", "D7b5", "D7b5", "Dm7", "G7", "Cmaj7", "C7"],
      "B": ["Fmaj7", "Fmaj7", "Fmaj7", "Fmaj7", "D7", "D7", "Dm7", "G7"],
      "A3": ["Cmaj7", "Cmaj7", "D7b5", "D7b5", "Dm7", "G7", "Cmaj7", "G7alt"]
    }),
    variants: [
      {
        name: 'Basic Changes',
        description: 'Standard diatonic ii-V-I progressions.',
        sections: createSectionsSimple({
          "A": ["Cmaj7", "Cmaj7", "Dm7", "G7", "Cmaj7", "Cmaj7", "Dm7", "G7"],
          "B": ["Fmaj7", "Fmaj7", "Fmaj7", "Fmaj7", "D7", "D7", "G7", "G7"]
        })
      }
    ],
    patterns: [],
    practiceTools: {
      recommendedLoops: [{ name: "Whole Tone Zone", bars: [3, 4], focus: "D Whole Tone over D7b5" }]
    }
  },
  {
    id: 'satin-doll',
    title: 'Satin Doll',
    composer: 'Duke Ellington',
    year: 1953,
    key: 'C major',
    form: 'AABA (32 bars)',
    tempo: 110,
    category: 'Medium',
    mastery: 'Learning',
    sections: createSectionsSimple({
      "A": ["Dm7 G7", "Dm7 G7", "Em7 A7", "Em7 A7", "Am7 D7", "Abm7 Db7", "Cmaj7", "Dm7 G7"],
      "B": ["Gm7 C7", "Gm7 C7", "Fmaj7", "Fmaj7", "Am7 D7", "Am7 D7", "G7", "G7"]
    }),
    variants: [
      {
        name: 'Basic Changes',
        description: 'Simplified ii-V chains.',
        sections: createSectionsSimple({
          "A": ["Dm7 G7", "Dm7 G7", "Em7 A7", "Em7 A7", "Dm7 G7", "Cmaj7", "Cmaj7", "Dm7 G7"],
          "B": ["Gm7 C7", "Gm7 C7", "Fmaj7", "Fmaj7", "Dm7 G7", "Dm7 G7", "Cmaj7", "Cmaj7"]
        })
      }
    ],
    patterns: [],
    practiceTools: {
      soloingTips: ["Tune consists almost entirely of 'ii-V' chains."]
    }
  },
  {
    id: 'girl-ipanema',
    title: 'The Girl From Ipanema',
    composer: 'Antonio Carlos Jobim',
    year: 1962,
    key: 'F major',
    form: 'AABA (40 bars)',
    tempo: 130,
    style: 'Bossa Nova',
    category: 'Latin',
    mastery: 'Learning',
    // Fix: Wrap createSectionDetailed in an array as `sections` expects `Section[]`
    sections: [createSectionDetailed("gfi-a", "A", [
      { chord: "Fmaj7" }, { chord: "Fmaj7" }, { chord: "G7" }, { chord: "G7" }, 
      { chord: "Gm7" }, { chord: "Gb7" }, { chord: "Fmaj7" }, { chord: "Gb7" }, 
      { chord: "Gbmaj7" }, { chord: "Gbmaj7" }, { chord: "B7" }, { chord: "B7" }, 
      { chord: "F#m7" }, { chord: "F#m7" }, { chord: "D7" }, { chord: "D7" }, 
      { chord: "Gm7" }, { chord: "Gm7" }, { chord: "Eb7" }, { chord: "Eb7" }, 
      { chord: "Am7" }, { chord: "D7alt" }, { chord: "Gm7" }, { chord: "C7alt" }
    ])],
    variants: [
      {
        name: 'Basic Changes',
        description: 'Simplified harmonic rhythm.',
        sections: createSectionsSimple({
          "A": ["Fmaj7", "Fmaj7", "Gm7", "C7", "Gm7", "C7", "Fmaj7", "Fmaj7"],
          "B": ["Gbmaj7", "B7", "F#m7", "B7", "Gm7", "C7", "Fmaj7", "C7"]
        })
      }
    ],
    patterns: [],
    practiceTools: {
      recommendedLoops: [{ name: "The Bridge", bars: [17, 32], focus: "Complex modulations in major 3rds" }]
    }
  },
  {
    id: 'summertime',
    title: 'Summertime',
    composer: 'George Gershwin',
    year: 1934,
    key: 'A minor',
    form: 'AB (16 bars)',
    tempo: 90,
    category: 'Ballad',
    mastery: 'Familiar',
    sections: createSectionsSimple({
      "A": ["Am7", "Bm7 E7alt", "Am7", "Am7", "Dm7", "Dm7", "Bm7b5", "E7alt"],
      "B": ["Am7", "Bm7 E7alt", "Cmaj7", "D7", "Am7", "Bm7 E7alt", "Am7", "Bm7 E7alt"]
    }),
    variants: [
      {
        name: 'Basic Changes',
        description: 'Simplified minor harmony.',
        sections: createSectionsSimple({
          "A": ["Am", "Dm", "Am", "Am", "Dm", "Dm", "Am", "E7"],
          "B": ["Am", "Dm", "Am", "E7", "Am", "Dm", "Am", "E7"]
        })
      }
    ],
    patterns: [],
    practiceTools: {
      soloingTips: ["Use A Minor Blues for a soulful, classic feel."]
    }
  },
  {
    id: 'black-orpheus',
    title: 'Black Orpheus',
    composer: 'Luiz Bonfá',
    year: 1959,
    key: 'A minor',
    form: 'AAB (32 bars)',
    tempo: 140,
    style: 'Bossa Nova',
    category: 'Latin',
    mastery: 'Learning',
    sections: createSectionsSimple({
      "A": ["Am7", "Bm7b5 E7alt", "Am7", "Bm7b5 E7alt", "Dm7", "G7", "Cmaj7", "Fmaj7"],
      "B": ["Bm7b5", "E7alt", "Am7", "Am7", "Bm7b5", "E7alt", "Am7", "Bm7b5 E7alt"]
    }),
    variants: [
      {
        name: 'Basic Changes',
        description: 'Simplified minor ii-V-i.',
        sections: createSectionsSimple({
          "A": ["Am7", "E7", "Am7", "E7", "Dm7", "G7", "Cmaj7", "Fmaj7"],
          "B": ["Dm7", "G7", "Cmaj7", "Am7", "Dm7", "G7", "Cmaj7", "E7"]
        })
      }
    ],
    patterns: [],
    practiceTools: {
      soloingTips: ["Focus on the minor ii-V-i resolutions."]
    }
  },
  {
    id: 'blues-alice',
    title: 'Blues For Alice',
    composer: 'Charlie Parker',
    year: 1951,
    key: 'F',
    form: '12-bar Bird Blues',
    tempo: 180,
    style: 'Bebop',
    category: 'Blues',
    mastery: 'Learning',
    sections: createSectionsSimple({
      "Chorus": ["Fmaj7", "Em7b5 A7", "Dm7 G7", "Cm7 F7", "Bb7", "Bbm7 Eb7", "Am7 D7", "Abm7 Db7", "Gm7", "C7", "Fmaj7 D7", "Gm7 C7"]
    }),
    variants: [
      {
        name: 'Basic 12-Bar',
        description: 'Standard F blues for beginner practice.',
        sections: createSectionsSimple({
          "Chorus": ["F7", "Bb7", "F7", "F7", "Bb7", "Bb7", "F7", "D7", "Gm7", "C7", "F7", "C7"]
        })
      }
    ],
    patterns: [],
    practiceTools: {
      recommendedLoops: [{ name: "Bebop Descent", bars: [2, 5], focus: "Em7b5-A7-Dm7-G7-Cm7-F7" }]
    }
  },
  {
    id: 'tenor-madness',
    title: 'Tenor Madness',
    composer: 'Sonny Rollins',
    year: 1956,
    key: 'Bb',
    form: '12-bar blues',
    tempo: 220,
    category: 'Blues',
    mastery: 'Solid',
    sections: createSectionsSimple({
      "chorus": ["Bb7", "Eb7", "Bb7", "Fm7 Bb7", "Eb7", "Edim7", "Bb7", "Gm7 C7", "Cm7", "F7", "Bb7 G7", "Cm7 F7"]
    }),
    variants: [
      { 
        name: 'Basic Blues', 
        description: 'Standard 1-4-5 Bb blues changes',
        sections: createSectionsSimple({
          "Chorus": ["Bb7", "Eb7", "Bb7", "Bb7", "Eb7", "Eb7", "Bb7", "Bb7", "F7", "Eb7", "Bb7", "F7"]
        })
      }
    ],
    patterns: [],
    practiceTools: {
      soloingTips: ["Bb Blues scale vs Bb Mixolydian."]
    }
  },
  {
    id: 'footprints',
    title: 'Footprints',
    composer: 'Wayne Shorter',
    year: 1966, // Corrected year
    key: 'C minor',
    form: 'AABA (24 bars - 6 bars per section)',
    tempo: 'medium swing',
    style: 'Modal jazz, Wayne Shorter',
    category: 'Modal/Blues',
    mastery: 'Learning',
    sections: createSectionsFromVariantData({
      "A": [
        { "bar": 1, "chord": "Cm7", "roman": "i7" },
        { "bar": 2, "chord": "Cm7", "roman": "i7" },
        { "bar": 3, "chord": "Cm7", "roman": "i7" },
        { "bar": 4, "chord": "Cm7", "roman": "i7" },
        { "bar": 5, "chord": "Fm7", "roman": "iv7" },
        { "bar": 6, "chord": "Fm7", "roman": "iv7" }
      ],
      "B": [
        { "bar": 13, "chord": "F#m7", "roman": "#iv7" }, // This is typically F#m7-B7-Emaj7 in the bridge for C minor
        { "bar": 14, "chord": "B7", "roman": "bVII7" },
        { "bar": 15, "chord": "Emaj7", "roman": "bIIImaj7" },
        { "bar": 16, "chord": "Emaj7", "roman": "bIIImaj7" },
        { "bar": 17, "chord": "Am7", "roman": "vi7" },
        { "bar": 18, "chord": "D7", "roman": "II7" }
      ]
    }),
    variants: [
      {
        name: 'Basic',
        description: "Wayne Shorter's iconic modal composition with 12/8 feel",
        sections: createSectionsFromVariantData({
          "A": [
            { "bar": 1, "chord": "Cm7", "roman": "i7", "scale": "C dorian" },
            { "bar": 2, "chord": "Cm7", "roman": "i7" },
            { "bar": 3, "chord": "Cm7", "roman": "i7" },
            { "bar": 4, "chord": "Cm7", "roman": "i7" },
            { "bar": 5, "chord": "Fm7", "roman": "iv7", "scale": "F dorian" },
            { "bar": 6, "chord": "Fm7", "roman": "iv7" }
          ],
          "B": [
            { "bar": 13, "chord": "F#m7", "roman": "#iv7", "note": "modal shift to major" },
            { "bar": 14, "chord": "B7", "roman": "bVII7", "scale": "B mixolydian" },
            { "bar": 15, "chord": "Emaj7", "roman": "bIIImaj7" },
            { "bar": 16, "chord": "Emaj7", "roman": "bIIImaj7" },
            { "bar": 17, "chord": "Am7", "roman": "vi7" },
            { "bar": 18, "chord": "D7", "roman": "II7" }
          ]
        })
      }
    ],
    patterns: [],
    practiceTools: {
      iiVChains: [],
      recommendedLoops: [
        { "name": "A section vamp", "bars": [1, 6], "focus": "Cm7 to Fm7, C dorian sound" },
        { "name": "Bridge", "bars": [13, 18], "focus": "Modal shift F#m7-B7-Emaj7" },
        { "name": "Full form", "bars": [1, 24], "focus": "24-bar AABA structure" }
      ],
      soloingTips: [
        "A sections: Stay in C dorian, create rhythmic interest with 12/8 feel",
        "Fm7: F dorian, emphasize the Eb natural 6th",
        "Bridge: Use scales for F#m7 (F# Locrian), B7 (B Altered/Mixolydian), Emaj7 (E Lydian)",
        "The melody is sparse - leave space and build tension gradually",
        "Listen to Wayne Shorter's original for phrasing and tone"
      ]
    }
  },
  {
    id: 'mercy-mercy-mercy',
    title: 'Mercy, Mercy, Mercy',
    composer: 'Joe Zawinul',
    year: 1966, // Corrected year
    key: 'Bb',
    form: 'AABA (16 bars)',
    tempo: 'medium funk/soul',
    style: 'Soul jazz, gospel-influenced',
    // Fix: Changed 'Funk/Soul Jazz' to 'Blues' to match allowed category types
    category: 'Blues', 
    mastery: 'Learning',
    sections: createSectionsFromVariantData({
      "A": [
        { "bar": 1, "chord": "Bb7", "roman": "I7" },
        { "bar": 2, "chord": "Bb7", "roman": "I7" },
        { "bar": 3, "chord": "Eb7", "roman": "IV7" },
        { "bar": 4, "chord": "Bb7", "roman": "I7" }
      ],
      "B": [
        { "bar": 9, "chord": "Eb7", "roman": "IV7" },
        { "bar": 10, "chord": "Eb7", "roman": "IV7" },
        { "bar": 11, "chord": "Bb7", "roman": "I7" },
        { "bar": 12, "chord": "Bb7", "roman": "I7" }
      ]
    }),
    variants: [
      {
        name: 'Basic',
        description: "Joe Zawinul's funky soul jazz classic",
        sections: createSectionsFromVariantData({
          "A": [
            { "bar": 1, "chord": "Bb7", "roman": "I7", "scale": "Bb mixolydian blues" },
            { "bar": 2, "chord": "Bb7", "roman": "I7" },
            { "bar": 3, "chord": "Eb7", "roman": "IV7", "scale": "Eb mixolydian blues" },
            { "bar": 4, "chord": "Bb7", "roman": "I7" }
          ],
          "B": [
            { "bar": 9, "chord": "Eb7", "roman": "IV7" },
            { "bar": 10, "chord": "Eb7", "roman": "IV7" },
            { "bar": 11, "chord": "Bb7", "roman": "I7" },
            { "bar": 12, "chord": "Bb7", "roman": "I7" }
          ]
        })
      }
    ],
    patterns: [],
    practiceTools: {
      iiVChains: [],
      recommendedLoops: [
        { "name": "A section groove", "bars": [1, 4], "focus": "Bb7 funk groove, gospel feel" },
        { "name": "Bridge", "bars": [9, 12], "focus": "Eb7 to Bb7 resolution" },
        { "name": "Full 16 bars", "bars": [1, 16], "focus": "Complete AABA form with groove" }
      ],
      soloingTips: [
        "Think funk and gospel - use blues scale with major 3rd",
        "Emphasize the groove - rhythmic hooks are key",
        "Mix Bb blues pentatonic with Bb mixolydian",
        "Call and response phrasing works great",
        "Listen to Cannonball Adderley's version for soul jazz feel"
      ]
    }
  },
  {
    id: 'moanin',
    title: 'Moanin',
    composer: 'Bobby Timmons',
    year: 1958, // Corrected year
    key: 'F minor',
    form: 'Minor blues (12 bars)',
    tempo: 'medium funk/hard bop',
    style: 'Hard bop, gospel-influenced',
    // Fix: Changed 'Hard Bop/Blues' to 'Blues' to match allowed category types
    category: 'Blues',
    mastery: 'Learning',
    sections: createSectionsFromVariantData({
      "chorus": [
        { "bar": 1, "chord": "Fm7", "roman": "i7" },
        { "bar": 2, "chord": "Fm7", "roman": "i7" },
        { "bar": 3, "chord": "Fm7", "roman": "i7" },
        { "bar": 4, "chord": "Fm7", "roman": "i7" },
        { "bar": 5, "chord": "Bbm7", "roman": "iv7" },
        { "bar": 6, "chord": "Bbm7", "roman": "iv7" },
        { "bar": 7, "chord": "Fm7", "roman": "i7" },
        { "bar": 8, "chord": "Fm7", "roman": "i7" },
        { "bar": 9, "chord": "C7", "roman": "V7" },
        { "bar": 10, "chord": "Bbm7", "roman": "iv7" },
        { "bar": 11, "chord": "Fm7", "roman": "i7" },
        { "bar": 12, "chord": "C7", "roman": "V7", "note": "turnaround" }
      ]
    }),
    variants: [
      {
        name: 'Basic',
        description: "Bobby Timmons' minor blues with gospel flavor",
        sections: createSectionsFromVariantData({
          "chorus": [
            { "bar": 1, "chord": "Fm7", "roman": "i7", "scale": "F blues/dorian" },
            { "bar": 2, "chord": "Fm7", "roman": "i7" },
            { "bar": 3, "chord": "Fm7", "roman": "i7" },
            { "bar": 4, "chord": "Fm7", "roman": "i7" },
            { "bar": 5, "chord": "Bbm7", "roman": "iv7", "scale": "Bb dorian" },
            { "bar": 6, "chord": "Bbm7", "roman": "iv7" },
            { "bar": 7, "chord": "Fm7", "roman": "i7" },
            { "bar": 8, "chord": "Fm7", "roman": "i7" },
            { "bar": 9, "chord": "C7", "roman": "V7", "scale": "C altered/HW diminished" },
            { "bar": 10, "chord": "Bbm7", "roman": "iv7" },
            { "bar": 11, "chord": "Fm7", "roman": "i7" },
            { "bar": 12, "chord": "C7", "roman": "V7", "note": "turnaround" }
          ]
        })
      }
    ],
    patterns: [],
    practiceTools: {
      iiVChains: [],
      recommendedLoops: [
        { "name": "Fm7 vamp", "bars": [1, 4], "focus": "F minor blues/dorian" },
        { "name": "IV chord", "bars": [5, 8], "focus": "Bbm7 back to Fm7" },
        { "name": "Turnaround", "bars": [9, 12], "focus": "C7-Bbm7-Fm7-C7" }
      ],
      soloingTips: [
        "Classic minor blues - use F blues scale and F dorian",
        "Gospel feel: add grace notes, blues bends, call-and-response",
        "C7: use altered dominant sounds (altered scale, diminished)",
        "The head is very rhythmic - quote it during solos",
        "Listen to Art Blakey's version for the hard bop feel"
      ]
    }
  },
  {
    id: 'softly-as-in-a-morning-sunrise',
    title: 'Softly as in a Morning Sunrise',
    composer: 'Sigmund Romberg', // Oscar Hammerstein II for lyrics
    year: 1928, // Corrected year
    key: 'C minor',
    form: 'AABA (32 bars)',
    tempo: 'medium to up-tempo swing',
    style: 'Minor standard, often played fast',
    category: 'Medium',
    mastery: 'Learning',
    sections: createSectionsFromVariantData({
      "A": [
        { "bar": 1, "chord": "Cm6", "roman": "i6" },
        { "bar": 2, "chord": "Cm6", "roman": "i6" },
        { "bar": 3, "chord": "Cm6", "roman": "i6" },
        { "bar": 4, "chord": "Cm6", "roman": "i6" },
        { "bar": 5, "chord": "Dm7b5", "roman": "ii7b5" },
        { "bar": 6, "chord": "G7", "roman": "V7" },
        { "bar": 7, "chord": "Cm6", "roman": "i6" },
        { "bar": 8, "chord": "Cm6", "roman": "i6" }
      ],
      "B": [
        { "bar": 17, "chord": "Ab7", "roman": "bVI7" },
        { "bar": 18, "chord": "Ab7", "roman": "bVI7" },
        { "bar": 19, "chord": "Dbmaj7", "roman": "bIIIm" }, // Changed Db to Dbmaj7 for clarity in ii-V
        { "bar": 20, "chord": "Dbmaj7", "roman": "bIIIm" },
        { "bar": 21, "chord": "Fm7", "roman": "iv7" },
        { "bar": 22, "chord": "Bb7", "roman": "bVII7" },
        { "bar": 23, "chord": "Ebmaj7", "roman": "bIIImaj7" },
        { "bar": 24, "chord": "Dm7b5 G7", "roman": "ii7b5 V7", "iiV": true }
      ]
    }),
    variants: [
      {
        name: 'Basic',
        description: "Classic minor standard from The New Moon",
        sections: createSectionsFromVariantData({
          "A": [ // Changed 'advanced' key to 'A' to correctly represent a variant A section
            { "bar": 1, "chord": "Cm6", "roman": "i6" },
            { "bar": 2, "chord": "Cm6", "roman": "i6" },
            { "bar": 3, "chord": "Cm6", "roman": "i6" },
            { "bar": 4, "chord": "Cm6", "roman": "i6" },
            { "bar": 5, "chord": "Dm7b5", "roman": "ii7b5" },
            { "bar": 6, "chord": "G7", "roman": "V7", "note": "use altered" },
            { "bar": 7, "chord": "Cm6", "roman": "i6" },
            { "bar": 8, "chord": "Dm7b5 G7", "roman": "ii7b5 V7", "iiV": true }
          ]
        })
      }
    ],
    patterns: [],
    practiceTools: {
      iiVChains: [
        { "bars": [5, 6], "targetKey": "Cm", "quality": "minor ii-V" },
        { "bars": [24], "targetKey": "Cm", "quality": "minor ii-V" }
      ],
      recommendedLoops: [
        { "name": "A section", "bars": [1, 8], "focus": "Cm6 vamp with ii-V resolution" },
        { "name": "Bridge", "bars": [17, 24], "focus": "Ab7-Db modulation back to Cm" },
        { "name": "ii-V-i", "bars": [5, 8], "focus": "Minor ii-V resolution" }
      ],
      soloingTips: [
        "Often played fast - practice with metronome gradually",
        "Cm sections: C dorian or harmonic minor",
        "G7: use altered scale or HW diminished",
        "Bridge goes to relative major area (Eb) before returning",
        "Listen to Coltrane's version for up-tempo approach"
      ]
    }
  },
  {
    id: 'doxy',
    title: 'Doxy',
    composer: 'Sonny Rollins',
    year: 1954, // Corrected year
    key: 'Bb',
    form: '16-bar blues (modified)',
    tempo: 'medium swing',
    style: 'Bebop blues, Sonny Rollins',
    category: 'Blues',
    mastery: 'Learning',
    sections: createSectionsFromVariantData({
      "chorus": [
        { "bar": 1, "chord": "Bb7", "roman": "I7" },
        { "bar": 2, "chord": "Bb7", "roman": "I7" },
        { "bar": 3, "chord": "Bb7", "roman": "I7" },
        { "bar": 4, "chord": "Bb7", "roman": "I7" },
        { "bar": 5, "chord": "Eb7", "roman": "IV7" },
        { "bar": 6, "chord": "Eb7", "roman": "IV7" },
        { "bar": 7, "chord": "Bb7", "roman": "I7" },
        { "bar": 8, "chord": "Bb7", "roman": "I7" },
        { "bar": 9, "chord": "G7", "roman": "VI7", "secondaryDominant": true },
        { "bar": 10, "chord": "G7", "roman": "VI7" },
        { "bar": 11, "chord": "C7", "roman": "II7", "secondaryDominant": true },
        { "bar": 12, "chord": "C7", "roman": "II7" },
        { "bar": 13, "chord": "F7", "roman": "V7" },
        { "bar": 14, "chord": "F7", "roman": "V7" },
        { "bar": 15, "chord": "Bb7", "roman": "I7" },
        { "bar": 16, "chord": "F7", "roman": "V7", "note": "turnaround" }
      ]
    }),
    variants: [
      {
        name: 'Basic',
        description: "Sonny Rollins' 16-bar blues with bebop head",
        sections: createSectionsFromVariantData({
          "chorus": [
            { "bar": 1, "chord": "Bb7", "roman": "I7" },
            { "bar": 2, "chord": "Bb7", "roman": "I7" },
            { "bar": 3, "chord": "Bb7", "roman": "I7" },
            { "bar": 4, "chord": "Bb7", "roman": "I7" },
            { "bar": 5, "chord": "Eb7", "roman": "IV7" },
            { "bar": 6, "chord": "Eb7", "roman": "IV7" },
            { "bar": 7, "chord": "Bb7", "roman": "I7" },
            { "bar": 8, "chord": "Bb7", "roman": "I7" },
            { "bar": 9, "chord": "G7", "roman": "VI7", "secondaryDominant": true },
            { "bar": 10, "chord": "G7", "roman": "VI7" },
            { "bar": 11, "chord": "C7", "roman": "II7", "secondaryDominant": true },
            { "bar": 12, "chord": "C7", "roman": "II7" },
            { "bar": 13, "chord": "F7", "roman": "V7" },
            { "bar": 14, "chord": "F7", "roman": "V7" },
            { "bar": 15, "chord": "Bb7", "roman": "I7" },
            { "bar": 16, "chord": "F7", "roman": "V7", "note": "turnaround" }
          ]
        })
      }
    ],
    patterns: [],
    practiceTools: {
      iiVChains: [],
      recommendedLoops: [
        { "name": "First 8 bars", "bars": [1, 8], "focus": "Standard I-IV-I blues" },
        { "name": "Bridge (bars 9-14)", "bars": [9, 14], "focus": "VI7-II7-V7 sequence" },
        { "name": "Last 4 bars", "bars": [13, 16], "focus": "V7-I7 resolution" }
      ],
      soloingTips: [
        "16-bar form gives more space than 12-bar blues",
        "Bars 9-12: descending dominants (G7-C7), use altered scales",
        "Mix blues scale with bebop scales",
        "The melody is very melodic - reference it in solos",
        "Practice playing 'outside' over the secondary dominants"
      ]
    }
  },
  {
    id: 'lets-do-it-lets-fall-in-love',
    title: "Let's Do It (Let's Fall in Love)",
    composer: 'Cole Porter',
    year: 1928, // Corrected year
    key: 'C',
    form: 'ABAC (32 bars)',
    tempo: 'medium swing',
    style: 'Cole Porter standard',
    category: 'Medium',
    mastery: 'Learning',
    sections: createSectionsFromVariantData({
      "A1": [
        { "bar": 1, "chord": "Cmaj7", "roman": "I" }, // Changed to Cmaj7 for common jazz practice
        { "bar": 2, "chord": "G7", "roman": "V7" },
        { "bar": 3, "chord": "Cmaj7", "roman": "I" },
        { "bar": 4, "chord": "G7", "roman": "V7" },
        { "bar": 5, "chord": "Cmaj7", "roman": "I" },
        { "bar": 6, "chord": "Am7", "roman": "vi7" },
        { "bar": 7, "chord": "Dm7", "roman": "ii7" },
        { "bar": 8, "chord": "G7", "roman": "V7" }
      ],
      "B": [
        { "bar": 9, "chord": "Em7", "roman": "iii7" },
        { "bar": 10, "chord": "Am7", "roman": "vi7" },
        { "bar": 11, "chord": "Dm7", "roman": "ii7" },
        { "bar": 12, "chord": "G7", "roman": "V7" },
        { "bar": 13, "chord": "Em7", "roman": "iii7" },
        { "bar": 14, "chord": "A7", "roman": "VI7", "secondaryDominant": true },
        { "bar": 15, "chord": "Dm7", "roman": "ii7" },
        { "bar": 16, "chord": "G7", "roman": "V7" }
      ],
      "C": [
        { "bar": 25, "chord": "Cmaj7", "roman": "I" },
        { "bar": 26, "chord": "Am7", "roman": "vi7" },
        { "bar": 27, "chord": "Dm7", "roman": "ii7" },
        { "bar": 28, "chord": "G7", "roman": "V7" },
        { "bar": 29, "chord": "Cmaj7", "roman": "I" },
        { "bar": 30, "chord": "Am7", "roman": "vi7" },
        { "bar": 31, "chord": "Dm7 G7", "roman": "ii7 V7", "iiV": true },
        { "bar": 32, "chord": "Cmaj7", "roman": "I" }
      ]
    }),
    variants: [
      {
        name: 'Basic',
        description: "Cole Porter's witty love song",
        sections: createSectionsFromVariantData({
          "A1": [ // Using A1 for consistency
            { "bar": 1, "chord": "Cmaj7", "roman": "I" },
            { "bar": 2, "chord": "G7", "roman": "V7" },
            { "bar": 3, "chord": "Cmaj7", "roman": "I" },
            { "bar": 4, "chord": "G7", "roman": "V7" },
            { "bar": 5, "chord": "Cmaj7", "roman": "I" },
            { "bar": 6, "chord": "Am7", "roman": "vi7" },
            { "bar": 7, "chord": "Dm7", "roman": "ii7" },
            { "bar": 8, "chord": "G7", "roman": "V7" }
          ],
          "B": [
            { "bar": 9, "chord": "Em7", "roman": "iii7" },
            { "bar": 10, "chord": "Am7", "roman": "vi7" },
            { "bar": 11, "chord": "Dm7", "roman": "ii7" },
            { "bar": 12, "chord": "G7", "roman": "V7" },
            { "bar": 13, "chord": "Em7", "roman": "iii7" },
            { "bar": 14, "chord": "A7", "roman": "VI7", "secondaryDominant": true },
            { "bar": 15, "chord": "Dm7", "roman": "ii7" },
            { "bar": 16, "chord": "G7", "roman": "V7" }
          ],
          "C": [ // Using C for consistency
            { "bar": 25, "chord": "Cmaj7", "roman": "I" },
            { "bar": 26, "chord": "Am7", "roman": "vi7" },
            { "bar": 27, "chord": "Dm7", "roman": "ii7" },
            { "bar": 28, "chord": "G7", "roman": "V7" },
            { "bar": 29, "chord": "Cmaj7", "roman": "I" },
            { "bar": 30, "chord": "Am7", "roman": "vi7" },
            { "bar": 31, "chord": "Dm7 G7", "roman": "ii7 V7", "iiV": true },
            { "bar": 32, "chord": "Cmaj7", "roman": "I" }
          ]
        })
      }
    ],
    patterns: [],
    practiceTools: {
      iiVChains: [
        { "bars": [7, 8], "targetKey": "C" },
        { "bars": [11, 12], "targetKey": "C" },
        { "bars": [15, 16], "targetKey": "C" },
        { "bars": [27, 28], "targetKey": "C" },
        { "bars": [31], "targetKey": "C" }
      ],
      recommendedLoops: [
        { "name": "A section", "bars": [1, 8], "focus": "C major tonality with I-V7" },
        { "name": "B section", "bars": [9, 16], "focus": "iii-vi-ii-V progression" },
        { "name": "Last 8", "bars": [25, 32], "focus": "Final A variation" }
      ],
      soloingTips: [
        "Straightforward changes - great for bebop lines",
        "B section: practice voice leading through iii-vi-ii-V",
        "A7 (bar 14) is a secondary dominant to ii",
        "Melody has clever lyrics - know them for phrasing",
        "Often played at medium-up tempo"
      ]
    }
  },
  {
    id: 'love-me-or-leave-me',
    title: 'Love Me or Leave Me',
    composer: 'Walter Donaldson', // Gus Kahn for lyrics
    year: 1928, // Corrected year
    key: 'G',
    form: 'AABA (32 bars)',
    tempo: 'medium to up-tempo swing',
    style: 'Tin Pan Alley standard',
    category: 'Medium',
    mastery: 'Learning',
    sections: createSectionsFromVariantData({
      "A": [
        { "bar": 1, "chord": "Gmaj7", "roman": "I" }, // Changed to Gmaj7 for common jazz practice
        { "bar": 2, "chord": "Bm7b5 E7", "roman": "iii7b5 VI7", "iiV": true },
        { "bar": 3, "chord": "Am7", "roman": "ii7" },
        { "bar": 4, "chord": "D7", "roman": "V7" },
        { "bar": 5, "chord": "Gmaj7", "roman": "I" },
        { "bar": 6, "chord": "E7", "roman": "VI7", "secondaryDominant": true },
        { "bar": 7, "chord": "Am7", "roman": "ii7" },
        { "bar": 8, "chord": "D7", "roman": "V7" }
      ],
      "B": [
        { "bar": 17, "chord": "Bm7", "roman": "iii7" },
        { "bar": 18, "chord": "Bbm7 Eb7", "roman": "chromatic ii-V", "iiV": true },
        { "bar": 19, "chord": "Am7", "roman": "ii7" },
        { "bar": 20, "chord": "Ab7 D7", "roman": "bII7 V7", "note": "tritone sub" },
        { "bar": 21, "chord": "Gmaj7", "roman": "I" },
        { "bar": 22, "chord": "E7", "roman": "VI7", "secondaryDominant": true },
        { "bar": 23, "chord": "Am7", "roman": "ii7" },
        { "bar": 24, "chord": "D7", "roman": "V7" }
      ]
    }),
    variants: [
      {
        name: 'Basic',
        description: "Classic standard, often played at faster tempos",
        sections: createSectionsFromVariantData({
          "A": [
            { "bar": 1, "chord": "Gmaj7", "roman": "I" },
            { "bar": 2, "chord": "Bm7b5 E7", "roman": "iii7b5 VI7", "iiV": true },
            { "bar": 3, "chord": "Am7", "roman": "ii7" },
            { "bar": 4, "chord": "D7", "roman": "V7" },
            { "bar": 5, "chord": "Gmaj7", "roman": "I" },
            { "bar": 6, "chord": "E7", "roman": "VI7", "secondaryDominant": true },
            { "bar": 7, "chord": "Am7", "roman": "ii7" },
            { "bar": 8, "chord": "D7", "roman": "V7" }
          ],
          "B": [
            { "bar": 17, "chord": "Bm7", "roman": "iii7" },
            { "bar": 18, "chord": "Bbm7 Eb7", "roman": "chromatic ii-V", "iiV": true },
            { "bar": 19, "chord": "Am7", "roman": "ii7" },
            { "bar": 20, "chord": "Ab7 D7", "roman": "bII7 V7", "note": "tritone sub" },
            { "bar": 21, "chord": "Gmaj7", "roman": "I" },
            { "bar": 22, "chord": "E7", "roman": "VI7", "secondaryDominant": true },
            { "bar": 23, "chord": "Am7", "roman": "ii7" },
            { "bar": 24, "chord": "D7", "roman": "V7" }
          ]
        })
      }
    ],
    patterns: [],
    practiceTools: {
      iiVChains: [
        { "bars": [2], "targetKey": "Am", "quality": "minor ii-V" },
        { "bars": [3, 4], "targetKey": "G" },
        { "bars": [7, 8], "targetKey": "G" },
        { "bars": [18], "targetKey": "Ab (chromatic)" },
        { "bars": [23, 24], "targetKey": "G" }
      ],
      recommendedLoops: [
        { "name": "A section", "bars": [1, 8], "focus": "I with secondary dominants" },
        { "name": "Bridge", "bars": [17, 24], "focus": "Chromatic ii-V and tritone sub" },
        { "name": "Turnaround", "bars": [7, 8], "focus": "Am7-D7 resolution" }
      ],
      soloingTips: [
        "Often played fast - great for bebop vocabulary",
        "Bridge has chromatic motion (Bbm7-Eb7) - practice smooth voice leading",
        "Bar 20: Ab7 is tritone sub for D7 - use lydian dominant",
        "E7 (bar 6, 22): secondary dominant, use altered scale",
        "Listen to Billie Holiday or Nina Simone for phrasing"
      ]
    }
  }
];