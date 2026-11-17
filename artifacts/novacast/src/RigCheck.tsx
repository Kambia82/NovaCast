// "Check my rig": take a photo of your hook/bobber/weight setup and send it,
// with a ready-made question, to your own AI app (ChatGPT, Gemini, Claude)
// through the phone's share menu. Free: FishINtuition sends nothing itself.
// Where sharing a photo isn't supported, the question is copied and the
// angler attaches the photo in their AI app.

import { useRef, useState } from 'react';
import { Camera } from 'lucide-react';
import { copyText } from './lib/aiPrompt';

export function rigQuestion(o: { fish?: string | null; onLine?: string; reel?: string | null; bait?: string; rigAdvice?: string; water?: string }): string {
  const parts = [
    "Here's a photo of my fishing rig. Is it rigged right? Please answer in a few short steps I can follow at the water.",
    o.fish && o.fish !== 'anything' ? `I'm fishing for ${o.fish}${o.water ? ` at ${o.water}` : ''}.` : o.water ? `I'm fishing at ${o.water}.` : '',
    o.onLine ? `I'm trying to fish: ${o.onLine}.` : "I'm not sure what I should tie on yet.",
    o.reel ? `Reel: ${o.reel}.` : '',
    o.bait ? `Bait: ${o.bait}.` : '',
    o.rigAdvice ? `My fishing app suggests: ${o.rigAdvice}` : '',
    'Check the hook size and type, where the bobber and weight are, the knot, and anything that looks wrong. If you can\'t tell something from the photo, say so.',
  ];
  return parts.filter(Boolean).join(' ');
}

export default function RigCheck({ question }: { question: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<'' | 'shared' | 'copied' | 'nofile'>('');
  const [preview, setPreview] = useState('');

  const onPhoto = async (file: File | undefined) => {
    if (!file) return;
    setPreview(URL.createObjectURL(file));
    const data = { files: [file], text: question, title: 'Check my rig' } as ShareData;
    try {
      if (navigator.canShare && navigator.canShare(data)) {
        await navigator.share(data);
        setStatus('shared');
        return;
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return; // closed the share menu
    }
    // No photo sharing on this phone/browser: copy the question instead.
    setStatus((await copyText(question)) ? 'copied' : 'nofile');
  };

  return (
    <div className="bg-[#0c1822] border border-[#1A3346] rounded-2xl p-4">
      <div className="text-sm font-semibold text-[#C8E4F0] mb-1">Check my rig with a photo (free)</div>
      <div className="text-xs text-[#4A6878] leading-relaxed mb-2">
        Snap your hook, bobber and weight. Your phone's share menu opens: pick ChatGPT, Gemini or Claude and it checks your setup.
      </div>
      <input ref={input} type="file" accept="image/*" capture="environment" className="hidden" aria-label="Rig photo"
        onChange={e => onPhoto(e.target.files?.[0])} />
      <button onClick={() => { setStatus(''); input.current?.click(); }}
        className="w-full py-2.5 rounded-xl bg-[rgba(186,232,255,0.1)] border border-[rgba(186,232,255,0.3)] text-[#BAE8FF] text-xs font-semibold cursor-pointer flex items-center justify-center gap-1.5">
        <Camera className="w-4 h-4" /> Take a photo of my rig
      </button>
      {preview && <img src={preview} alt="Your rig" className="mt-2 w-full max-h-48 object-contain rounded-xl border border-[#1A3346]" />}
      {status === 'shared' && <div className="text-[11px] text-[#7CCBE8] mt-2">Sent to your AI app with the question. Check its answer there.</div>}
      {status === 'copied' && (
        <div className="text-[11px] text-[#E6B45A] mt-2 leading-relaxed">
          This phone can't share the photo straight to an app, so the question is copied. Open ChatGPT, Gemini or Claude, attach the photo from your gallery, and paste the question.
        </div>
      )}
      {status === 'nofile' && <div className="text-[11px] text-[#E6B45A] mt-2">Couldn't share or copy here. Open your AI app, attach the photo, and ask: "Is this rigged right?"</div>}
    </div>
  );
}
