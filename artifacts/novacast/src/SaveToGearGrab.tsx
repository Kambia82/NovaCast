// Small "Save to Gear Grab" toggle for a lure or bait the angler doesn't have yet.
// Saved items show up in Gear Grab under "Saved for later".

import { ShoppingCart } from 'lucide-react';

export default function SaveToGearGrab({ name, saved, onToggle }: { name: string; saved: boolean; onToggle: (name: string) => void }) {
  return (
    <button onClick={() => onToggle(name)} aria-label={saved ? `Remove ${name} from Gear Grab` : `Save ${name} to Gear Grab`}
      className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-1 rounded-full border bg-transparent cursor-pointer ${saved ? 'border-[rgba(230,180,90,0.5)] text-[#E6B45A]' : 'border-[#1A3346] text-[#4A6878] hover:text-[#7CCBE8]'}`}>
      <ShoppingCart className="w-3 h-3" /> {saved ? 'In Gear Grab' : 'Save to Gear Grab'}
    </button>
  );
}
