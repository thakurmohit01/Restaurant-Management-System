import { useEffect, useId, useRef, useState } from "react";

export function ThemedSelect({
  id,
  name,
  value,
  options,
  onChange,
  placeholder = "Select an option",
  ariaLabel,
  ariaInvalid,
  ariaDescribedBy,
  required = false,
  compact = false,
  className = "",
  triggerRef: externalTriggerRef,
}) {
  const [open, setOpen] = useState(false);
  const [openUp, setOpenUp] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const rootRef = useRef(null);
  const localTriggerRef = useRef(null);
  const listRef = useRef(null);
  const listboxId = useId();

  const normalized = options.map((opt) =>
    typeof opt === "string" || typeof opt === "number"
      ? { value: String(opt), label: String(opt) }
      : { ...opt, value: String(opt.value) },
  );

  const strValue = value === undefined || value === null ? "" : String(value);
  const selectedIndex = normalized.findIndex((opt) => opt.value === strValue);
  const selectedOption = selectedIndex >= 0 ? normalized[selectedIndex] : null;

  function setTriggerRefs(node) {
    localTriggerRef.current = node;
    if (typeof externalTriggerRef === "function") externalTriggerRef(node);
    else if (externalTriggerRef) externalTriggerRef.current = node;
  }

  function findNextEnabled(start, step) {
    if (!normalized.length) return -1;
    for (let offset = 1; offset <= normalized.length; offset++) {
      const idx =
        (start + step * offset + normalized.length) % normalized.length;
      if (!normalized[idx].disabled) return idx;
    }
    return -1;
  }

  function openMenu() {
    const trigger = localTriggerRef.current;
    if (trigger) {
      const rect = trigger.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      const spaceAbove = rect.top;
      setOpenUp(spaceBelow < 220 && spaceAbove > spaceBelow);
    }
    const startIdx =
      selectedIndex >= 0 && !normalized[selectedIndex]?.disabled
        ? selectedIndex
        : findNextEnabled(-1, 1);
    setActiveIndex(startIdx);
    setOpen(true);
  }

  function closeMenu(focusTrigger = false) {
    setOpen(false);
    if (focusTrigger) localTriggerRef.current?.focus();
  }

  function commitOption(opt) {
    if (!opt || opt.disabled) return;
    onChange(opt.value);
    closeMenu(true);
  }

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) {
        closeMenu(false);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeMenu(true);
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  useEffect(() => {
    if (!open || activeIndex < 0) return;
    const item = listRef.current?.children[activeIndex];
    item?.scrollIntoView({ block: "nearest" });
  }, [open, activeIndex]);

  function handleTriggerKeyDown(e) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!open) openMenu();
      else setActiveIndex((idx) => findNextEnabled(idx, 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) openMenu();
      else setActiveIndex((idx) => findNextEnabled(idx, -1));
    } else if (e.key === "Home" && open) {
      e.preventDefault();
      setActiveIndex(findNextEnabled(-1, 1));
    } else if (e.key === "End" && open) {
      e.preventDefault();
      setActiveIndex(findNextEnabled(0, -1));
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (!open) {
        openMenu();
      } else if (activeIndex >= 0 && normalized[activeIndex]) {
        commitOption(normalized[activeIndex]);
      }
    } else if (e.key === "Tab" && open) {
      closeMenu(false);
    }
  }

  return (
    <div
      ref={rootRef}
      className={`themed-select${open ? " is-open" : ""}${compact ? " is-compact" : ""}${className ? " " + className : ""}`}
    >
      {name && (
        <input
          className="themed-select-native"
          name={name}
          value={strValue}
          required={required}
          tabIndex={-1}
          aria-hidden="true"
          onChange={() => {}}
        />
      )}
      <button
        ref={setTriggerRefs}
        id={id}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        aria-label={ariaLabel}
        aria-invalid={ariaInvalid}
        aria-describedby={ariaDescribedBy}
        className={`themed-select-trigger${!selectedOption ? " is-placeholder" : ""}`}
        onClick={() => (open ? closeMenu(false) : openMenu())}
        onKeyDown={handleTriggerKeyDown}
      >
        <span className="themed-select-text">
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <svg
          className="themed-select-chevron"
          width="16"
          height="16"
          viewBox="0 0 20 20"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M5.5 7.5L10 12L14.5 7.5"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      {open && (
        <ul
          ref={listRef}
          id={listboxId}
          role="listbox"
          aria-label={ariaLabel}
          className={`themed-select-list${openUp ? " open-up" : ""}`}
        >
          {normalized.map((opt, idx) => {
            const isSelected = idx === selectedIndex;
            const isActive = idx === activeIndex;
            return (
              <li
                key={opt.value + "-" + idx}
                role="option"
                aria-selected={isSelected}
                aria-disabled={Boolean(opt.disabled)}
                className={`themed-select-option${isSelected ? " is-selected" : ""}${isActive ? " is-active" : ""}${opt.disabled ? " is-disabled" : ""}`}
                onMouseEnter={() => {
                  if (!opt.disabled) setActiveIndex(idx);
                }}
                onMouseDown={(e) => {
                  e.preventDefault();
                }}
                onClick={() => commitOption(opt)}
              >
                <span className="themed-select-opt-label">{opt.label}</span>
                <span className="themed-select-opt-right">
                  {opt.meta && (
                    <span className="themed-select-meta">{opt.meta}</span>
                  )}
                  {isSelected && (
                    <span className="themed-select-check" aria-hidden="true">
                      ✓
                    </span>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
