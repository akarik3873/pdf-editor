export default function PageIndicator({ current, total }) {
  if (!total) return null;
  return (
    <div className="page-indicator" aria-live="polite">
      {current} of {total}
    </div>
  );
}
