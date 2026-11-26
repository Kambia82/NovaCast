// Learn & Fun → "Rig It Right": one game, three steps per level.
//   1. Rig it   — tap pieces onto the line (rod tip down).
//   2. Cast it  — open the bail, hold to swing, let go at the right moment to land
//                 on the target; baitcasters need a thumb on the spool as it lands.
//   3. Fish it  — the retrieve that rig needs (wait for the bobber, lift-and-drop,
//                 steady crank, drag, shake, or "just reel" a circle hook), then
//                 fight the fish in. A wrong rig shows what goes wrong on the water.

import { useEffect, useRef, useState } from 'react';
import { LEVELS, PIECES, PLAY, checkRig, trayFor, castWindow, powerAt, starsFor, type RigCheck } from './data/rigGame';

const KEY = 'novacast_rig_game';          // levels done (kept from the first version)
const STARS_KEY = 'novacast_rig_game_stars';
function readList(): string[] { try { const v = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; } }
function readStars(): Record<string, number> { try { const v = JSON.parse(localStorage.getItem(STARS_KEY) || '{}'); return v && typeof v === 'object' ? v : {}; } catch { return {}; } }
function save(k: string, v: unknown) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ignore */ } }

type Phase = 'rig' | 'cast' | 'fish' | 'fight' | 'caught' | 'rigFail';

// Scene geometry (SVG viewBox 360 x 190).
const BANK_X = 58, WATER_Y = 112, FAR_X = 345;
const xForPower = (p: number) => BANK_X + 12 + (p / 100) * (FAR_X - BANK_X - 12);

