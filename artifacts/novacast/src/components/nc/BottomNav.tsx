import { Home, Map as MapIcon, FileText, Briefcase, BookOpen } from 'lucide-react';

export type NavKey = 'home' | 'recon' | 'plan' | 'tackle' | 'learn';

const ITEMS: { key: NavKey; label: string; Icon: typeof Home }[] = [
  { key: 'home', label: 'Home', Icon: Home },
  { key: 'recon', label: 'Recon', Icon: MapIcon },
  { key: 'plan', label: 'Game Plan', Icon: FileText },
  { key: 'tackle', label: 'Tacklebox', Icon: Briefcase },
  { key: 'learn', label: 'Learn', Icon: BookOpen },
];

export default function BottomNav({ active, onSelect }: { active: NavKey; onSelect: (k: NavKey) => void }) {
  return (
    <nav className="nc-bottom-nav" aria-label="Main">
      <div className="nc-bottom-nav-inner">
        {ITEMS.map(({ key, label, Icon }) => (
          <button
            key={key}
            className={`nc-nav-item ${active === key ? 'active' : ''}`}
            aria-current={active === key ? 'page' : undefined}
            onClick={() => onSelect(key)}
          >
            <Icon strokeWidth={active === key ? 2.4 : 2} />
            {label}
          </button>
        ))}
      </div>
    </nav>
  );
}
