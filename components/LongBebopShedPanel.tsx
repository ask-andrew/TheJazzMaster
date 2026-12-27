import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Transposition } from '../types';
import {
  AdaptationDirective,
  BebopLineExercise,
  ClickPattern,
  FEEDBACK_TAGS,
  FeedbackRating,
  FeedbackTag,
  ShedAudioConfig,
  ShedMotion,
  SkillTier,
} from '../music/exerciseTypes';
import {
  applyRatingToRoadmap,
  buildRoadmap,
  deriveAdaptationDirective,
  roadmapSummary,
} from '../music/progressionEngine';
import {
  loadShedStorage,
  recordAttempt,
  saveExercise,
  saveRoadmap,
} from '../music/shedStorage';
import { ShedAudioEngine } from '../music/shedAudioEngine';
import { buildMentalShedScore } from '../music/transposer';
import { generateAdaptiveBebopExercise } from '../exerciseGenerator';
import ExerciseNotation from './ExerciseNotation';

interface LongBebopShedPanelProps {
  transposition: Transposition;
}

const TIER_LABELS: Record<SkillTier, string> = {
  1: 'Beginner — Foundations & Targets',
  2: 'Intermediate — Cells & Enclosures',
  3: 'Upper-Intermediate — Connecting Phrases',
  4: 'Advanced — Long Bebop Lines',
};

const MOTION_LABELS: Record<ShedMotion, string> = {
  static_key: 'Static key',
  circle_of_fourths: 'Circle of fourths',
  circle_of_fifths: 'Circle of fifths',
  chromatic: 'Chromatic',
  minor_thirds: 'Minor thirds diagonal',
  ii_v_i_chain: 'ii-V-I chain',
};

const KEY_OPTIONS = ['C', 'Bb', 'Eb', 'F', 'G', 'D', 'A'];

interface ShedSuggestion {
  label: string;
  blurb: string;
  prompt: string;
  motion?: ShedMotion;
  bars?: number;
}

const SUGGESTIONS: Record<SkillTier, ShedSuggestion[]> = {
  1: [
    { label: 'Guide-Tone Skeleton', blurb: 'Connect only the 3rds & 7ths — the skeleton of every jazz line.', prompt: 'guide-tone voice leading exercise using only 3rds and 7ths', motion: 'ii_v_i_chain', bars: 1 },
    { label: 'Chord-Tone Ladder', blurb: 'Arpeggiate one chord, one note per beat. Pure target practice.', prompt: 'single-bar chord-tone arpeggio exercise', motion: 'static_key', bars: 1 },
    { label: 'First Cell', blurb: 'One bar, one key, quarter-to-eighth feel. Get it in your ears.', prompt: 'one-bar bebop cell in a single key', motion: 'static_key', bars: 1 },
  ],
  2: [
    { label: 'Enclosure Approach', blurb: 'Chromatic enclosure around each chord tone.', prompt: 'chromatic enclosure exercise over ii-V-I', motion: 'ii_v_i_chain', bars: 2 },
    { label: 'Enclosure Sprint', blurb: 'Half-step enclosures around guide tones, faster feel.', prompt: 'half-step enclosure drill around 3rds and 7ths', motion: 'ii_v_i_chain', bars: 2 },
    { label: 'Circle of Fourths Cell', blurb: 'Same cell, new key each bar: C → F → Bb.', prompt: 'circle of fourths key movement drill', motion: 'circle_of_fourths', bars: 2 },
    { label: 'Chromatic Shift', blurb: 'Move the pattern up by half steps — train your ear for key jumps.', prompt: 'chromatic key shift exercise', motion: 'chromatic', bars: 2 },
  ],
  3: [
    { label: 'Displaced Resolution', blurb: 'Delay the target by an eighth — forward motion through rhythm.', prompt: 'rhythmic displacement exercise with delayed resolution', motion: 'ii_v_i_chain', bars: 3 },
    { label: 'Side-Slipping', blurb: 'Slip a half-step off the changes, then resolve back.', prompt: 'side-slipping exercise resolving to chord tones', motion: 'circle_of_fourths', bars: 3 },
    { label: 'Minor-Thirds Diagonal', blurb: 'Same shape climbing by minor thirds: C → Eb → Gb.', prompt: 'minor thirds diagonal shift exercise', motion: 'minor_thirds', bars: 3 },
    { label: 'Circle of Fifths Run', blurb: 'Cells moving by fifths — the cycle that never sits still.', prompt: 'circle of fifths bebop line exercise', motion: 'circle_of_fifths', bars: 3 },
  ],
  4: [
    { label: 'Four-Bar Bebop Line', blurb: 'Uninterrupted eighth-note phrasing through ii-V-I-vi.', prompt: 'four-bar bebop line with enclosures', motion: 'ii_v_i_chain', bars: 4 },
    { label: 'Altered Dominant Chain', blurb: 'Upper-structure lines over altered dominants.', prompt: 'altered dominant bebop line exercise', motion: 'circle_of_fourths', bars: 4 },
    { label: 'Triad Pairing', blurb: 'Arpeggiate chord tones in pairs — guide tones with color.', prompt: 'triad pairing exercise over ii-V-I', motion: 'ii_v_i_chain', bars: 4 },
    { label: 'Multi-Key Mental Chain', blurb: 'Silent-bar time checks across key changes.', prompt: 'multi-key mental shed chain exercise', motion: 'minor_thirds', bars: 4 },
  ],
};

