import '../styles/BottomNav.css';

export default function BottomNav({ active = 'ai', onSelect }) {
  const items = [
    { id: 'grid',   label: 'Library', glyph: '\u25A6' },
    { id: 'search', label: 'Search',  glyph: '\u2315' },
    { id: 'ai',     label: 'AI',      glyph: 'AI', variant: 'ai' },
    { id: 'book',   label: 'Reader',  glyph: '\u{1F4D6}' },
    { id: 'news',   label: 'News',    glyph: '\u{1F5DE}' },
  ];
  return (
    <nav className="bottomnav" aria-label="Primary">
      {items.map((it) => {
        if (it.variant === 'ai') {
          return (
            <button
              key={it.id}
              type="button"
              className="bottomnav__btn bottomnav__btn--ai"
              aria-label={it.label}
              aria-current={active === it.id ? 'page' : undefined}
              onClick={() => onSelect && onSelect(it.id)}
            >
              <span className="ai-badge">{it.glyph}</span>
              <span className="ai-label">NEW</span>
            </button>
          );
        }
        return (
          <button
            key={it.id}
            type="button"
            className="bottomnav__btn"
            aria-label={it.label}
            aria-current={active === it.id ? 'page' : undefined}
            onClick={() => onSelect && onSelect(it.id)}
          >
            <span className="icon" aria-hidden="true">{it.glyph}</span>
          </button>
        );
      })}
    </nav>
  );
}
