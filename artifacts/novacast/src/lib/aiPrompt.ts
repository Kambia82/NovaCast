// "Use your own AI": builds one message the angler pastes into ChatGPT, Gemini
// or Claude (free in their own apps, with voice mode for hands-free). Only
// includes what FishINtuition actually knows; nothing is sent anywhere by us.

export interface PromptInput {
  waterName?: string;
  waterKind?: string | null;
  waterAcres?: number | null;
  lat?: number | null;
  lon?: number | null;
  weather?: string;
  conditions?: string;
  fish?: string | null;
  reel?: string | null;
  bait?: string;
  whereToStart?: string;
  onLine?: string;
  rig?: string;
  plan?: string[];
  gear?: string[];
}

const nice = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function buildAiPrompt(i: PromptInput, now: Date = new Date()): string {
  const lines: string[] = [];
  const water = [i.waterName, i.waterKind && `(${i.waterKind.toLowerCase()}${typeof i.waterAcres === 'number' && i.waterAcres > 0 ? `, about ${i.waterAcres < 10 ? i.waterAcres.toFixed(1) : Math.round(i.waterAcres)} acres` : ''})`].filter(Boolean).join(' ');
  if (water) lines.push(`- Water: ${water}`);
  if (typeof i.lat === 'number' && typeof i.lon === 'number') lines.push(`- Rough location: ${i.lat.toFixed(2)}, ${i.lon.toFixed(2)}`);
  lines.push(`- Right now: ${now.toLocaleString([], { weekday: 'long', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' })}`);
  if (i.weather) lines.push(`- Weather: ${i.weather}`);
  else if (i.conditions) lines.push(`- Conditions: ${i.conditions}`);
  if (i.fish && i.fish !== 'anything') lines.push(`- Fishing for: ${i.fish}`);
  if (i.reel) lines.push(`- Reel: ${nice(i.reel)}`);
  if (i.bait) lines.push(`- Bait: ${i.bait}`);
  if (i.whereToStart) lines.push(`- Where my app says to start: ${i.whereToStart}`);
  if (i.onLine) lines.push(`- On my line right now: ${i.onLine}${i.rig ? ` (${i.rig})` : ''}`);
  if (i.plan?.length) lines.push(`- My plan: ${i.plan.join('; ')}`);
  if (i.gear?.length) lines.push(`- Gear I have: ${i.gear.slice(0, 12).join('; ')}`);
  return [
    "I'm fishing right now and I'd like you to be my fishing coach. My hands are busy, so keep answers short, friendly and easy to follow by ear, like a fishing buddy standing next to me.",
    '',
    "Here's my situation:",
    ...lines,
    '',
    "Please don't make up facts about this exact water, like its depth, stocking or local rules. If you need something only I can see (water color, wind on the water, where the weeds are), ask me one short question.",
    '',
    'Start by telling me the very first thing to do, then wait for my questions.',
  ].join('\n');
}

export const AI_APPS: { name: string; url: (prompt: string) => string; prefills: boolean }[] = [
  { name: 'ChatGPT', url: p => `https://chatgpt.com/?q=${encodeURIComponent(p)}`, prefills: true },
  { name: 'Gemini', url: () => 'https://gemini.google.com/app', prefills: false },
  { name: 'Claude', url: p => `https://claude.ai/new?q=${encodeURIComponent(p)}`, prefills: true },
];

/** Copy text to the clipboard; falls back to a hidden text box on older phones. */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch { return false; }
  }
}
