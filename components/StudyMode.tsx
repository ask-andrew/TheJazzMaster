
import React, { useState, useEffect, useMemo } from 'react';
import { Tune, Transposition, Chord } from '../types.ts';
import { transposeChord, chunkArray, formatMusical, getRequiredScales, getScaleNotes, ScaleRequirement, getVoiceLeadChallenge, VoiceLeadChallenge } from '../musicUtils.ts';
import { SCALE_DATA, SCALE_DEGREES } from '../constants.ts';

interface StudyModeProps {
  tunes: Tune[];
  transposition: Transposition;
  selectedTuneId?: string;
  onTuneSelect: (id: string) => void;
}

type QuizType = 'SPEED_SHED' | 'DNA_MATRIX' | 'CHUNKS' | 'FORM' | 'VOICE_LEADING_SWING';

// Helper for chromatic sorting
const CHROMATIC_ORDER = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const sortNotes = (noteList: string[]) => {
  return [...noteList].sort((a, b) => CHROMATIC_ORDER.indexOf(a) - CHROMATIC_ORDER.indexOf(b));
};

const VoiceLeadingSwingGame: React.FC<{ tune: Tune, transposition: Transposition }> = ({ tune, transposition }) => {
  const allChords = useMemo(() => tune.sections.flatMap(s => s.chords), [tune]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [challenge, setChallenge] = useState<VoiceLeadChallenge | null>(null);
  const [streak, setStreak] = useState(0);
  const [status, setStatus] = useState<'IDLE' | 'CORRECT' | 'WRONG'>('IDLE');
  const [selectedNote, setSelectedNote] = useState<string | null>(null);
  const [isSliding, setIsSliding] = useState(false);

  useEffect(() => {
    if (allChords.length < 2) return;
    const nextIndex = (currentIndex + 1) % allChords.length;
    const m1 = Math.floor(currentIndex / 1) + 1;
    const m2 = Math.floor(nextIndex / 1) + 1;
    
    setChallenge(getVoiceLeadChallenge(allChords[currentIndex].symbol, allChords[nextIndex].symbol, m1, m2));
    setStatus('IDLE');
    setSelectedNote(null);
  }, [currentIndex, allChords]);

  const handleGuess = (note: string) => {
    if (status !== 'IDLE' || !challenge || isSliding) return;
    setSelectedNote(note);
    if (note === challenge.targetTone.note) {
      setStatus('CORRECT');
      setStreak(s => s + 1);
      setTimeout(() => {
        setIsSliding(true);
        setTimeout(() => {
          setCurrentIndex(prev => (prev + 1) % allChords.length);
          setIsSliding(false);
        }, 1500);
      }, 1500);
    } else {
      setStatus('WRONG');
      setStreak(0);
      setTimeout(() => setStatus('IDLE'), 1000);
    }
  };

  if (!challenge) return null;

  const isUp = challenge.direction === 'UP';
  const directionColor = isUp ? 'text-blue-400' : 'text-orange-400';
  const directionBg = isUp ? 'bg-blue-500/10' : 'bg-orange-500/10';
  const directionBorder = isUp ? 'border-blue-500/30' : 'border-orange-500/30';
  const directionGlow = isUp ? 'shadow-[0_0_40px_rgba(59,130,246,0.3)]' : 'shadow-[0_0_40px_rgba(249,115,22,0.3)]';
  const directionIcon = isUp ? 'fa-arrow-up-right' : 'fa-arrow-down-right';
  
  // Chromatically sorted options for the "Notation Stack"
  const sortedOptions = sortNotes(challenge.options);

  return (
    <div className="bg-[#0f172a] rounded-[3rem] p-8 md:p-12 border-2 border-slate-800 animate-in fade-in duration-500 shadow-2xl overflow-hidden relative min-h-[700px]">
      <div className="flex justify-between items-center mb-16">
        <div className="text-left">
          <h3 className="text-4xl font-jazz text-white leading-none tracking-tight">Swinging on Voice Leading</h3>
          <p className="text-slate-500 font-realbook text-sm mt-2">Smooth melodic resolutions across the changes.</p>
        </div>
        <div className="flex gap-4 items-center">
            <div className={`flex items-center gap-3 px-6 py-2.5 rounded-full border transition-colors duration-1000 ${directionBg} ${directionBorder} ${directionColor}`}>
                <i className={`fas ${directionIcon} text-lg animate-bounce`}></i>
                <span className="text-[11px] font-black uppercase tracking-[0.2em]">{challenge.direction} RESOLUTION</span>
            </div>
            <div className="bg-emerald-500/10 px-6 py-2.5 rounded-full border border-emerald-500/20 shadow-inner">
               <span className="text-sm font-black text-emerald-400 uppercase tracking-widest font-jazz">Swing Streak: {streak}</span>
            </div>
        </div>
      </div>

      {/* Main Game Arena */}
      <div className={`flex flex-col lg:flex-row items-center justify-center gap-12 lg:gap-16 transition-all duration-[1500ms] ease-in-out ${isSliding ? '-translate-x-[600px] opacity-0 blur-md' : 'translate-x-0 opacity-100'}`}>
        
        {/* Chord A (Origin) */}
        <div className={`p-8 rounded-[2.5rem] border-2 transition-all duration-1000 w-64 text-center relative ${status === 'CORRECT' ? 'border-emerald-500/50 bg-emerald-500/5' : 'border-slate-800 bg-black/40'}`}>
          <span className="absolute top-5 right-7 text-[9px] font-black text-slate-600 bg-slate-900 px-2 py-0.5 rounded border border-white/5">m.{challenge.measureA}</span>
          <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest block mb-4">Origin</span>
          <div className="text-5xl font-realbook font-bold text-white mb-6">{formatMusical(transposeChord(challenge.chordA, transposition))}</div>
          <div className="flex flex-col items-center gap-2">
            <div className={`w-12 h-12 rounded-full flex items-center justify-center border-2 transition-all duration-700 ${challenge.sourceTone.type === '3rd' ? 'border-sky-400 bg-sky-400/20 text-sky-400 shadow-[0_0_15px_rgba(14,165,233,0.3)]' : 'border-purple-400 bg-purple-400/20 text-purple-400 shadow-[0_0_15px_rgba(168,85,247,0.3)]'}`}>
               <span className="text-[10px] font-black">{challenge.sourceTone.type === '3rd' ? '3rd' : '7th'}</span>
            </div>
            <span className="text-xl font-bold text-white mt-1">{formatMusical(challenge.sourceTone.note)}</span>
          </div>
        </div>

        {/* Dynamic Directional Connection */}
        <div className="hidden lg:flex flex-col items-center justify-center relative w-32">
           <div className={`absolute top-1/2 left-0 right-0 h-[3px] transition-all duration-[1200ms] ease-out rounded-full ${status === 'CORRECT' ? (isUp ? 'bg-blue-400 shadow-[0_0_30px_rgba(59,130,246,1)]' : 'bg-orange-400 shadow-[0_0_30px_rgba(249,115,22,1)]') : 'bg-slate-800'}`}></div>
           <i className={`fas ${directionIcon} transition-all duration-[1200ms] text-3xl z-10 ${status === 'CORRECT' ? `${directionColor} scale-125` : 'text-slate-800 scale-100'}`}></i>
        </div>

        {/* Target Assembly: Chord B + Notation Options */}
        <div className="flex flex-col md:flex-row items-center gap-8">
          {/* Chord B (Target Card) */}
          <div className={`p-8 rounded-[2.5rem] border-2 transition-all duration-1000 w-64 text-center relative ${status === 'CORRECT' ? `border-sky-500 bg-sky-500/5 ${directionGlow}` : 'border-slate-800 bg-black/40'}`}>
            <span className="absolute top-5 right-7 text-[9px] font-black text-slate-600 bg-slate-900 px-2 py-0.5 rounded border border-white/5">m.{challenge.measureB}</span>
            <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest block mb-4">Target</span>
            <div className="text-5xl font-realbook font-bold text-white mb-6">{formatMusical(transposeChord(challenge.chordB, transposition))}</div>
            <div className="h-16 flex items-center justify-center">
              {status === 'CORRECT' ? (
                 <div className="flex flex-col items-center animate-in zoom-in slide-in-from-top-4 duration-1000">
                    <div className={`w-12 h-12 rounded-full border-2 text-white flex items-center justify-center shadow-lg ${challenge.targetTone.type === '3rd' ? 'border-sky-400 bg-sky-400/40 shadow-sky-500/20' : 'border-purple-400 bg-purple-400/40 shadow-purple-500/20'}`}>
                      <span className="text-[10px] font-black">{challenge.targetTone.type === '3rd' ? '3rd' : '7th'}</span>
                    </div>
                    <span className="text-xl font-bold text-white mt-2">{formatMusical(challenge.targetTone.note)}</span>
                 </div>
              ) : (
                <div className={`w-14 h-14 rounded-full border-4 border-dashed animate-pulse transition-colors duration-1000 ${isUp ? 'border-blue-500/30' : 'border-orange-500/30'}`}></div>
              )}
            </div>
          </div>

          {/* Notation Staff Options */}
          <div className="relative p-6 bg-black/30 border border-slate-800 rounded-3xl min-w-[160px] group shadow-inner">
             {/* Staff Lines */}
             <div className="absolute inset-x-6 top-12 bottom-12 flex flex-col justify-between opacity-10 pointer-events-none">
                {[1,2,3,4,5].map(l => <div key={l} className="h-[1px] bg-white w-full"></div>)}
             </div>
             
             <div className="relative z-10 flex flex-col gap-3">
                <span className="text-[8px] font-black text-slate-600 uppercase tracking-widest text-center mb-2">Select Pitch</span>
                {sortedOptions.map((opt, i) => {
                   const isSelected = selectedNote === opt;
                   let btnClass = "bg-slate-900 border-slate-700 text-slate-400 hover:border-slate-500 hover:text-white";
                   if (isSelected && status === 'CORRECT') btnClass = `${isUp ? 'bg-blue-600 border-blue-400 shadow-blue-500/30' : 'bg-orange-600 border-orange-400 shadow-orange-500/30'} text-white scale-105 z-20`;
                   if (isSelected && status === 'WRONG') btnClass = "bg-rose-500 border-rose-400 text-white animate-shake";

                   return (
                     <button
                       key={i}
                       onClick={() => handleGuess(opt)}
                       disabled={status === 'CORRECT'}
                       className={`w-full py-4 px-6 rounded-2xl font-jazz text-2xl border-2 transition-all duration-300 relative ${btnClass} disabled:opacity-50`}
                     >
                       {formatMusical(opt)}
                     </button>
                   );
                })}
             </div>
          </div>
        </div>
      </div>

      {/* Instructional Message */}
      <div className="max-w-xl mx-auto mt-16 text-center animate-in slide-in-from-bottom-2 duration-700">
        <div className="inline-flex items-center gap-4 text-slate-500 font-realbook text-xl italic bg-black/20 px-8 py-3 rounded-2xl border border-white/5">
           <span>The {challenge.sourceTone.type} of {formatMusical(transposeChord(challenge.chordA, transposition))} resolves {challenge.direction.toLowerCase()} to...</span>
        </div>
      </div>

      {status === 'CORRECT' && (
        <div className="absolute inset-0 pointer-events-none flex items-center justify-center z-50">
           <div className={`text-8xl font-jazz ${directionColor} animate-[ping_3s_infinite] opacity-10 uppercase tracking-[0.5em]`}>Resolution</div>
        </div>
      )}
    </div>
  );
};

const ScaleDNAMatrix: React.FC<{ tune?: Tune }> = ({ tune }) => {
  const [activeFilter, setActiveFilter] = useState<string>('All');
  const [highlightMode, setHighlightMode] = useState(true);
  const [showRealNotes, setShowRealNotes] = useState(false);
  
  const requiredScales = useMemo(() => tune ? getRequiredScales(tune) : new Map<string, ScaleRequirement>(), [tune]);

  const allTags = useMemo(() => {
    const tags = new Set<string>(['All']);
    SCALE_DEGREES.forEach(s => s.tags?.forEach(t => tags.add(t)));
    return Array.from(tags).sort();
  }, []);

  const filteredScales = useMemo(() => {
    let list = SCALE_DEGREES;
    if (activeFilter !== 'All') list = list.filter(s => s.tags?.includes(activeFilter));
    return list;
  }, [activeFilter]);

  const defaultRootForNotes = 'C';

  return (
    <div className="bg-[#0f172a] rounded-[3rem] p-8 md:p-12 border-2 border-slate-800 animate-in fade-in duration-500 shadow-2xl">
      <div className="flex flex-col gap-6">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-8 gap-6">
           <div>
              <h3 className="text-3xl font-jazz text-white leading-none">The Scale DNA Matrix</h3>
              <p className="text-slate-500 font-realbook text-sm mt-2">
                {tune ? `Highlighting DNA required for "${tune.title}"` : 'Filter by harmonic context to see structural differences.'}
              </p>
           </div>
           
           <div className="flex flex-wrap gap-6 items-center">
             <div className="flex gap-4">
                <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-rose-500 shadow-[0_0_10px_rgba(244,63,94,0.4)]"></div>
                    <span className="text-[9px] font-black uppercase tracking-widest text-slate-500">Accidental (♭)</span>
                </div>
                <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-slate-700"></div>
                    <span className="text-[9px] font-black uppercase tracking-widest text-slate-500">Natural</span>
                </div>
                <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.4)]"></div>
                    <span className="text-[9px] font-black uppercase tracking-widest text-slate-500">Accidental (♯)</span>
                </div>
             </div>

             {tune && (
               <button 
                 onClick={() => setHighlightMode(!highlightMode)}
                 className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest border transition-all ${highlightMode ? 'bg-sky-500 border-sky-400 text-black' : 'bg-slate-900 border-slate-700 text-slate-500'}`}
               >
                 {highlightMode ? 'Focus: Repertoire' : 'Show All'}
               </button>
             )}
             <button
               onClick={() => setShowRealNotes(!showRealNotes)}
               className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest border transition-all ${showRealNotes ? 'bg-indigo-500 border-indigo-400 text-white' : 'bg-slate-900 border-slate-700 text-slate-500 hover:text-white'}`}
             >
               {showRealNotes ? 'Show Degrees' : 'Show Notes'}
             </button>
           </div>
        </div>

        <div className="flex flex-wrap gap-2 mb-8 bg-black/30 p-4 rounded-2xl border border-slate-800 shadow-inner">
          {allTags.map(tag => (
            <button
              key={tag}
              onClick={() => setActiveFilter(tag)}
              className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest whitespace-nowrap border-2 transition-all ${
                activeFilter === tag 
                  ? 'bg-sky-500/20 border-sky-400 text-sky-400 shadow-[0_0_20px_rgba(14,165,233,0.2)]' 
                  : 'bg-slate-900/40 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200'
              }`}
            >
              {tag}
            </button>
          ))}
        </div>

        <div className="overflow-x-auto pb-4">
          <div className="min-w-[1200px]">
            <div className="grid grid-cols-[280px_repeat(8,1fr)_180px] gap-4 text-center font-black uppercase tracking-widest text-slate-600 text-[9px] pb-4 border-b border-slate-800">
              <div className="text-left">Scale Identity</div>
              <div>1</div>
              <div>2</div>
              <div>3</div>
              <div>4</div>
              <div>5</div>
              <div>6</div>
              <div>7</div>
              <div className="text-amber-400">8 (PT)</div>
              <div className="text-right">Shed Tip / Form</div>
            </div>

            <div className="space-y-3 mt-4">
              {filteredScales.map((scale, i) => {
                const scaleRequirement = requiredScales.get(scale.name);
                const isRequired = !!scaleRequirement;
                const tipText = scaleRequirement?.tip;
                const scaleNotes = showRealNotes ? getScaleNotes(defaultRootForNotes, scale.degrees) : [];
                const opacity = (tune && highlightMode && !isRequired) ? 'opacity-20 grayscale' : 'opacity-100';
                
                return (
                  <div 
                    key={i} 
                    className={`grid grid-cols-[280px_repeat(8,1fr)_180px] gap-4 items-center group py-1 transition-all duration-500 ${opacity} ${isRequired ? 'scale-[1.01]' : ''}`}
                  >
                    <div className="text-left pr-4">
                      <div className="flex items-center gap-2">
                        <div className={`font-jazz text-xl transition-colors ${isRequired ? 'text-sky-400' : 'text-slate-300 group-hover:text-sky-400'}`}>
                          {scale.name}
                        </div>
                        {isRequired && (
                          <div className="w-2 h-2 rounded-full bg-sky-500 animate-pulse shadow-[0_0_10px_rgba(14,165,233,1)]"></div>
                        )}
                      </div>
                      <div className="flex gap-1 mt-1">
                        {scale.tags?.slice(0, 2).map(t => (
                          <span key={t} className="text-[8px] font-black text-slate-600 uppercase tracking-tighter border border-slate-800 px-1.5 rounded">
                            {t}
                          </span>
                        ))}
                      </div>
                    </div>

                    {[0, 1, 2, 3, 4, 5, 6, 7].map((dIdx) => {
                      const deg = scale.degrees[dIdx];
                      const displayValue = showRealNotes ? scaleNotes[dIdx] : deg;

                      if (!deg) return <div key={dIdx} className="h-12 rounded-xl border-2 border-dashed border-slate-800/10 opacity-10"></div>;

                      let colorClass = 'bg-slate-900 border-slate-800 text-slate-500';
                      if (deg.includes('b')) colorClass = 'bg-rose-500/15 border-rose-500/40 text-rose-300';
                      else if (deg.includes('#')) colorClass = 'bg-amber-500/15 border-amber-500/40 text-amber-300';
                      
                      return (
                        <div key={dIdx} className={`h-12 rounded-xl flex items-center justify-center font-bold border-2 transition-all ${colorClass}`}>
                          {formatMusical(displayValue)}
                        </div>
                      );
                    })}

                    <div className="text-right">
                       {isRequired ? (
                         <span className="text-[10px] font-realbook text-sky-400/80 leading-tight block italic">{tipText}</span>
                       ) : (
                         <span className="text-[9px] font-black text-slate-700 uppercase tracking-tighter">Theory only</span>
                       )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const SpeedShedGame: React.FC<{ tune: Tune, transposition: Transposition, onNext: () => void }> = ({ tune, transposition, onNext }) => {
  const allChords = useMemo(() => tune.sections.flatMap(s => s.chords), [tune]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [lastCorrect, setLastCorrect] = useState<boolean | null>(null);
  
  const currentChord = allChords[currentIndex];
  const options = useMemo(() => {
    const correct = SCALE_DATA.find(s => s.targets?.some(t => currentChord.symbol.toLowerCase().includes(t)))?.name || 'Dorian';
    const others = SCALE_DATA.filter(s => s.name !== correct).sort(() => 0.5 - Math.random()).slice(0, 3).map(s => s.name);
    return [correct, ...others].sort(() => 0.5 - Math.random());
  }, [currentChord]);

  const handleChoice = (choice: string) => {
    const correct = SCALE_DATA.find(s => s.targets?.some(t => currentChord.symbol.toLowerCase().includes(t)))?.name || 'Dorian';
    if (choice === correct) {
      setScore(s => s + 100);
      setStreak(s => s + 1);
      setLastCorrect(true);
      setTimeout(() => {
        setLastCorrect(null);
        setCurrentIndex(prev => (prev + 1) % allChords.length);
      }, 600);
    } else {
      setStreak(0);
      setLastCorrect(false);
      setTimeout(() => setLastCorrect(null), 1000);
    }
  };

  return (
    <div className="bg-[#0f172a] rounded-[3rem] p-12 border-2 border-slate-800 text-center animate-in fade-in duration-500 shadow-2xl">
       <div className="flex justify-between items-center mb-12">
          <div className="text-left">
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-500 block">Current Score</span>
            <span className="text-4xl font-jazz text-sky-400">{score}</span>
          </div>
          <div className="bg-sky-500/10 px-6 py-2 rounded-full border border-sky-500/20 shadow-inner">
             <span className="text-sm font-black text-sky-400 uppercase tracking-widest">Streak: {streak}</span>
          </div>
       </div>

       <div className="mb-16">
          <p className="text-slate-500 font-realbook text-xl mb-6">Which scale best fits this quality?</p>
          <div className={`text-8xl font-bold font-realbook transition-all duration-300 ${lastCorrect === true ? 'text-emerald-500 scale-110' : lastCorrect === false ? 'text-rose-500 shake' : 'text-white'}`}>
            {formatMusical(transposeChord(currentChord.symbol, transposition))}
          </div>
       </div>

       <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-2xl mx-auto">
          {options.map((opt, i) => (
            <button 
              key={i} 
              onClick={() => handleChoice(opt)}
              className="py-6 px-8 bg-slate-900 border-2 border-slate-800 rounded-2xl font-jazz text-2xl text-slate-300 hover:border-sky-500 hover:text-white hover:bg-sky-500/5 transition-all active:scale-95 shadow-md"
            >
              {opt}
            </button>
          ))}
       </div>
    </div>
  );
};

const StudyMode: React.FC<StudyModeProps> = ({ tunes, transposition, selectedTuneId, onTuneSelect }) => {
  const [activeQuiz, setActiveQuiz] = useState<QuizType | null>(null);
  const [showAnswer, setShowAnswer] = useState(false);
  const [tuneIndex, setTuneIndex] = useState(0);
  const [chunkIndex, setChunkIndex] = useState(0);
  const [isSelectorOpen, setIsSelectorOpen] = useState(false);

  useEffect(() => {
    if (selectedTuneId) {
      const idx = tunes.findIndex(t => t.id === selectedTuneId);
      if (idx !== -1) setTuneIndex(idx);
    }
  }, [selectedTuneId, tunes]);

  const currentTune = tunes[tuneIndex];
  const allChords: Chord[] = currentTune?.sections.flatMap(s => s.chords) || [];
  const chunks: Chord[][] = chunkArray(allChords, 4); 

  const handleNext = () => {
    setShowAnswer(false);
    if (chunks.length > 0) {
      setChunkIndex((prev) => (prev + 1) % chunks.length);
    }
  };

  return (
    <div className="p-8 max-w-7xl mx-auto font-sans">
      <div className="mb-12 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-5xl font-jazz text-white leading-none">The Shed Study</h2>
          <p className="text-zinc-400 mt-3 font-realbook text-xl">Pedagogical Drills for Harmonic Mastery.</p>
        </div>
        
        <div className="relative w-full sm:w-80">
           <button onClick={() => setIsSelectorOpen(!isSelectorOpen)} className="w-full bg-[#0f172a] border border-slate-800 rounded-2xl px-6 py-4 text-left flex justify-between items-center hover:border-sky-500/50 transition-all shadow-xl">
             <span className="font-bold text-sky-400 truncate text-lg">{currentTune?.title || 'Select Tune'}</span>
             <i className={`fas fa-chevron-down text-xs transition-transform ${isSelectorOpen ? 'rotate-180' : ''}`}></i>
           </button>
           
           {isSelectorOpen && (
             <div className="absolute top-full left-0 w-full mt-2 bg-[#080c1d] border border-slate-800 rounded-2xl shadow-2xl z-50 max-h-96 overflow-y-auto">
                {tunes.map(tune => (
                  <button 
                    key={tune.id} 
                    onClick={() => { onTuneSelect(tune.id); setIsSelectorOpen(false); setChunkIndex(0); setShowAnswer(false); }} 
                    className={`w-full text-left px-6 py-4 hover:bg-slate-800 transition-colors text-sm border-b border-slate-800/30 last:border-0 ${tune.id === selectedTuneId ? 'text-sky-400 bg-sky-400/5 font-bold' : 'text-slate-400'}`}
                  >
                    {tune.title}
                  </button>
                ))}
             </div>
           )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 mb-16">
        {[
          { id: 'SPEED_SHED' as QuizType, label: 'Speed Shed', icon: 'fa-bolt', color: 'text-amber-400', desc: 'Identify scales under pressure.' },
          { id: 'DNA_MATRIX' as QuizType, label: 'DNA Matrix', icon: 'fa-dna', color: 'text-rose-500', desc: 'Comparative scale visualization.' },
          { id: 'VOICE_LEADING_SWING' as QuizType, label: 'Swing Leads', icon: 'fa-arrow-trend-down', color: 'text-emerald-400', desc: 'Smooth voice leading paths.' },
          { id: 'CHUNKS' as QuizType, label: 'Harmonic Recall', icon: 'fa-brain', color: 'text-sky-400', desc: 'Internalize 4-bar movements.' },
          { id: 'FORM' as QuizType, label: 'Form Check', icon: 'fa-map-location-dot', color: 'text-purple-500', desc: 'Recall the tune roadmap.' }
        ].map((mode) => (
          <button 
            key={mode.id}
            onClick={() => { setActiveQuiz(mode.id); setChunkIndex(0); setShowAnswer(false); }}
            className={`flex flex-col items-start p-8 rounded-[2.5rem] bg-[#0f172a] border-2 transition-all text-left group relative overflow-hidden ${activeQuiz === mode.id ? 'border-sky-500 shadow-2xl shadow-sky-500/10' : 'border-slate-800 hover:border-slate-600'}`}
          >
            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center mb-6 bg-black/40 border border-white/5 ${mode.color}`}>
               <i className={`fas ${mode.icon} text-2xl`}></i>
            </div>
            <span className="font-jazz text-2xl text-white mb-2">{mode.label}</span>
            <span className="text-[10px] text-zinc-500 uppercase font-black tracking-[0.2em] leading-tight">{mode.desc}</span>
            {activeQuiz === mode.id && <div className="absolute top-0 right-0 w-24 h-24 bg-sky-500/5 rounded-full -translate-y-12 translate-x-12 blur-2xl"></div>}
          </button>
        ))}
      </div>

      <div className="space-y-12 pb-32">
        {activeQuiz === 'SPEED_SHED' && currentTune && (
          <SpeedShedGame tune={currentTune} transposition={transposition} onNext={handleNext} />
        )}

        {activeQuiz === 'VOICE_LEADING_SWING' && currentTune && (
          <VoiceLeadingSwingGame tune={currentTune} transposition={transposition} />
        )}

        {activeQuiz === 'DNA_MATRIX' && (
          <ScaleDNAMatrix tune={currentTune} />
        )}

        {activeQuiz === 'CHUNKS' && currentTune && (
          <div className="bg-[#0f172a] rounded-[3rem] p-12 border-2 border-slate-800 text-center animate-in fade-in duration-500 shadow-2xl">
             <span className="text-sky-400 text-[10px] font-black uppercase tracking-widest bg-sky-500/10 px-6 py-2 rounded-full border border-sky-500/20">Harmonic Recall</span>
             <div className="mt-12 mb-16 h-24 flex items-center justify-center">
                <h3 className="text-4xl font-jazz text-white uppercase tracking-widest">Measure {chunkIndex * 4 + 1} - {chunkIndex * 4 + 4}</h3>
             </div>
             {showAnswer ? (
               <div className="animate-in zoom-in-95 duration-500 grid grid-cols-2 sm:grid-cols-4 gap-8 mb-12">
                 {chunks[chunkIndex]?.map((chord, i) => (
                   <div key={i} className="bg-black/40 border-2 border-sky-500/30 rounded-[2.5rem] p-10 flex flex-col items-center justify-center aspect-square shadow-inner transition-transform hover:scale-105">
                      <span className="text-5xl font-bold font-realbook text-sky-400">{formatMusical(transposeChord(chord.symbol, transposition))}</span>
                   </div>
                 ))}
               </div>
             ) : (
               <button onClick={() => setShowAnswer(true)} className="px-16 py-8 bg-sky-500 text-black font-jazz text-3xl rounded-[2rem] uppercase tracking-[0.2em] shadow-2xl hover:bg-white transition-all transform hover:scale-105 active:scale-95">Recall Chords</button>
             )}
             {showAnswer && <div className="mt-12"><button onClick={handleNext} className="px-12 py-5 bg-slate-900 text-slate-500 font-black uppercase text-[11px] rounded-2xl border border-slate-800 hover:text-white transition-all hover:bg-slate-800">Next Chunk</button></div>}
          </div>
        )}

        {activeQuiz === 'FORM' && currentTune && (
          <div className="bg-[#0f172a] rounded-[3rem] p-12 border-2 border-slate-800 text-center animate-in fade-in duration-500 shadow-2xl">
             <span className="text-purple-500 text-[10px] font-black uppercase tracking-widest bg-purple-500/10 px-6 py-2 rounded-full border border-purple-500/20">Form Recall</span>
             <div className="mt-12 mb-12 min-h-[200px] flex flex-col items-center justify-center">
               {showAnswer ? (
                 <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-8">
                   <div className="text-9xl font-bold font-jazz text-purple-400 tracking-tighter uppercase drop-shadow-[0_0_30px_rgba(168,85,247,0.3)]">{currentTune.form}</div>
                 </div>
               ) : (
                 <button onClick={() => setShowAnswer(true)} className="px-20 py-8 bg-purple-600 text-white font-jazz text-3xl rounded-[2rem] shadow-2xl hover:bg-purple-500 transition-all hover:scale-105">Reveal Roadmap</button>
               )}
             </div>
             {showAnswer && <button onClick={handleNext} className="px-12 py-5 bg-slate-900 border border-slate-800 text-slate-500 font-black uppercase text-[11px] rounded-2xl transition-all hover:text-white">Next Tune</button>}
          </div>
        )}

        {!activeQuiz && (
          <div className="flex flex-col items-center justify-center py-52 bg-[#0f172a]/20 rounded-[4rem] border-4 border-dashed border-slate-800/40 text-slate-800 group transition-all hover:border-sky-500/20">
             <i className="fas fa-microscope text-9xl mb-8 opacity-5 group-hover:opacity-10 transition-all group-hover:scale-110"></i>
             <p className="text-3xl font-jazz tracking-[0.3em] uppercase opacity-30 group-hover:opacity-50 transition-opacity">Select a Diagnostic Drill</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default StudyMode;
