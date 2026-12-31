export function LoadingState({ label = "Loading data…" }) {
  return (
    <div className="panel state-box">
      <h3>{label}</h3>
      <p>Fetching records from the database.</p>
    </div>
  );
}

export function EmptyState({ title, message, action }) {
  return (
    <div className="panel state-box">
      <h3>{title}</h3>
      <p>{message}</p>
      {action && <div style={{ marginTop: 14 }}>{action}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="panel state-box">
      <h3>Something went wrong</h3>
      <p>{message}</p>
      {onRetry && (
        <div style={{ marginTop: 14 }}>
          <button type="button" className="btn" onClick={onRetry}>
            Try again
          </button>
        </div>
      )}
    </div>
  );
}
