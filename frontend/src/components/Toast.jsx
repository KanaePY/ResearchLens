export function Banner({ message, type = "success", onDismiss }) {
  if (!message) return null;
  return (
    <div className={`banner ${type}`} role={type === "error" ? "alert" : "status"}>
      <span>{message}</span>
      {onDismiss && (
        <button type="button" className="btn-link" onClick={onDismiss} aria-label="Dismiss message">
          Dismiss
        </button>
      )}
    </div>
  );
}
