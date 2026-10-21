// Simple, recognisable silhouettes for lure/tackle types — an icon set, not
// product photos. The type is inferred from the name the app already uses
// (e.g. "Texas-Rigged Worm", "Square-Bill Crankbait"); anything unrecognised
// falls back to a hook. Colour comes from a colour word in the name when there
// is one, else the type's default.

type LureKind =
  | 'crankbait' | 'jerkbait' | 'topwater' | 'frog' | 'spinnerbait' | 'chatterbait'
  | 'jig' | 'worm' | 'craw' | 'swimbait' | 'spoon' | 'spinner' | 'bobber' | 'hook';

const KIND_RULES: [RegExp, LureKind][] = [
  [/frog|toad/i, 'frog'],
  [/popper|walk|spook|buzz|topwater|prop/i, 'topwater'],
  [/chatter|bladed jig|vibrat/i, 'chatterbait'],
  [/spinnerbait/i, 'spinnerbait'],
  [/inline|rooster|mepps|spinner\b/i, 'spinner'],
  [/jerk|minnow|stick ?bait/i, 'jerkbait'],
  [/crank|square|lipless|rattle trap|rat-l|shad rap/i, 'crankbait'],
  [/swimbait|paddle|keitech|swim/i, 'swimbait'],
  [/spoon/i, 'spoon'],
  [/craw|creature|beaver/i, 'craw'],
  [/jig/i, 'jig'],
  [/worm|senko|texas|carolina|wacky|ned|drop ?shot|soft plastic|plastic|trick|finesse|grub/i, 'worm'],
  [/bobber|float|cork/i, 'bobber'],
];

const COLOR_WORDS: [RegExp, string][] = [
  [/chartreuse/i, '#C7F23A'],
  [/green pumpkin|pumpkin/i, '#6B7A32'],
  [/watermelon/i, '#5E8A4A'],
  [/black|june ?bug/i, '#3B3355'],
  [/white|pearl|shad/i, '#E6ECF2'],
  [/red|crawfish/i, '#D9534F'],
  [/blue/i, '#4F8BE8'],
  [/purple|plum/i, '#8A5CC8'],
  [/orange|fire ?tiger/i, '#F28A30'],
  [/brown/i, '#8A6240'],
  [/gold/i, '#E3B341'],
  [/silver|chrome/i, '#C9D3DE'],
];

const DEFAULT_FILL: Record<LureKind, string> = {
  crankbait: '#F28A30', jerkbait: '#C9D3DE', topwater: '#E6ECF2', frog: '#6FA84A',
  spinnerbait: '#E6ECF2', chatterbait: '#6B7A32', jig: '#3B3355', worm: '#5E8A4A',
  craw: '#8A6240', swimbait: '#C9D3DE', spoon: '#E3B341', spinner: '#E3B341',
  bobber: '#D9534F', hook: '#C9D3DE',
};

export function lureKind(name: string): LureKind {
  for (const [re, k] of KIND_RULES) if (re.test(name)) return k;
  return 'hook';
}

function fillFor(name: string, kind: LureKind): string {
  for (const [re, c] of COLOR_WORDS) if (re.test(name)) return c;
  return DEFAULT_FILL[kind];
}

const HOOK = 'M0 0 v5 a3 3 0 0 0 6 0';

