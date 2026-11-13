// Optional Voice Coach for On the Bank (blueprint §11 / Priority 7).
//
// - Uses the browser's built-in Web Speech API: speechSynthesis to talk,
//   SpeechRecognition (Chrome/Android) to listen. No AI model, no API key.
// - Every spoken line is built from the plan NovaCast already shows on screen
//   and the conditions actually set — it never invents lake/weather facts.
// - Visual NovaCast stays primary; every command is also a tap button.
//
// Intent list + editable phrases ported from FishINtuition (FISHINTUITION_PORT.md P8).

import { useEffect, useRef, useState, useCallback } from 'react';
import { Mic, MicOff, Volume2, VolumeX, Settings2, X, Plus } from 'lucide-react';
import type { PlanStep, BeginnerGuidance } from './data/recommendations';
import type { TacticalAdaptation } from './data/troubleshooting';
import type { GearItem } from './lib/localData';

type IntentId = 'what_to_throw' | 'nothing_biting' | 'retrieve' | 'next_plan' | 'conditions' | 'tackle' | 'log_catch' | 'repeat';

interface IntentDef { id: IntentId; label: string; phrases: string[] }

const DEFAULT_INTENTS: IntentDef[] = [
  { id: 'what_to_throw', label: 'What should I throw?', phrases: ['what should i throw', 'what are they biting', 'what lure', "what's working", 'what do i use'] },
  { id: 'nothing_biting', label: 'Nothing is biting', phrases: ['nothing is biting', 'nothing biting', 'no bites', "they aren't biting", 'not biting', 'slow bite'] },
  { id: 'retrieve', label: 'How fast do I reel?', phrases: ['how fast', 'retrieve', 'slow down', 'speed up', 'cadence'] },
  { id: 'next_plan', label: "What's plan B?", phrases: ['plan b', 'backup', 'next plan', 'what next', 'switch'] },
  { id: 'conditions', label: 'Check conditions', phrases: ['conditions', 'weather', 'pressure', 'barometer'] },
  { id: 'tackle', label: "What's in my box?", phrases: ['my tackle', 'tackle box', 'my gear', 'do i have'] },
  { id: 'log_catch', label: 'Fish on! (log it)', phrases: ['fish on', 'got one', 'caught one', 'landed one'] },
  { id: 'repeat', label: 'Say that again', phrases: ['repeat', 'say that again', 'what did you say'] },
];

const PHRASES_KEY = 'novacast_voice_phrases';

const PROBLEM_KEYWORDS: { id: string; words: string[] }[] = [
  { id: 'short_strikes', words: ['short strike', 'nibble', 'missing them', 'not hooking', 'taps'] },
  { id: 'water_muddy', words: ['muddy', 'dirty water', 'murky'] },
  { id: 'bright_sun', words: ['sun came out', 'bright', 'sunny now'] },
  { id: 'wind_up', words: ['wind', 'windy'] },
  { id: 'snag_city', words: ['snag', 'fouling', 'weeds', 'moss', 'stuck'] },
];

function loadPhrases(): Record<string, string[]> {
  try { const raw = localStorage.getItem(PHRASES_KEY); return raw ? JSON.parse(raw) : {}; } catch { return {}; }
}

const firstSentence = (s: string) => {
  const m = s.match(/^.*?[.!?](\s|$)/);
  return (m ? m[0] : s).trim();
};

interface Props {
  locName: string;
  plan: PlanStep[];
  beginner: BeginnerGuidance;
  retrieve: string;
  /** Human-readable summary of ONLY the conditions actually set/fetched. Empty if none. */
  conditionsSummary: string;
  ownedMatches: GearItem[];
  hasAnyGear: boolean;
  adaptations: TacticalAdaptation[];
  onLogCatch: () => void;
}

