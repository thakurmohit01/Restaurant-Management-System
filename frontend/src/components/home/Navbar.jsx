import { useEffect, useState } from "react";

const NAV_LINKS = [
  { href: "#menu", label: "Menu" },
  { href: "#about", label: "About" },
  { href: "#gallery", label: "Gallery" },
  { href: "#reviews", label: "Reviews" },
  { href: "#visit", label: "Contact" },
];

export function Navbar({ cfg }) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <div className="phulkari-top-trim" aria-hidden="true" />
      <div className={"site-nav-wrap" + (scrolled ? " scrolled" : "")}>
        <div className="site-nav">
          <a className="site-brand" href="/">
            <span className="site-brand-title">✺ {cfg.name}</span>
            <span className="site-brand-sub">{cfg.area}</span>
          </a>

          <div
            className="site-nav-links"
            role="navigation"
            aria-label="Primary"
          >
            {NAV_LINKS.map((item) => (
              <a key={item.href} href={item.href}>
                {item.label}
              </a>
            ))}
            <a className="button button-turmeric" href="#booking">
              Book a Table
            </a>
          </div>

          <div className="site-nav-mobile-actions">
            <a className="button button-turmeric" href="#booking">
              Book a Table
            </a>
            <button
              type="button"
              className="light"
              aria-expanded={open}
              aria-controls="mobile-nav-drawer"
              aria-label={open ? "Close menu" : "Open menu"}
              onClick={() => setOpen((v) => !v)}
            >
              {open ? "✕" : "☰"}
            </button>
          </div>
        </div>

        {open && (
          <div id="mobile-nav-drawer" className="mobile-drawer">
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
              >
                {item.label}
              </a>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
