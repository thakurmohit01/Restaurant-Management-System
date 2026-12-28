export function Brand({ cfg }) {
  return (
    <a className="brand" href="/">
      <span className="brand-mark" aria-hidden="true">
        ✺
      </span>{" "}
      {cfg.name}
    </a>
  );
}