export default function NovaCastVoiceCoach({ locName, plan, beginner, retrieve, conditionsSummary, ownedMatches, hasAnyGear, adaptations, onLogCatch }: Props) {
  const [active, setActive] = useState(false);
  const [planIdx, setPlanIdx] = useState(0);
  const [lastSaid, setLastSaid] = useState('');
  const [heard, setHeard] = useState('');
  const [listening, setListening] = useState(false);
  const [muted, setMuted] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [custom, setCustom] = useState<Record<string, string[]>>(loadPhrases);
  const [newPhrase, setNewPhrase] = useState<Record<string, string>>({});
  const recRef = useRef<any>(null);

  const ttsSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;
  const RecognitionCtor: any = typeof window !== 'undefined' ? ((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition) : null;
  const sttSupported = !!RecognitionCtor;

  const intents: IntentDef[] = DEFAULT_INTENTS.map(d => ({ ...d, phrases: custom[d.id] ?? d.phrases }));

  useEffect(() => {
    try { localStorage.setItem(PHRASES_KEY, JSON.stringify(custom)); } catch { /* ignore */ }
  }, [custom]);

  useEffect(() => () => {
    if (ttsSupported) window.speechSynthesis.cancel();
    try { recRef.current?.abort(); } catch { /* ignore */ }
  }, [ttsSupported]);

  // Plan changes (new conditions) → restart from Plan A.
  const planKey = plan.map(p => p.lure).join('|');
  useEffect(() => { setPlanIdx(0); }, [planKey]);

  const say = useCallback((text: string) => {
    setLastSaid(text);
    if (!ttsSupported || muted) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 0.95;
    u.lang = 'en-US';
    window.speechSynthesis.speak(u);
  }, [ttsSupported, muted]);

  const describePlan = (i: number) => {
    const p = plan[i];
    if (!p) return '';
    const owned = p.owned ? ` You have ${p.owned} in your tacklebox.` : '';
    return `Plan ${p.letter}: ${p.lure}. ${firstSentence(p.how)}${owned}`;
  };

  const run = useCallback((id: IntentId | string) => {
    const adapt = (aid: string) => adaptations.find(a => a.id === aid);
    switch (id) {
      case 'what_to_throw':
        say(`${describePlan(planIdx)} Cast to ${beginner.castWhere.charAt(0).toLowerCase()}${beginner.castWhere.slice(1)}`);
        break;
      case 'nothing_biting': {
        const base = adapt('no_bites');
        if (planIdx < plan.length - 1) {
          const next = planIdx + 1;
          setPlanIdx(next);
          say(`Okay. Slow down first and let it sit a little longer. If that doesn't help, switch. ${describePlan(next)}`);
        } else {
          say(base ? base.voiceLine : 'Nothing on the slow fallback either. The fish probably aren\'t here. Move to a deeper or shadier spot and start over with Plan A.');
          setPlanIdx(0);
        }
        break;
      }
      case 'next_plan': {
        const next = Math.min(planIdx + 1, plan.length - 1);
        setPlanIdx(next);
        say(next === planIdx ? `You're on the last plan. ${plan[next]?.switchWhen ?? ''}` : describePlan(next));
        break;
      }
      case 'retrieve':
        say(`Retrieve speed: ${retrieve}`);
        break;
      case 'conditions':
        say(conditionsSummary
          ? `Here's what I have: ${conditionsSummary}.`
          : "I don't have current conditions yet. Set them on screen or tap auto-fill weather, and I'll use them.");
        break;
      case 'tackle':
        if (!hasAnyGear) say("You haven't added any gear yet. You can add what you own in the Tacklebox, under My Gear.");
        else if (ownedMatches.length === 0) say("Nothing in your saved gear is marked for these conditions. Go with the plan on screen.");
        else say(`From your box: ${ownedMatches.slice(0, 2).map(g => g.name).join(', and ')}.`);
        break;
      case 'log_catch':
        say('Nice! Opening the catch log with today\'s conditions filled in.');
        onLogCatch();
        break;
      case 'repeat':
        say(lastSaid || describePlan(planIdx));
        break;
      default: {
        const a = adapt(id);
        if (a) say(a.voiceLine);
        else say('You can ask: what should I throw, nothing is biting, plan B, how fast do I reel, check conditions, or say fish on to log a catch.');
      }
    }
  }, [adaptations, planIdx, plan, beginner, retrieve, conditionsSummary, ownedMatches, hasAnyGear, onLogCatch, lastSaid, say]);

  const route = useCallback((text: string) => {
    const t = text.toLowerCase();
    const hit = intents.find(i => i.phrases.some(p => t.includes(p.toLowerCase().replace(/[?!.]+$/, ''))));
    if (hit) { run(hit.id); return; }
    const prob = PROBLEM_KEYWORDS.find(p => p.words.some(w => t.includes(w)));
    run(prob ? prob.id : 'help');
  }, [intents, run]);

  const listen = () => {
    if (!sttSupported) return;
    if (ttsSupported) window.speechSynthesis.cancel();
    try { recRef.current?.abort(); } catch { /* ignore */ }
    const rec = new RecognitionCtor();
    rec.lang = 'en-US';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (e: any) => {
      const text: string = e.results?.[0]?.[0]?.transcript ?? '';
      setHeard(text);
      if (text) route(text);
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    recRef.current = rec;
    setListening(true);
    try { rec.start(); } catch { setListening(false); }
  };

  const start = () => {
    setActive(true);
    setPlanIdx(0);
    const opener = `Voice coach on${locName ? ` for ${locName}` : ''}. ${describePlan(0)} Cast to ${beginner.castWhere.charAt(0).toLowerCase()}${beginner.castWhere.slice(1)}`;
    say(opener);
  };

  const stop = () => {
    setActive(false);
    if (ttsSupported) window.speechSynthesis.cancel();
    try { recRef.current?.abort(); } catch { /* ignore */ }
    setListening(false);
  };

  const removePhrase = (id: IntentId, phrase: string) => {
    const cur = intents.find(i => i.id === id)!.phrases;
    if (cur.length <= 1) return;
    setCustom(prev => ({ ...prev, [id]: cur.filter(p => p !== phrase) }));
  };
  const addPhrase = (id: IntentId) => {
    const p = (newPhrase[id] || '').trim().toLowerCase();
    if (!p) return;
    const cur = intents.find(i => i.id === id)!.phrases;
    if (!cur.includes(p)) setCustom(prev => ({ ...prev, [id]: [...cur, p] }));
    setNewPhrase(prev => ({ ...prev, [id]: '' }));
  };

  if (!active) {
    return (
      <div className="bg-[#0c1822] border border-[#1A3346] rounded-2xl p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-[10px] uppercase tracking-[2px] text-[#4A6878] font-semibold mb-1">Voice Coach · Optional</div>
            <div className="text-xs text-[#A8C8D8] leading-relaxed">
              Hands busy? Put in headphones and NovaCast will read your plan out loud and answer short questions.
              {!ttsSupported && ' (This browser can\'t speak — you\'ll get the same answers as text.)'}
            </div>
          </div>
          <button onClick={start} className="shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[rgba(186,232,255,0.08)] border border-[rgba(186,232,255,0.25)] text-[#BAE8FF] text-xs font-semibold">
            <Volume2 className="w-3.5 h-3.5" /> Start
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#0c1822] border border-[rgba(186,232,255,0.25)] rounded-2xl p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div className="text-[10px] uppercase tracking-[2px] text-[#7CCBE8] font-semibold">Voice Coach · Plan {plan[planIdx]?.letter ?? 'A'}</div>
        <div className="flex items-center gap-3">
          <button onClick={() => { setMuted(m => !m); if (ttsSupported) window.speechSynthesis.cancel(); }} aria-label={muted ? 'Unmute' : 'Mute'} className="text-[#4A6878] hover:text-[#BAE8FF]">
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button onClick={() => setShowSettings(s => !s)} aria-label="Voice command settings" className="text-[#4A6878] hover:text-[#BAE8FF]"><Settings2 className="w-4 h-4" /></button>
          <button onClick={stop} aria-label="Stop voice coach" className="text-[#4A6878] hover:text-[#FC8181]"><X className="w-4 h-4" /></button>
        </div>
      </div>

      {lastSaid && (
        <div className="text-[13px] text-[#C8E4F0] leading-relaxed bg-[#060b10] border border-[#1A3346] rounded-xl px-3 py-2.5">{lastSaid}</div>
      )}
      {heard && <div className="text-[11px] text-[#4A6878]">Heard: "{heard}"</div>}

      {sttSupported ? (
        <button onClick={listen} disabled={listening} className={`w-full py-3 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 border transition-all ${listening ? 'bg-[rgba(252,129,129,0.1)] border-[rgba(252,129,129,0.35)] text-[#FC8181]' : 'bg-[rgba(186,232,255,0.08)] border-[rgba(186,232,255,0.25)] text-[#BAE8FF]'}`}>
          {listening ? <><Mic className="w-4 h-4" /> Listening…</> : <><Mic className="w-4 h-4" /> Tap and ask</>}
        </button>
      ) : (
        <div className="text-[11px] text-[#4A6878] flex items-center gap-1.5"><MicOff className="w-3.5 h-3.5" /> Voice input isn't supported in this browser — use the buttons.</div>
      )}

      <div className="flex flex-wrap gap-1.5">
        {intents.filter(i => i.id !== 'repeat').map(i => (
          <button key={i.id} onClick={() => run(i.id)} className="text-[11px] px-2.5 py-1.5 rounded-full bg-[#060b10] border border-[#1A3346] text-[#A8C8D8] hover:border-[rgba(186,232,255,0.3)]">
            {i.label}
          </button>
        ))}
      </div>

      {showSettings && (
        <div className="border-t border-[#1A3346] pt-3 space-y-3">
          <div className="flex items-center justify-between">
            <div className="text-[10px] uppercase tracking-[2px] text-[#4A6878] font-semibold">Voice Commands</div>
            <button onClick={() => setCustom({})} className="text-[11px] text-[#4A6878] hover:text-[#7CCBE8]">Reset to defaults</button>
          </div>
          {intents.map(i => (
            <div key={i.id}>
              <div className="text-xs text-[#C8E4F0] mb-1">{i.label}</div>
              <div className="flex flex-wrap gap-1.5 mb-1.5">
                {i.phrases.map(p => (
                  <span key={p} className="text-[11px] px-2 py-0.5 rounded-full bg-[#060b10] border border-[#1A3346] text-[#A8C8D8] flex items-center gap-1">
                    "{p}"
                    {i.phrases.length > 1 && <button onClick={() => removePhrase(i.id, p)} aria-label={`Remove ${p}`} className="text-[#4A6878] hover:text-[#FC8181]"><X className="w-3 h-3" /></button>}
                  </span>
                ))}
              </div>
              <div className="flex gap-1.5">
                <input
                  value={newPhrase[i.id] || ''}
                  onChange={e => setNewPhrase(prev => ({ ...prev, [i.id]: e.target.value }))}
                  onKeyDown={e => e.key === 'Enter' && addPhrase(i.id)}
                  placeholder="Add your own phrase"
                  className="flex-1 bg-[#060b10] border border-[#1A3346] rounded-lg text-[#C8E4F0] text-xs px-2.5 py-1.5 outline-none placeholder-[#4A6878]"
                />
                <button onClick={() => addPhrase(i.id)} aria-label="Add phrase" className="px-2 text-[#7CCBE8]"><Plus className="w-3.5 h-3.5" /></button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
