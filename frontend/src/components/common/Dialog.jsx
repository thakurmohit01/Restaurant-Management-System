import { useEffect, useRef } from "react";

export function Dialog({ close, children, error }) {
  const ref = useRef(null);
  useEffect(() => {
    ref.current.showModal();
  }, []);
  return (
    <dialog ref={ref} onCancel={close}>
      <button className="light close" onClick={close} aria-label="Close">
        ×
      </button>
      {children}
      {error && <p role="alert">{error}</p>}
    </dialog>
  );
}