const COACH_PLAN = [
  'Read the Idea & Goal — know what you\'re hunting before you play.',
  'Play the anchor score slowly with the drone — let your ears learn the shape.',
  'Hide the score. Sing the line, then play it from memory.',
  'Run the mental shed: same line across the highlighted keys, in rhythm.',
  'Rate the exercise honestly — the roadmap adapts. Then take the idea into a tune.',
];

const LongBebopShedPanel: React.FC<LongBebopShedPanelProps> = ({ transposition }) => {
  const [exercise, setExercise] = useState<BebopLineExercise | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [prompt, setPrompt] = useState('');
  const [hideScore, setHideScore] = useState(false);
  const [roadmap, setRoadmap] = useState(buildRoadmap());
  const [summary, setSummary] = useState(roadmapSummary());

  // Drill settings (user-controlled)
  const [drillKey, setDrillKey] = useState<string>('C');
  const [drillMotion, setDrillMotion] = useState<ShedMotion>('static_key');
  const [drillBars, setDrillBars] = useState<number>(1);

  // Transport state
  const [isPlaying, setIsPlaying] = useState(false);
  const [bpm, setBpm] = useState(100);
  const [clickPattern, setClickPattern] = useState<ClickPattern>('all-4');
  const [droneEnabled, setDroneEnabled] = useState(true);
  const [droneVolume, setDroneVolume] = useState(0.5);
  const [silentEveryBars, setSilentEveryBars] = useState(0);
  const [advanceKeyEveryBars, setAdvanceKeyEveryBars] = useState(0);
  const [activeKeyIndex, setActiveKeyIndex] = useState(0);
  const [activeBar, setActiveBar] = useState(0);

  // Mental shed step state
  const [autoStep, setAutoStep] = useState(false);

  // Feedback state
  const [rating, setRating] = useState<FeedbackRating | null>(null);
  const [tags, setTags] = useState<FeedbackTag[]>([]);
  const [feedbackNotes, setFeedbackNotes] = useState('');
  const [feedbackSaved, setFeedbackSaved] = useState(false);

  const audioEngineRef = useRef<ShedAudioEngine | null>(null);
  const autoStepTimerRef = useRef<number | null>(null);

  const getEngine = useCallback((): ShedAudioEngine => {
    if (!audioEngineRef.current) audioEngineRef.current = new ShedAudioEngine();
    return audioEngineRef.current;
  }, []);

  const refreshRoadmap = useCallback(() => {
    setRoadmap(buildRoadmap());
    setSummary(roadmapSummary());
  }, []);

  const directiveFor = useCallback((tier: SkillTier): AdaptationDirective => ({
    tier,
    bars: drillBars,
    motion: drillMotion,
    bpmDeltaPercent: 0,
    anchorBarsToRender: 2,
    rotateKey: false,
    reason: 'User-directed drill',
  }), [drillBars, drillMotion]);

  const generateExercise = useCallback(async (
    dir?: AdaptationDirective,
    userPrompt?: string,
    keyOverride?: string,
  ) => {
    setIsGenerating(true);
    try {
      const rm = buildRoadmap();
      const directive = dir ?? directiveFor(rm.currentTier);
      const ex = await generateAdaptiveBebopExercise({
        prompt: userPrompt,
        roadmapState: { currentTier: rm.currentTier },
        directive,
        transposition,
        keyOverride: keyOverride ?? drillKey,
      });
      setExercise(ex);
      saveExercise(ex);
      setBpm(ex.bpm);
      setActiveKeyIndex(0);
      setRating(null);
      setTags([]);
      setFeedbackNotes('');
      setFeedbackSaved(false);
      const rm2 = loadShedStorage().roadmap;
      saveRoadmap({ ...rm2, lastExerciseId: ex.id });
      refreshRoadmap();
    } finally {
      setIsGenerating(false);
    }
  }, [directiveFor, refreshRoadmap, transposition, drillKey]);

  // Initial generation on mount / transposition change.
  useEffect(() => {
    void generateExercise();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [transposition]);

  // Cleanup audio on unmount.
  useEffect(() => {
    return () => {
      audioEngineRef.current?.dispose();
      audioEngineRef.current = null;
      if (autoStepTimerRef.current) window.clearInterval(autoStepTimerRef.current);
    };
  }, []);

  const anchorScore = useMemo(
    () => (exercise ? buildMentalShedScore(exercise, transposition) : null),
    [exercise, transposition],
  );

  const activeKey = exercise?.mentalKeys[Math.min(activeKeyIndex, (exercise?.mentalKeys.length ?? 1) - 1)] ?? exercise?.startingKeyConcert ?? 'C';

  const audioConfig: ShedAudioConfig | null = useMemo(() => {
    if (!exercise) return null;
    return {
      bpm,
      clickPattern,
      droneRootConcert: activeKey,
      droneEnabled,
      droneVolume,
      silentEveryBars,
      advanceKeyEveryBars,
    };
  }, [exercise, bpm, clickPattern, activeKey, droneEnabled, droneVolume, silentEveryBars, advanceKeyEveryBars]);

  const handlePlay = useCallback(() => {
    if (!audioConfig) return;
    const engine = getEngine();
    engine.setKeyStepSizeBars(advanceKeyEveryBars > 0 ? advanceKeyEveryBars : exercise!.bars);
    engine.start(audioConfig, {
      onBar: (bar) => setActiveBar(bar % Math.max(1, exercise?.bars ?? 1)),
      onKeyStep: (idx) => setActiveKeyIndex(idx),
    });
    setIsPlaying(true);
  }, [audioConfig, getEngine, exercise, advanceKeyEveryBars]);

  const handleStop = useCallback(() => {
    audioEngineRef.current?.stop();
    setIsPlaying(false);
    setActiveBar(0);
  }, []);

  // Live-update engine config while playing (drift-free BPM).
  useEffect(() => {
    if (isPlaying && audioEngineRef.current) {
      audioEngineRef.current.updateConfig({
        bpm,
        clickPattern,
        droneEnabled,
        droneVolume,
        silentEveryBars,
        droneRootConcert: activeKey,
      });
      audioEngineRef.current.setKeyStepSizeBars(advanceKeyEveryBars > 0 ? advanceKeyEveryBars : exercise?.bars ?? 4);
    }
  }, [isPlaying, bpm, clickPattern, droneEnabled, droneVolume, silentEveryBars, advanceKeyEveryBars, activeKey, exercise]);

  // Auto-step through mental keys.
  useEffect(() => {
    if (autoStepTimerRef.current) {
      window.clearInterval(autoStepTimerRef.current);
      autoStepTimerRef.current = null;
    }
    if (autoStep && exercise && exercise.mentalKeys.length > 1) {
      autoStepTimerRef.current = window.setInterval(() => {
        setActiveKeyIndex(i => (i + 1) % exercise.mentalKeys.length);
      }, 8000);
    }
    return () => {
      if (autoStepTimerRef.current) window.clearInterval(autoStepTimerRef.current);
    };
  }, [autoStep, exercise]);

  const handleFeedback = useCallback(async (r: FeedbackRating) => {
    if (!exercise || feedbackSaved) return;
    setRating(r);
    setFeedbackSaved(true);

    recordAttempt({
      id: `att-${Date.now()}`,
      exerciseId: exercise.id,
      exerciseTitle: exercise.title,
      tier: exercise.tier,
      rating: r,
      bpm,
      transposition,
      tags,
      notes: feedbackNotes || undefined,
      timestamp: Date.now(),
    });

    applyRatingToRoadmap(r, exercise.tier);
    refreshRoadmap();

    const directive = deriveAdaptationDirective(exercise, r);
    await generateExercise(directive);
  }, [exercise, feedbackSaved, bpm, transposition, tags, feedbackNotes, refreshRoadmap, generateExercise]);

  const toggleTag = useCallback((tag: FeedbackTag) => {
    setTags(prev => prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]);
  }, []);

  const handleManualGenerate = useCallback(() => {
    void generateExercise(undefined, prompt || undefined);
  }, [generateExercise, prompt]);

  const handleSuggestion = useCallback((s: ShedSuggestion, tier: SkillTier) => {
    const directive: AdaptationDirective = {
      tier,
      bars: s.bars ?? drillBars,
      motion: s.motion ?? drillMotion,
      bpmDeltaPercent: 0,
      anchorBarsToRender: 2,
      rotateKey: false,
      reason: 'Suggested drill',
    };
    if (s.motion) setDrillMotion(s.motion);
    if (s.bars) setDrillBars(s.bars);
    setPrompt(s.prompt);
    void generateExercise(directive, s.prompt);
  }, [drillBars, drillMotion, generateExercise]);

  const handleTierSelect = useCallback((tier: SkillTier) => {
    const rm = buildRoadmap();
    saveRoadmap({ ...rm, currentTier: tier, updatedAt: Date.now() });
    refreshRoadmap();
    const bars = tier === 1 ? 1 : tier === 2 ? 2 : tier === 3 ? 3 : 4;
    const motion: ShedMotion = tier === 1 ? 'static_key' : 'circle_of_fourths';
    setDrillBars(bars);
    setDrillMotion(motion);
    void generateExercise({
      tier,
      bars,
      motion,
      bpmDeltaPercent: 0,
      anchorBarsToRender: 2,
      rotateKey: false,
      reason: 'Tier selection',
    });
  }, [generateExercise, refreshRoadmap]);

  const handleTakeToTune = useCallback(() => {
    const nav = (window as unknown as { setActiveMode?: (m: string) => void }).setActiveMode;
    if (nav) nav('PRACTICE');
  }, []);

  const showGuideTonePrimer = useMemo(() => {
    if (!exercise) return false;
    const text = `${exercise.idea} ${exercise.goal} ${exercise.title}`.toLowerCase();
    return exercise.motion === 'ii_v_i_chain' || exercise.tier <= 2 || text.includes('guide') || text.includes('3rd') || text.includes('7th');
  }, [exercise]);

  if (!exercise) {
    return (
      <div className="p-8 text-center text-slate-400 font-realbook">
        {isGenerating ? 'Building your first shed…' : 'No exercise yet.'}
      </div>
    );
  }

  const tier = exercise.tier;

  return (
    <div className="p-4 lg:p-8 max-w-5xl mx-auto space-y-8">
      {/* Coach's game plan */}
      <section className="bg-[#0f172a] border border-slate-800 rounded-[2rem] p-8 shadow-2xl">
        <div className="flex items-center gap-4 mb-6">
          <div className="w-12 h-12 rounded-2xl bg-sky-500/10 border border-sky-500/20 flex items-center justify-center text-sky-400">
            <i className="fas fa-graduation-cap"></i>
          </div>
          <div>
            <h2 className="text-3xl font-jazz text-white leading-none">The Coach's Game Plan</h2>
            <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.25em] mt-1">how a great teacher would run this shed</p>
          </div>
        </div>
        <ol className="space-y-3">
          {COACH_PLAN.map((step, i) => (
            <li key={i} className="flex gap-4 items-start">
              <span className="w-7 h-7 rounded-full bg-sky-500/10 border border-sky-400/20 text-sky-400 font-jazz text-lg flex items-center justify-center shrink-0">{i + 1}</span>
              <span className="text-slate-300 font-realbook text-lg leading-relaxed pt-0.5">{step}</span>
            </li>
          ))}
        </ol>
      </section>

      {/* Roadmap stepper */}
      <section className="bg-[#0f172a] border border-slate-800 rounded-[2rem] p-8 shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-2xl font-jazz text-sky-400">Progressive Long-Bebop Roadmap</h3>
          <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">
            {summary.completedCount}/{summary.totalCount} checkpoints · readiness {summary.readiness}%
          </span>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
          {([1, 2, 3, 4] as SkillTier[]).map(t => (
            <button
              key={t}
              onClick={() => handleTierSelect(t)}
              className={`p-4 rounded-2xl text-left transition-all border border-transparent ${
                t === roadmap.currentTier
                  ? 'bg-sky-500/10 text-sky-400 border-sky-400/20'
                  : 'bg-slate-900/60 text-slate-300 hover:bg-slate-800/60'
              }`}
            >
              <div className="text-[9px] font-black uppercase tracking-[0.2em] opacity-70">Tier {t}</div>
              <div className="text-sm font-jazz text-lg leading-tight">{TIER_LABELS[t].split('—')[0].trim()}</div>
              {t === roadmap.currentTier && <div className="text-[9px] mt-1 text-sky-400/70 font-black uppercase tracking-widest">current focus</div>}
            </button>
          ))}
        </div>
        {summary.nextMilestone && (
          <p className="text-sm text-slate-500 mt-4 font-realbook">Next checkpoint: <span className="text-sky-400">{summary.nextMilestone}</span></p>
        )}
        <div className="mt-4 space-y-2">
          {roadmap.milestones.filter(m => m.tier === roadmap.currentTier).map(m => (
            <div key={m.id} className="flex items-center gap-3 text-sm">
              <span className={m.completed ? 'text-emerald-400' : 'text-slate-600'}>{m.completed ? '✓' : '○'}</span>
              <span className={m.completed ? 'text-slate-600 line-through' : 'text-slate-300 font-realbook'}>{m.label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Suggested sheds — all ideas unlocked, grouped by tier */}
      <section className="bg-[#0f172a] border border-slate-800 rounded-[2rem] p-8 shadow-2xl">
        <h3 className="text-2xl font-jazz text-sky-400 mb-1">Pick Your Shed — Idea Lab</h3>
        <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-5">every drill is unlocked — tap any idea to load it, regardless of tier</p>
        <div className="space-y-6">
          {([1, 2, 3, 4] as SkillTier[]).map(t => (
            <div key={t}>
              <div className="text-[10px] font-black text-slate-500 uppercase tracking-[0.25em] mb-2">Tier {t} · {TIER_LABELS[t]}</div>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {SUGGESTIONS[t].map((s, i) => (
                  <button
                    key={i}
                    onClick={() => handleSuggestion(s, t)}
                    disabled={isGenerating}
                    className="text-left bg-black/40 border border-slate-800 hover:border-sky-400/40 hover:bg-sky-500/5 rounded-2xl p-5 transition-all disabled:opacity-50"
                  >
                    <div className="text-[10px] font-black text-sky-400 uppercase tracking-[0.2em] mb-1">{s.label}</div>
                    <div className="text-sm text-slate-400 font-realbook leading-snug">{s.blurb}</div>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Drill settings */}
      <section className="bg-[#0f172a] border border-slate-800 rounded-[2rem] p-6 shadow-xl space-y-4">
        <h3 className="text-xl font-jazz text-white">Drill Settings</h3>
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest w-14">Key</span>
          {KEY_OPTIONS.map(k => (
            <button
              key={k}
              onClick={() => setDrillKey(k)}
              className={`px-3 py-1.5 rounded-full text-sm font-jazz text-lg transition-colors ${
                drillKey === k ? 'bg-amber-400 text-black' : 'bg-slate-900 text-slate-300 border border-slate-800 hover:bg-slate-800'
              }`}
            >
              {k}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest w-14">Motion</span>
          <select
            value={drillMotion}
            onChange={e => setDrillMotion(e.target.value as ShedMotion)}
            className="bg-black/40 border border-slate-800 rounded-xl px-3 py-2 text-xs font-black uppercase tracking-widest text-slate-300"
          >
            {(Object.keys(MOTION_LABELS) as ShedMotion[]).map(m => (
              <option key={m} value={m}>{MOTION_LABELS[m]}</option>
            ))}
          </select>
          <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-4">Bars</span>
          <select
            value={drillBars}
            onChange={e => setDrillBars(Number(e.target.value))}
            className="bg-black/40 border border-slate-800 rounded-xl px-3 py-2 text-xs font-black uppercase tracking-widest text-slate-300"
          >
            {[1, 2, 3, 4].map(n => <option key={n} value={n}>{n} bar{n > 1 ? 's' : ''}</option>)}
          </select>
          <button
            onClick={handleManualGenerate}
            disabled={isGenerating}
            className="ml-auto px-5 py-2.5 bg-sky-500 text-black font-jazz text-lg rounded-2xl hover:bg-sky-400 disabled:opacity-50 transition-colors shadow-lg shadow-sky-500/10"
          >
            {isGenerating ? 'Generating…' : 'Rebuild Drill'}
          </button>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 pt-1">
          <input
            type="text"
            value={prompt}
            onChange={e => setPrompt(e.target.value)}
            placeholder="Or describe your own idea (e.g. 'enclosures over Rhythm changes')"
            className="flex-1 bg-black/40 border border-slate-800 rounded-2xl px-5 py-3 text-slate-200 placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-sky-500/50 font-realbook"
          />
        </div>
      </section>

      {/* Exercise card */}
      <section className="bg-[#0f172a] border border-slate-800 rounded-[2rem] p-8 space-y-6 shadow-2xl">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="text-[10px] font-black text-slate-500 uppercase tracking-[0.25em]">Tier {tier} · {exercise.bars} bar{exercise.bars > 1 ? 's' : ''} · {exercise.bpm} BPM · {MOTION_LABELS[exercise.motion]}</div>
            <h3 className="text-4xl font-jazz text-white mt-1">{exercise.title}</h3>
            <div className="text-[10px] font-black text-slate-600 mt-1 uppercase tracking-widest">source: {exercise.source} · key {exercise.startingKeyConcert} · {transposition}</div>
          </div>
          <button
            onClick={() => setHideScore(h => !h)}
            className="px-4 py-2 text-xs font-black uppercase tracking-widest bg-slate-900 hover:bg-slate-800 border border-slate-800 text-sky-400 rounded-xl transition-colors"
          >
            {hideScore ? 'Show Score' : 'Hide Score'}
          </button>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <div className="bg-black/40 border border-slate-900 rounded-2xl p-5">
            <h4 className="text-[10px] font-black text-sky-400 uppercase tracking-[0.25em] mb-2">The Idea</h4>
            <p className="text-slate-300 font-realbook text-lg leading-relaxed">{exercise.idea}</p>
          </div>
          <div className="bg-black/40 border border-slate-900 rounded-2xl p-5">
            <h4 className="text-[10px] font-black text-sky-400 uppercase tracking-[0.25em] mb-2">The Goal</h4>
            <p className="text-slate-300 font-realbook text-lg leading-relaxed">{exercise.goal}</p>
          </div>
        </div>

        {/* Guide-tone primer */}
        {showGuideTonePrimer && (
          <div className="bg-amber-500/5 border border-amber-400/20 rounded-2xl p-5">
            <h4 className="text-[10px] font-black text-amber-400 uppercase tracking-[0.25em] mb-3"><i className="fas fa-lightbulb mr-2"></i>Guide-Tone Primer</h4>
            <ol className="list-decimal list-inside text-sm text-slate-300 font-realbook space-y-1.5">
              <li>Find the <strong className="text-amber-300">3rd and 7th</strong> of each chord — these are the guide tones, the skeleton every line hangs on.</li>
              <li>Play <em>only</em> those two notes per chord, in rhythm, until the half-step resolutions feel automatic.</li>
              <li>Watch the voice leading: the dominant 7th falls a half step to the tonic 3rd. That resolution is the sound of jazz.</li>
              <li>Once the skeleton is solid, add approach notes and enclosures around it — never lose the guide tones inside.</li>
              <li>Finally, take the same idea into a real tune — your teacher would have you play it over a ii-V-I in a song next.</li>
            </ol>
          </div>
        )}

        {!hideScore && anchorScore && (
          <div>
            <h4 className="text-[10px] font-black text-sky-400 uppercase tracking-[0.25em] mb-3">Anchor Score ({transposition})</h4>
            <ExerciseNotation score={anchorScore} />
            <div className="flex flex-wrap gap-2 mt-3">
              {exercise.chordsConcert.slice(0, exercise.bars).map((c, i) => (
                <span key={i} className="text-xs font-jazz bg-slate-900 border border-slate-800 px-3 py-1 rounded-full text-sky-300">{c} <span className="text-slate-500">({transposition})</span></span>
              ))}
            </div>
          </div>
        )}

        {/* Mental shed instructions */}
        <div className="bg-black/40 border border-slate-900 rounded-2xl p-5">
          <h4 className="text-[10px] font-black text-sky-400 uppercase tracking-[0.25em] mb-3">Mental Shed — {MOTION_LABELS[exercise.motion]}</h4>
          <ul className="list-disc list-inside text-sm text-slate-400 font-realbook space-y-1 mb-4">
            {exercise.mentalInstructions.map((ins, i) => <li key={i}>{ins}</li>)}
          </ul>
          <div className="flex flex-wrap items-center gap-2">
            {exercise.mentalKeys.map((k, i) => (
              <button
                key={i}
                onClick={() => setActiveKeyIndex(i)}
                className={`px-4 py-1.5 rounded-full text-sm font-jazz text-lg tracking-wide transition-colors ${
                  i === activeKeyIndex ? 'bg-amber-400 text-black shadow-lg shadow-amber-400/20' : 'bg-slate-900 text-slate-300 border border-slate-800 hover:bg-slate-800'
                }`}
              >
                {k}
              </button>
            ))}
            <button
              onClick={() => setAutoStep(a => !a)}
              className={`px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-widest transition-colors ${autoStep ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-400/30' : 'bg-slate-900 text-slate-400 border border-slate-800'}`}
            >
              {autoStep ? 'Auto-step: ON' : 'Auto-step: OFF'}
            </button>
            <span className="text-[10px] font-black text-slate-600 uppercase tracking-widest">active key: {activeKey} (concert drone root)</span>
          </div>
        </div>

        <button
          onClick={handleTakeToTune}
          className="w-full py-4 bg-violet-500/20 text-violet-300 border border-violet-400/30 hover:bg-violet-500/30 rounded-2xl font-jazz text-xl tracking-wide transition-all"
        >
          <i className="fas fa-music mr-2"></i>Take This Idea Into a Tune →
        </button>
      </section>

      {/* Transport */}
      <section className="bg-[#0f172a] border border-slate-800 rounded-[2rem] p-6 shadow-xl">
        <div className="flex flex-wrap items-center gap-4">
          <button
            onClick={isPlaying ? handleStop : handlePlay}
            className={`px-6 py-3 rounded-2xl font-jazz text-xl tracking-wide transition-all ${isPlaying ? 'bg-red-500/20 text-red-400 border border-red-400/30 hover:bg-red-500/30' : 'bg-emerald-500/20 text-emerald-400 border border-emerald-400/30 hover:bg-emerald-500/30'}`}
          >
            {isPlaying ? '■ Stop' : '▶ Play'}
          </button>
          <label className="flex items-center gap-3 text-xs font-black text-slate-400 uppercase tracking-widest">
            BPM
            <input
              type="range" min={50} max={240} value={bpm}
              onChange={e => setBpm(Number(e.target.value))}
              className="w-32 accent-sky-500"
            />
            <span className="w-10 font-jazz text-sky-400 text-lg">{bpm}</span>
          </label>
          <select
            value={clickPattern}
            onChange={e => setClickPattern(e.target.value as ClickPattern)}
            className="bg-black/40 border border-slate-800 rounded-xl px-3 py-2 text-xs font-black uppercase tracking-widest text-slate-300"
          >
            <option value="all-4">Click: all 4</option>
            <option value="2-and-4">Click: 2 &amp; 4</option>
            <option value="off">Click: off</option>
          </select>
          <label className="flex items-center gap-2 text-xs font-black text-slate-400 uppercase tracking-widest">
            <input type="checkbox" checked={droneEnabled} onChange={e => setDroneEnabled(e.target.checked)} className="accent-sky-500" />
            Drone
          </label>
          {droneEnabled && (
            <input
              type="range" min={0} max={100} value={Math.round(droneVolume * 100)}
              onChange={e => setDroneVolume(Number(e.target.value) / 100)}
              className="w-20 accent-sky-500"
              title="Drone volume"
            />
          )}
          <label className="flex items-center gap-2 text-xs font-black text-slate-400 uppercase tracking-widest" title="Mute click every N bars">
            Silent bars
            <select
              value={silentEveryBars}
              onChange={e => setSilentEveryBars(Number(e.target.value))}
              className="bg-black/40 border border-slate-800 rounded-xl px-3 py-2 text-xs font-black uppercase tracking-widest text-slate-300"
            >
              {[0, 4, 8].map(n => <option key={n} value={n}>{n === 0 ? 'off' : `every ${n}`}</option>)}
            </select>
          </label>
          <label className="flex items-center gap-2 text-xs font-black text-slate-400 uppercase tracking-widest" title="Advance key/drone every N bars">
            Key step
            <select
              value={advanceKeyEveryBars}
              onChange={e => setAdvanceKeyEveryBars(Number(e.target.value))}
              className="bg-black/40 border border-slate-800 rounded-xl px-3 py-2 text-xs font-black uppercase tracking-widest text-slate-300"
            >
              {[0, 1, 2, 4].map(n => <option key={n} value={n}>{n === 0 ? 'manual' : `every ${n} bars`}</option>)}
            </select>
          </label>
          {isPlaying && (
            <span className="text-[10px] font-black text-sky-400/70 uppercase tracking-widest font-mono">
              bar {activeBar + 1}/{exercise.bars} · key {activeKey}
            </span>
          )}
        </div>
      </section>

      {/* Feedback */}
      <section className="bg-[#0f172a] border border-slate-800 rounded-[2rem] p-8 shadow-2xl space-y-5">
        <div>
          <h3 className="text-2xl font-jazz text-sky-400">How did that feel?</h3>
          <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mt-1">your rating steers the roadmap — too hard simplifies, too easy advances you</p>
        </div>
        <div className="flex flex-wrap gap-3">
          {([
            ['too_advanced', 'Too Advanced', 'bg-red-500/20 text-red-400 border-red-400/30 hover:bg-red-500/30'],
            ['achievable', 'Achievable', 'bg-emerald-500/20 text-emerald-400 border-emerald-400/30 hover:bg-emerald-500/30'],
            ['too_easy', 'Too Easy', 'bg-amber-500/20 text-amber-400 border-amber-400/30 hover:bg-amber-500/30'],
          ] as [FeedbackRating, string, string][]).map(([r, label, cls]) => (
            <button
              key={r}
              onClick={() => void handleFeedback(r)}
              disabled={feedbackSaved}
              className={`px-6 py-3 rounded-2xl font-jazz text-lg tracking-wide border transition-all disabled:opacity-50 ${cls} ${rating === r ? 'ring-2 ring-white/40' : ''}`}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2 items-center">
          {FEEDBACK_TAGS.map(tag => (
            <button
              key={tag}
              onClick={() => toggleTag(tag)}
              className={`px-3 py-1.5 text-[10px] font-black uppercase tracking-widest rounded-full border transition-colors ${
                tags.includes(tag) ? 'bg-sky-500/20 border-sky-400/40 text-sky-300' : 'bg-black/40 border-slate-800 text-slate-500 hover:text-slate-300'
              }`}
            >
              {tag.replace(/_/g, ' ')}
            </button>
          ))}
          <input
            type="text"
            value={feedbackNotes}
            onChange={e => setFeedbackNotes(e.target.value)}
            placeholder="Optional note…"
            className="flex-1 min-w-[180px] bg-black/40 border border-slate-800 rounded-xl px-4 py-2 text-sm text-slate-200 placeholder:text-slate-600 font-realbook"
          />
        </div>
        {feedbackSaved && (
          <p className="text-sm text-emerald-400 font-realbook">Feedback saved locally — next exercise queued.</p>
        )}
      </section>
    </div>
  );
};

export default LongBebopShedPanel;