export default function RigItRight({ onLearn }: { onLearn?: (rigId: string) => void } = {}) {
  const [idx, setIdx] = useState(() => { const d = readList(); const i = LEVELS.findIndex(l => !d.includes(l.id)); return i < 0 ? 0 : i; });
  const [done, setDone] = useState<string[]>(readList);
  const [stars, setStars] = useState<Record<string, number>>(readStars);
  const level = LEVELS[idx];
  const play = PLAY[level.id];
  const tray = trayFor(level);
  const [win0, win1] = castWindow(play.heft);

  const [phase, setPhase] = useState<Phase>('rig');
  const [built, setBuilt] = useState<string[]>([]);
  const [rigResult, setRigResult] = useState<RigCheck | null>(null);
  const [msg, setMsg] = useState('');
  const [msgBad, setMsgBad] = useState(false);
  const tries = useRef({ rig: 0, cast: 0, fish: 0 });

  // cast state
  const [bailOpen, setBailOpen] = useState(false);
  const [power, setPower] = useState(0);
  const [charging, setCharging] = useState(false);
  const [lureX, setLureX] = useState<number | null>(null);
  const [lureY, setLureY] = useState<number | null>(null);
  const [landed, setLanded] = useState(false);
  const [thumbOpen, setThumbOpen] = useState(false);
  const [needClose, setNeedClose] = useState(false);
  const chargeStart = useRef(0);
  const raf = useRef<number | null>(null);
  const timers = useRef<number[]>([]);
  const thumbed = useRef(false);
  const lastPower = useRef(0);

  // fish state
  const [bite, setBiteState] = useState(false);  // set-the-hook window open
  const biteRef = useRef(false);
  const setBite = (v: boolean) => { biteRef.current = v; setBiteState(v); };
  const [cueMove, setCueMove] = useState<'still' | 'nibble' | 'down'>('still');
  const [good, setGood] = useState(0);
  const lastTap = useRef(0);
  const taps = useRef<number[]>([]);
  const [fishNear, setFishNear] = useState(false);

  // fight state
  const [dist, setDist] = useState(100);
  const [tension, setTension] = useState(0);
  const holding = useRef(false);

  const later = (ms: number, fn: () => void) => { timers.current.push(window.setTimeout(fn, ms)); };
  const clearTimers = () => { timers.current.forEach(t => clearTimeout(t)); timers.current = []; if (raf.current) cancelAnimationFrame(raf.current); raf.current = null; };
  useEffect(() => clearTimers, []);
  const say = (m: string, bad = false) => { setMsg(m); setMsgBad(bad); };

  const resetCast = () => { setBailOpen(false); setPower(0); setCharging(false); setLureX(null); setLureY(null); setLanded(false); setThumbOpen(false); setNeedClose(false); thumbed.current = false; };
  const resetFish = () => { setBite(false); setCueMove('still'); setGood(0); lastTap.current = 0; taps.current = []; setFishNear(false); };
  const go = (i: number) => {
    clearTimers(); setIdx(i); setPhase('rig'); setBuilt([]); setRigResult(null); say('');
    tries.current = { rig: 0, cast: 0, fish: 0 }; resetCast(); resetFish(); setDist(100); setTension(0);
  };

  // ── 1. Rig it → Cast it ──
  const toCast = () => {
    tries.current.rig += 1;
    setRigResult(checkRig(level, built));
    resetCast(); setPhase('cast');
    say(play.reel === 'spinning' ? 'Step 1: open the bail and hold the line with your finger.' : play.reel === 'baitcaster' ? 'Press and hold to swing back, let go to cast. Thumb the spool as it lands!' : 'Fly rod: press and hold to load the rod, let go to roll cast.');
  };

  // ── 2. Cast it ──
  const startCharge = () => {
    if (lureX !== null || needClose) return;
    if (play.reel === 'spinning' && !bailOpen) {
      tries.current.cast += 1;
      say('The bail was closed: the lure snapped right back to the rod. Open the bail first.', true);
      return;
    }
    setCharging(true); chargeStart.current = performance.now();
    const tick = () => { setPower(powerAt(performance.now() - chargeStart.current)); raf.current = requestAnimationFrame(tick); };
    raf.current = requestAnimationFrame(tick);
  };
  const release = () => {
    if (!charging) return;
    if (raf.current) cancelAnimationFrame(raf.current);
    setCharging(false);
    const p = powerAt(performance.now() - chargeStart.current);
    setPower(p); lastPower.current = p;
    // Fly the lure along an arc to where this power lands it.
    const toX = xForPower(p), fromX = BANK_X + 18, fromY = 40, t0 = performance.now(), dur = 700;
    const fly = () => {
      const k = Math.min(1, (performance.now() - t0) / dur);
      setLureX(fromX + (toX - fromX) * k);
      setLureY(fromY + (WATER_Y - fromY) * k - Math.sin(Math.PI * k) * 46);
      if (k < 1) { raf.current = requestAnimationFrame(fly); return; }
      setLanded(true);
      if (play.reel === 'baitcaster') {
        thumbed.current = false; setThumbOpen(true);
        say('Splash! Thumb the spool NOW!');
        later(900, () => { setThumbOpen(false); if (!thumbed.current) backlash(); });
      } else judgeCast(p);
    };
    raf.current = requestAnimationFrame(fly);
  };
  const backlash = () => {
    tries.current.cast += 1;
    say('Bird\'s nest! The spool kept spinning after the lure landed and the line tangled into a backlash. Next time press your thumb on the spool the moment it splashes down.', true);
    later(200, () => { setLureX(null); setLureY(null); setLanded(false); });
  };
  const judgeCast = (p: number) => {
    if (p >= win0 && p <= win1) {
      if (play.reel === 'spinning') { setNeedClose(true); say(`Right on ${play.target}! Now close the bail (turn the handle) so you can reel.`); }
      else { say(`Right on ${play.target}! Now fish it.`); later(900, startFishing); }
      return;
    }
    tries.current.cast += 1;
    const light = play.heft === 'light' ? ' Light rigs don\'t fly far, so give it more swing.' : '';
    say(p < win0 ? `Short of ${play.target}. Hold a little longer before you let go.${light}` : `Past ${play.target}, into the snags. Let go a little sooner.`, true);
    later(1300, () => { setLureX(null); setLureY(null); setLanded(false); setPower(0); setBailOpen(play.reel !== 'spinning' ? bailOpen : false); });
  };
  const closeBail = () => { setNeedClose(false); say('Bail closed. Now fish it.'); later(600, startFishing); };

  // ── 3. Fish it ──
  const startFishing = () => {
    clearTimers(); resetFish(); setPhase('fish');
    const r = rigResult ?? checkRig(level, built);
    if (!r.correct) {
      // Show what a wrong rig does on the water.
      setFishNear(true);
      later(1500, () => { setFishNear(false); setPhase('rigFail'); });
      say('A fish swims up to look…');
      return;
    }
    say(play.how);
    if (play.retrieve === 'wait') {
      later(1600, () => { setCueMove('nibble'); say(`A little nibble on the ${play.cue}… wait for it.`); });
      later(2400, () => setCueMove('still'));
      later(4200, () => { setCueMove('down'); setBite(true); setFishNear(true); say(play.cue === 'line' ? 'The line just jumped! Set the hook!' : `The ${play.cue} went down! Set the hook!`); });
      later(5900, () => { if (biteRef.current) missFish('Too slow: the fish felt the hook and spit it out. Set the hook as soon as it goes down.'); });
    } else if (play.retrieve === 'bottomWait') {
      later(3600, () => { setCueMove('down'); setBite(true); setFishNear(true); say('The rod tip is bending and staying bent!'); });
    }
  };
  const missFish = (why: string) => {
    clearTimers(); tries.current.fish += 1;
    setBite(false); setCueMove('still'); setFishNear(false);
    say(why, true);
  };
  const hooked = () => {
    clearTimers(); setBite(false); setFishNear(true); setPhase('fight'); setDist(100); setTension(0);
    say('Fish on! Hold Reel to bring it in. Let go when the line gets too tight.');
  };
  const setHook = () => {
    if (play.retrieve === 'bottomWait') {
      if (!bite) { say('Wait for the rod tip to bend.', true); return; }
      missFish('You jerked it! A circle hook slides out when you jerk. When the rod bends, just reel and it hooks the fish by itself.');
      return;
    }
    if (bite) { hooked(); return; }
    if (play.retrieve === 'wait') { missFish(`Too early: that was just a nibble. Wait until the ${play.cue} goes all the way down.`); return; }
    say('Nothing there yet. Keep fishing it.', true);
  };
  const justReel = () => {
    if (!bite) { say(play.retrieve === 'bottomWait' ? 'Wait for the rod tip to bend.' : 'Keep fishing it.', true); return; }
    hooked();
  };
  const biteNow = (m: string) => { setBite(true); setFishNear(true); say(m); later(1600, () => { if (biteRef.current) missFish('Too slow: it let go. Set the hook right away when you feel it.'); }); };
  const crank = () => {
    if (bite) return;
    const now = performance.now();
    taps.current = [...taps.current.filter(t => now - t < 2000), now];
    if (taps.current.length < 3) { say('Keep cranking…'); return; }
    const rate = (taps.current.length - 1) / ((now - taps.current[0]) / 1000);
    const [lo, hi] = play.retrieve === 'drag' ? [0.6, 1.7] : [1.4, 3.2];
    if (rate > hi) { say(play.retrieve === 'drag' ? 'Too fast: a Carolina rig has to crawl. Slow down.' : 'Too fast: the spinner skips out of the water. Slow down a little.', true); return; }
    if (rate < lo) { say(play.retrieve === 'drag' ? 'A little faster: keep it moving.' : 'Too slow: the blade stopped spinning. Crank a little faster.', true); return; }
    const g = good + 1; setGood(g);
    say(play.retrieve === 'drag' ? `Nice and slow… (${g}/6)` : `Thump, thump, the blade is spinning… (${g}/8)`);
    if (g >= (play.retrieve === 'drag' ? 6 : 8)) biteNow('Bam! Something grabbed it! Set the hook!');
  };
  const lift = () => {
    if (bite) return;
    const now = performance.now();
    if (lastTap.current && now - lastTap.current < 1500) {
      lastTap.current = now;
      say('Too soon: let it fall all the way to the bottom before you lift again. Fish bite on the fall.', true);
      return;
    }
    lastTap.current = now;
    const g = good + 1; setGood(g);
    say(`Lift… now let it fall… (${g}/3)`);
    if (g >= 3) later(1000, () => biteNow('Thump! It hit on the fall. Set the hook!'));
  };
  const shake = () => {
    if (bite) return;
    const now = performance.now();
    const gap = lastTap.current ? now - lastTap.current : 600;
    lastTap.current = now;
    if (gap < 220) { say('Too much! Tiny shakes, not big jerks.', true); return; }
    const g = good + 1; setGood(g);
    say(`Wiggle… wiggle… (${g}/6)`);
    if (g >= 6) biteNow('Tap-tap! A fish is on it. Set the hook!');
  };
  const reelAway = () => { missFish('You reeled the drop shot away from the fish. Leave it in place and just shake the rod tip.'); };

  // ── Fight ──
  useEffect(() => {
    if (phase !== 'fight') return;
    const id = window.setInterval(() => {
      setTension(t => {
        const nt = Math.max(0, holding.current ? t + 3.5 : t - 8);
        if (nt >= 100) {
          window.clearInterval(id); holding.current = false;
          setPhase('fish'); tries.current.fish += 1;
          say('Snap! The line broke. Let go of Reel when the line gets tight, then reel again.', true);
          later(1800, startFishing);
        }
        return Math.min(100, nt);
      });
      setDist(d => {
        const nd = holding.current ? d - 1.6 : Math.min(100, d + 0.4);
        if (nd <= 0) {
          window.clearInterval(id); holding.current = false;
          const s = starsFor(tries.current.rig, tries.current.cast, tries.current.fish);
          const nextStars = { ...stars, [level.id]: Math.max(stars[level.id] ?? 0, s) };
          setStars(nextStars); save(STARS_KEY, nextStars);
          if (!done.includes(level.id)) { const d2 = [...done, level.id]; setDone(d2); save(KEY, d2); }
          setPhase('caught'); setFishNear(false);
        }
        return Math.max(0, nd);
      });
    }, 100);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  // ── Scene ──
  const cueX = lureX ?? xForPower((win0 + win1) / 2);
  const zone0 = xForPower(win0), zone1 = xForPower(win1);
  const showBobber = landed && (play.cue === 'bobber' || play.cue === 'indicator');
  const bobDy = cueMove === 'nibble' ? 3 : cueMove === 'down' ? 9 : 0;
  const scene = (
    <svg viewBox="0 0 360 190" className="w-full rounded-2xl bg-[#0b2236]" aria-label="Fishing scene">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1d4566" /><stop offset="1" stopColor="#2c6a8e" /></linearGradient>
        <linearGradient id="wat" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1f6d8c" /><stop offset="1" stopColor="#0a2a3d" /></linearGradient>
      </defs>
      <rect x="0" y="0" width="360" height={WATER_Y} fill="url(#sky)" />
      <rect x="0" y={WATER_Y} width="360" height={190 - WATER_Y} fill="url(#wat)" />
      {/* bank and angler */}
      <path d={`M0 ${WATER_Y - 6} L${BANK_X} ${WATER_Y - 6} L${BANK_X + 10} ${WATER_Y + 4} L${BANK_X + 10} 190 L0 190 Z`} fill="#3f6b3a" />
      <circle cx="30" cy={WATER_Y - 46} r="7" fill="#f2d3b1" />
      <line x1="30" y1={WATER_Y - 39} x2="30" y2={WATER_Y - 18} stroke="#e6b45a" strokeWidth="5" strokeLinecap="round" />
      <line x1="30" y1={WATER_Y - 18} x2="24" y2={WATER_Y - 6} stroke="#2a3b4c" strokeWidth="4" strokeLinecap="round" />
      <line x1="30" y1={WATER_Y - 18} x2="36" y2={WATER_Y - 6} stroke="#2a3b4c" strokeWidth="4" strokeLinecap="round" />
      <line x1="31" y1={WATER_Y - 32} x2={BANK_X + 18} y2="40" stroke="#c8a165" strokeWidth="2.5" strokeLinecap="round" style={{ transformOrigin: `31px ${WATER_Y - 32}px`, transform: charging ? `rotate(${-20 - power * 0.5}deg)` : 'none' }} />
      {/* target */}
      {phase === 'cast' && <rect x={zone0} y={WATER_Y - 2} width={zone1 - zone0} height="6" rx="3" fill="#E6B45A" opacity="0.8" />}
      {phase === 'cast' && <text x={(zone0 + zone1) / 2} y={WATER_Y - 8} fontSize="9" fill="#F5DDA8" textAnchor="middle">{play.target.replace(/\s*\(.*\)/, '')}</text>}
      {/* line + lure */}
      {lureX !== null && lureY !== null && <line x1={BANK_X + 18} y1="40" x2={lureX} y2={landed ? WATER_Y + (showBobber ? bobDy : 16) : lureY} stroke="#dfe8ee" strokeWidth="0.8" opacity="0.8" />}
      {lureX !== null && lureY !== null && !landed && <circle cx={lureX} cy={lureY} r="3.5" fill="#E6B45A" />}
      {landed && lureX !== null && showBobber && <g><circle cx={lureX} cy={WATER_Y + bobDy} r="5" fill="#d9534f" /><rect x={lureX - 5} y={WATER_Y + bobDy - 5} width="10" height="4" fill="#fff" /></g>}
      {landed && lureX !== null && !showBobber && <circle cx={lureX} cy={WATER_Y + 30} r="3" fill="#E6B45A" />}
      {(phase === 'fish' || phase === 'fight') && cueMove === 'down' && play.cue === 'rod tip' && <text x="70" y="30" fontSize="11" fill="#F5DDA8">rod tip bending!</text>}
      {fishNear && <text x={(landed ? cueX : (zone0 + zone1) / 2) + 6} y={WATER_Y + 46} fontSize="22">🐟</text>}
      {phase === 'fight' && <text x={BANK_X + 20 + (cueX - BANK_X - 20) * (dist / 100)} y={WATER_Y + 26} fontSize="24">🐟</text>}
      {phase === 'caught' && <text x="150" y={WATER_Y - 30} fontSize="34">🎣</text>}
    </svg>
  );

  const btn = 'py-3.5 rounded-xl text-sm font-semibold select-none touch-none';
  const meter = (value: number, lo: number, hi: number, label: string, danger = false) => (
    <div className="mb-2">
      <div className="text-[10px] uppercase tracking-[2px] text-[#7A98A8] mb-1">{label}</div>
      <div className="relative h-4 rounded-full bg-[#102233] overflow-hidden border border-[#1A3346]">
        {lo < hi && <div className="absolute top-0 h-full bg-[rgba(230,180,90,0.35)]" style={{ left: `${lo}%`, width: `${hi - lo}%` }} />}
        <div className={`absolute top-0 left-0 h-full ${danger && value > 75 ? 'bg-[#D9534F]' : 'bg-[#00e5c7]'}`} style={{ width: `${value}%` }} />
      </div>
    </div>
  );

  return (
    <div data-testid="rig-game">
      {done.length === LEVELS.length && phase === 'rig' && (
        <div className="bg-[rgba(34,165,89,0.1)] border border-[rgba(34,165,89,0.45)] rounded-2xl p-4 mb-3" data-testid="rig-finished">
          <div className="text-[#5BD38C] font-semibold text-sm">🏆 All {LEVELS.length} fish caught!</div>
          <div className="text-[13px] text-[#C8E4F0] leading-relaxed mt-1">You can rig, cast and fish for bass, crappie, bluegill, catfish, smallmouth and trout. Go back for 3 stars on any level.</div>
          <button onClick={() => { setDone([]); save(KEY, []); go(0); }} className="mt-3 text-[12px] text-[#7CCBE8] underline underline-offset-2">Play again from level 1</button>
        </div>
      )}

      <div className="flex gap-1.5 flex-wrap mb-3" aria-label="Levels">
        {LEVELS.map((l, i) => (
          <button key={l.id} onClick={() => go(i)} aria-label={`Level ${i + 1}`}
            className={`min-w-8 h-8 px-1 rounded-full text-[11px] font-semibold border ${i === idx ? 'border-[#00e5c7] text-[#00e5c7] bg-[rgba(0,229,199,0.1)]' : done.includes(l.id) ? 'border-[#22A559] text-[#5BD38C] bg-[rgba(34,165,89,0.12)]' : 'border-[#1e3a5f] text-[#7a8ea6] bg-[#152a4f]'}`}>
            {done.includes(l.id) ? (stars[l.id] ? '★'.repeat(stars[l.id]) : '✓') : i + 1}
          </button>
        ))}
      </div>

      <div className="bg-[#0c1822] border border-[#1A3346] rounded-2xl p-4 mb-3">
        <div className="text-[10px] uppercase tracking-[2px] text-[#7CCBE8] font-semibold">Level {idx + 1} of {LEVELS.length} · {level.fish} · {play.reel === 'fly' ? 'fly rod' : play.reel}</div>
        <div className="font-display text-xl tracking-wide text-[#C8E4F0] leading-tight mt-1">{level.title}</div>
        <div className="text-[13px] text-[#A8C8D8] leading-relaxed mt-1">{level.situation}</div>
        {onLearn && <button onClick={() => onLearn(level.id)} className="mt-2 text-[13px] font-semibold text-[#E6B45A] underline underline-offset-2">📖 Learn this rig first</button>}
        <div className="flex gap-3 mt-2 text-[11px] font-semibold">
          {(['rig', 'cast', 'fish'] as const).map((s, i) => {
            const cur = phase === s || (s === 'fish' && (phase === 'fight' || phase === 'rigFail')) || (s === 'rig' && false);
            const past = (s === 'rig' && phase !== 'rig') || (s === 'cast' && ['fish', 'fight', 'caught', 'rigFail'].includes(phase)) || (s === 'fish' && phase === 'caught');
            return <span key={s} className={cur ? 'text-[#00e5c7]' : past ? 'text-[#5BD38C]' : 'text-[#4A6878]'}>{past ? '✓' : `${i + 1}.`} {s === 'rig' ? 'Rig it' : s === 'cast' ? 'Cast it' : 'Fish it'}</span>;
          })}
        </div>
      </div>

      {phase !== 'rig' && <div className="mb-3">{scene}</div>}
      {msg && phase !== 'rig' && <div data-testid="game-msg" className={`text-[13px] leading-relaxed mb-3 px-1 ${msgBad ? 'text-[#F0C05A]' : 'text-[#C8E4F0]'}`}>{msg}</div>}

      {/* 1. Rig it */}
      {phase === 'rig' && (
        <>
          <div className="bg-[#060b10] border border-[#1A3346] rounded-2xl p-4 mb-3">
            <div className="text-[11px] text-[#7A98A8] mb-2">🎣 Rod tip</div>
            <div className="border-l-2 border-dashed border-[#4A6878] ml-2 pl-4 space-y-2 min-h-[48px]" aria-label="Your rig">
              {built.length === 0 && <div className="text-[12px] text-[#4A6878] py-2">Tap pieces below to put them on your line, top to bottom.</div>}
              {built.map((id, i) => (
                <button key={`${id}-${i}`} onClick={() => setBuilt(b => b.filter((_, j) => j !== i))}
                  className="w-full text-left flex items-center gap-2 px-3 py-2 rounded-xl bg-[#0c1822] border border-[rgba(186,232,255,0.25)] text-[13px] text-[#E8F4FA]">
                  <span className="text-base">{PIECES[id].icon}</span> {PIECES[id].label} <span className="ml-auto text-[11px] text-[#4A6878]">✕</span>
                </button>
              ))}
            </div>
          </div>
          <div className="text-[11px] uppercase tracking-[2px] text-[#7A98A8] font-semibold mb-2">Pieces</div>
          <div className="flex flex-wrap gap-2 mb-3" aria-label="Pieces">
            {tray.map(id => (
              <button key={id} onClick={() => setBuilt(b => [...b, id])} disabled={built.includes(id)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border text-[12px] ${built.includes(id) ? 'border-[#1A3346] text-[#4A6878] opacity-50' : 'border-[#1e3a5f] bg-[#152a4f] text-[#C8E4F0]'}`}>
                <span>{PIECES[id].icon}</span> {PIECES[id].label}
              </button>
            ))}
          </div>
          <button onClick={toCast} disabled={!built.length} className={`${btn} w-full bg-[#00e5c7] text-[#06201c] disabled:opacity-40`}>Rigged up: go cast it →</button>
        </>
      )}

      {/* 2. Cast it */}
      {phase === 'cast' && (
        <>
          {meter(power, win0, win1, 'Cast power (let go in the gold zone)')}
          <div className="grid grid-cols-2 gap-2">
            {play.reel === 'spinning' && (
              needClose
                ? <button onClick={closeBail} className={`${btn} col-span-2 bg-[#E6B45A] text-[#1a1206]`}>Close the bail</button>
                : <button onClick={() => { setBailOpen(true); say('Bail open, finger on the line. Now press and hold to swing, let go to cast.'); }} disabled={bailOpen || lureX !== null}
                    className={`${btn} ${bailOpen ? 'border border-[#1A3346] text-[#5BD38C]' : 'col-span-2 bg-[#1E7FD8] text-white'}`}>{bailOpen ? '✓ Bail open' : 'Step 1: Open the bail'}</button>
            )}
            {play.reel === 'baitcaster' && thumbOpen && (
              <button onClick={() => { if (thumbed.current) return; thumbed.current = true; setThumbOpen(false); judgeCast(lastPower.current); }} className={`${btn} col-span-2 bg-[#D9534F] text-white animate-pulse`}>👍 THUMB!</button>
            )}
            {!needClose && !thumbOpen && (play.reel !== 'spinning' || bailOpen || lureX !== null) && (
              <button
                onPointerDown={startCharge} onPointerUp={release} onPointerLeave={release} onContextMenu={e => e.preventDefault()}
                disabled={lureX !== null}
                className={`${btn} ${play.reel === 'spinning' ? '' : 'col-span-2'} bg-[#1E7FD8] text-white disabled:opacity-40`}>
                {charging ? 'Let go!' : play.reel === 'fly' ? 'Hold, then let go (roll cast)' : 'Hold to swing, let go to cast'}
              </button>
            )}
          </div>
        </>
      )}

      {/* 3. Fish it */}
      {phase === 'fish' && rigResult?.correct !== false && (
        <div className="grid grid-cols-2 gap-2">
          {play.retrieve === 'steady' || play.retrieve === 'drag' ? (
            <button onClick={crank} className={`${btn} bg-[#1E7FD8] text-white`}>🔄 Crank</button>
          ) : play.retrieve === 'liftDrop' ? (
            <button onClick={lift} className={`${btn} bg-[#1E7FD8] text-white`}>⬆️ Lift the rod</button>
          ) : play.retrieve === 'shake' ? (
            <>
              <button onClick={shake} className={`${btn} bg-[#1E7FD8] text-white`}>〰️ Shake the tip</button>
              <button onClick={reelAway} className={`${btn} border border-[#1A3346] text-[#A8C8D8]`}>🔄 Reel</button>
            </>
          ) : play.retrieve === 'bottomWait' ? (
            <button onClick={justReel} className={`${btn} bg-[#1E7FD8] text-white`}>🔄 Just reel</button>
          ) : (
            <div className="text-[12px] text-[#7A98A8] self-center">Watch the {play.cue}…</div>
          )}
          <button onClick={setHook} className={`${btn} ${bite ? 'bg-[#E6B45A] text-[#1a1206] animate-pulse' : 'border border-[#1A3346] text-[#BAE8FF]'}`}>
            {play.retrieve === 'bottomWait' ? '💥 Jerk to set the hook' : '💥 Set the hook'}
          </button>
          {msgBad && !bite && (play.retrieve === 'wait' || play.retrieve === 'bottomWait' || /Too slow|reeled the drop/.test(msg)) && (
            <button onClick={startFishing} className={`${btn} col-span-2 border border-[#1A3346] text-[#BAE8FF]`}>Try again</button>
          )}
        </div>
      )}

      {/* Fight */}
      {phase === 'fight' && (
        <>
          {meter(100 - dist, 0, 0, 'Fish coming in')}
          {meter(tension, 0, 0, 'Line tension (let go before it turns red)', true)}
          <button
            onPointerDown={() => { holding.current = true; }} onPointerUp={() => { holding.current = false; }} onPointerLeave={() => { holding.current = false; }} onContextMenu={e => e.preventDefault()}
            className={`${btn} w-full bg-[#1E7FD8] text-white`}>Hold to reel</button>
        </>
      )}

      {/* Wrong rig: what happened */}
      {phase === 'rigFail' && rigResult && (
        <div className="rounded-2xl p-4 mb-3 border bg-[rgba(224,162,27,0.08)] border-[rgba(224,162,27,0.4)]" data-testid="rig-result">
          <div className="font-semibold text-sm mb-1 text-[#F0C05A]">The fish swam off. Your rig was the problem:</div>
          {rigResult.notes.map(n => <div key={n} className="text-[13px] text-[#C8E4F0] leading-relaxed">{n}</div>)}
          <button onClick={() => { clearTimers(); setPhase('rig'); say(''); resetCast(); }} className={`${btn} w-full mt-3 bg-[#00e5c7] text-[#06201c]`}>Fix my rig</button>
        </div>
      )}

      {/* Caught */}
      {phase === 'caught' && (
        <div className="rounded-2xl p-4 mb-3 border bg-[rgba(34,165,89,0.1)] border-[rgba(34,165,89,0.45)]" data-testid="rig-caught">
          <div className="font-semibold text-[15px] text-[#5BD38C]">🎣 You caught a {play.catchName}!</div>
          <div className="text-[20px] text-[#E6B45A] my-1" aria-label={`${stars[level.id] ?? 1} stars`}>{'★'.repeat(starsFor(tries.current.rig, tries.current.cast, tries.current.fish))}<span className="text-[#2A4A60]">{'★'.repeat(3 - starsFor(tries.current.rig, tries.current.cast, tries.current.fish))}</span></div>
          <div className="text-[13px] text-[#A8C8D8] leading-relaxed">{level.lesson}</div>
          <div className="grid grid-cols-2 gap-2 mt-3">
            <button onClick={() => go(idx)} className={`${btn} border border-[#1A3346] text-[#BAE8FF]`}>Play again</button>
            {idx < LEVELS.length - 1
              ? <button onClick={() => go(idx + 1)} className={`${btn} bg-[#1E7FD8] text-white`}>Next level →</button>
              : <button onClick={() => go(Math.max(0, LEVELS.findIndex(l => !done.includes(l.id))))} className={`${btn} bg-[#1E7FD8] text-white`}>{done.length === LEVELS.length ? 'Back to level 1' : 'A level you haven\'t done →'}</button>}
          </div>
        </div>
      )}
    </div>
  );
}
