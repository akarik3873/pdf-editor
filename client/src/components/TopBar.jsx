import '../styles/TopBar.css';

export default function TopBar({ onBack, title = 'Annotate' }) {
  return (
    <header className="topbar">
      <button
        type="button"
        className="topbar__back"
        aria-label="Back"
        onClick={onBack}
      >
        {'\u2039'}
      </button>
      <div className="topbar__mode" role="button" tabIndex={0}>
        <span>{title}</span>
        <span className="topbar__mode-chevrons" aria-hidden="true">
          <span>{'\u25B2'}</span>
          <span>{'\u25BC'}</span>
        </span>
      </div>
      <button type="button" className="topbar__kebab" aria-label="More">
        {'\u22EF'}
      </button>
    </header>
  );
}
