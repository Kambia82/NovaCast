// "Use your own AI instead (free)": copy a ready-made coaching message for
// ChatGPT, Gemini or Claude. Used in Cast, Plan and the Coach screen.

import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { AI_APPS, copyText } from './lib/aiPrompt';

export default function OwnAiCard({ aiPromptText, startOpen = false }: { aiPromptText: string; startOpen?: boolean }) {
  const [ownAiOpen, setOwnAiOpen] = useState(startOpen);
  const [ownAiCopied, setOwnAiCopied] = useState<'' | 'ok' | 'fail'>('');
  return (
      <div className="bg-[#0c1822] border border-[#1A3346] rounded-2xl p-4">
        <button onClick={() => { setOwnAiOpen(v => !v); setOwnAiCopied(''); }} className="w-full text-left bg-transparent border-none cursor-pointer p-0 flex items-center justify-between">
          <span>
            <span className="block text-sm font-semibold text-[#C8E4F0]">Use your own AI instead (free)</span>
            <span className="block text-xs text-[#4A6878] leading-relaxed">Copy a ready-made message for ChatGPT, Gemini or Claude, then talk to it in its voice mode.</span>
          </span>
          <ChevronDown className={`w-4 h-4 text-[#4A6878] shrink-0 transition-transform ${ownAiOpen ? 'rotate-180' : ''}`} />
        </button>
        {ownAiOpen && (
          <div className="mt-3 space-y-2">
            <button onClick={async () => setOwnAiCopied((await copyText(aiPromptText)) ? 'ok' : 'fail')}
              className="w-full py-2.5 rounded-xl bg-[rgba(186,232,255,0.1)] border border-[rgba(186,232,255,0.3)] text-[#BAE8FF] text-xs font-semibold cursor-pointer">
              {ownAiCopied === 'ok' ? 'Copied! Now open your AI and paste it' : 'Copy the message'}
            </button>
            {ownAiCopied === 'fail' && <div className="text-[11px] text-[#E6B45A]">Couldn't copy on this phone. Press and hold the text below to copy it.</div>}
            <div className="grid grid-cols-3 gap-1.5">
              {AI_APPS.map(a => (
                <a key={a.name} href={a.url(aiPromptText)} target="_blank" rel="noreferrer" onClick={() => { copyText(aiPromptText); setOwnAiCopied('ok'); }}
                  className="py-2 rounded-xl border border-[#1A3346] text-[#7CCBE8] text-xs font-semibold text-center no-underline">Open {a.name}</a>
              ))}
            </div>
            <div className="text-[11px] text-[#4A6878] leading-relaxed">
              ChatGPT and Claude open with the message filled in. In Gemini, paste it. For hands-free, use the app's voice mode (Gemini Live, ChatGPT Voice, Claude voice). You sign in to your own AI; FishINtuition doesn't send it anything.
            </div>
            <textarea readOnly value={aiPromptText} rows={6} className="w-full bg-[#060b10] border border-[#1A3346] rounded-xl text-[#A8C8D8] text-[11px] p-2.5 leading-relaxed" aria-label="Message for your own AI" />
          </div>
        )}
      </div>
  );
}
