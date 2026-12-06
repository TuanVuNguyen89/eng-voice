// A failed load: says what could not be loaded and offers to try again.
export default function LoadError({ what, message, onRetry }) {
  return (
    <div className="load-error" role="alert">
      <span>
        Could not load {what}
        {message ? `: ${message}` : '.'}
      </span>
      <button type="button" className="ghost" onClick={onRetry}>
        Try again
      </button>
    </div>
  );
}