function Shape({ kind, fill }: { kind: LureKind; fill: string }) {
  const metal = '#C9D3DE';
  const line = 'rgb(var(--nc-bg))';
  switch (kind) {
    case 'crankbait':
      return (<g>
        <path d="M8 16 L2 21 L5 13 Z" fill={metal} opacity="0.8" />
        <ellipse cx="22" cy="14" rx="14" ry="7" fill={fill} />
        <circle cx="12" cy="12.5" r="1.8" fill={line} />
        <path d="M36 14 l5 -1.5 l-1 3 z" fill={fill} />
        <path transform="translate(19 21)" d={HOOK} stroke={metal} strokeWidth="1.3" fill="none" />
      </g>);
    case 'jerkbait':
      return (<g>
        <path d="M5 14 L1 16 L4 12 Z" fill={metal} opacity="0.8" />
        <path d="M5 14 Q 22 5 41 13 L 46 9 L 45 18 L 41 15 Q 22 22 5 14 Z" fill={fill} />
        <circle cx="10" cy="13" r="1.5" fill={line} />
        <path transform="translate(16 18)" d={HOOK} stroke={metal} strokeWidth="1.2" fill="none" />
        <path transform="translate(30 18)" d={HOOK} stroke={metal} strokeWidth="1.2" fill="none" />
      </g>);
    case 'topwater':
      return (<g>
        <path d="M6 10 Q 4 14 6 18 Q 24 22 40 15 L 46 12 L 40 12 Q 24 6 6 10 Z" fill={fill} />
        <ellipse cx="6" cy="14" rx="2" ry="4" fill={line} opacity="0.6" />
        <circle cx="11" cy="12.5" r="1.4" fill={line} />
        <path transform="translate(20 19)" d={HOOK} stroke={metal} strokeWidth="1.2" fill="none" />
      </g>);
    case 'frog':
      return (<g>
        <ellipse cx="18" cy="14" rx="11" ry="7" fill={fill} />
        <circle cx="12" cy="9" r="2.4" fill={fill} /><circle cx="12" cy="9" r="1" fill={line} />
        <circle cx="12" cy="19" r="2.4" fill={fill} /><circle cx="12" cy="19" r="1" fill={line} />
        <path d="M28 12 L44 7 M28 16 L44 21" stroke={fill} strokeWidth="2" strokeLinecap="round" />
      </g>);
    case 'spinnerbait':
      return (<g>
        <path d="M8 18 L22 6 L38 10" stroke={metal} strokeWidth="1.3" fill="none" />
        <ellipse cx="38" cy="10" rx="6" ry="3" transform="rotate(-20 38 10)" fill="#E3B341" />
        <circle cx="10" cy="17" r="3.2" fill={fill} />
        <path d="M12 17 Q 22 15 30 20 M12 18 Q 22 18 30 23 M12 16 Q 22 13 29 16" stroke={fill} strokeWidth="1.6" fill="none" />
      </g>);
    case 'chatterbait':
      return (<g>
        <path d="M2 11 L9 8 L11 14 L4 17 Z" fill={metal} />
        <circle cx="13" cy="13" r="3.2" fill={fill} />
        <path d="M15 13 Q 28 10 42 15 M15 14 Q 28 15 42 19 M15 12 Q 28 7 40 10" stroke={fill} strokeWidth="1.6" fill="none" />
        <path transform="translate(26 17)" d={HOOK} stroke={metal} strokeWidth="1.2" fill="none" />
      </g>);
    case 'jig':
      return (<g>
        <circle cx="9" cy="12" r="5" fill={fill} />
        <path d="M13 11 Q 28 6 44 10 M13 12 Q 28 12 44 15 M13 14 Q 28 18 42 20 M13 13 Q 26 15 40 23" stroke={fill} strokeWidth="1.5" fill="none" />
        <path d="M9 7 Q 9 2 14 2" stroke={metal} strokeWidth="1.3" fill="none" />
      </g>);
    case 'craw':
      return (<g>
        <path d="M8 14 Q 20 8 32 12 Q 20 20 8 14 Z" fill={fill} />
        <path d="M32 12 Q 40 4 46 7 Q 40 10 34 12 M32 13 Q 40 21 46 19 Q 40 16 34 14" fill={fill} />
        <path d="M8 14 L2 11 M8 14 L2 17" stroke={fill} strokeWidth="1.2" />
      </g>);
    case 'worm':
      return (<g>
        <path d="M4 14 C 10 6, 16 22, 23 14 S 36 6, 44 13" stroke={fill} strokeWidth="5" strokeLinecap="round" fill="none" />
        <circle cx="5" cy="13" r="0.9" fill={line} />
      </g>);
    case 'swimbait':
      return (<g>
        <path d="M4 14 Q 16 4 32 12 L 38 12 Q 44 6 46 8 Q 44 14 46 20 Q 44 22 38 16 L 32 16 Q 16 24 4 14 Z" fill={fill} />
        <circle cx="10" cy="12.5" r="1.5" fill={line} />
      </g>);
    case 'spoon':
      return (<g>
        <path d="M8 14 Q 20 4 38 12 Q 20 24 8 14 Z" fill={fill} />
        <path d="M38 12 L44 13" stroke={metal} strokeWidth="1.3" />
        <path transform="translate(40 13)" d={HOOK} stroke={metal} strokeWidth="1.2" fill="none" />
      </g>);
    case 'spinner':
      return (<g>
        <path d="M2 14 L44 14" stroke={metal} strokeWidth="1.2" />
        <ellipse cx="14" cy="10" rx="6" ry="3.5" transform="rotate(-25 14 10)" fill={fill} />
        <rect x="20" y="11" width="12" height="6" rx="3" fill={metal} />
        <path d="M32 14 Q 38 10 44 12 M32 14 Q 38 18 44 16" stroke="#D9534F" strokeWidth="1.5" fill="none" />
      </g>);
    case 'bobber':
      return (<g>
        <circle cx="24" cy="14" r="8" fill="#E6ECF2" />
        <path d="M16 14 A 8 8 0 0 1 32 14 Z" fill={fill} />
        <path d="M24 2 V6 M24 22 V26" stroke={metal} strokeWidth="1.3" />
      </g>);
    default:
      return (<g>
        <path d="M24 3 V17 a6 6 0 0 1 -12 0 V14" stroke={fill} strokeWidth="2" fill="none" strokeLinecap="round" />
        <circle cx="24" cy="3" r="1.6" fill="none" stroke={fill} strokeWidth="1.2" />
        <path d="M12 14 L14 16" stroke={fill} strokeWidth="2" strokeLinecap="round" />
      </g>);
  }
}

export default function LureIcon({ name, className = 'w-12 h-7' }: { name: string; className?: string }) {
  const kind = lureKind(name);
  return (
    <svg viewBox="0 0 48 28" className={className} role="img" aria-label={`${kind} icon`}>
      <Shape kind={kind} fill={fillFor(name, kind)} />
    </svg>
  );
}

/** Lure icon on a tile — the standard way lures appear in lists. */
export function LureTile({ name, size = 'md' }: { name: string; size?: 'sm' | 'md' }) {
  const box = size === 'sm' ? 'w-11 h-11' : 'w-14 h-14';
  const icon = size === 'sm' ? 'w-9 h-6' : 'w-12 h-7';
  return (
    <div className={`${box} shrink-0 rounded-xl bg-nc-surface-2 border border-nc-border flex items-center justify-center`}>
      <LureIcon name={name} className={icon} />
    </div>
  );
}
