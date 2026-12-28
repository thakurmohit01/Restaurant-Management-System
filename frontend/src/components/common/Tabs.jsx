export function Tabs({ choices, value, onChange }) {
  return (
    <nav>
      {choices.map((c) => (
        <button
          key={c}
          className={c === value ? "" : "light"}
          onClick={() => onChange(c)}
        >
          {c}
        </button>
      ))}
    </nav>
  );
}
