import { useEffect, useMemo, useRef, useState } from "react";
import {
  SCRIPT_URL,
  SITE_SHOWCASE,
  WHATSAPP_NUMBER,
} from "../../data/siteShowcase";
import { useScrollReveal } from "../../hooks/useScrollReveal";
import {
  buildWhatsAppBookingUrl,
  formatFriendlyDate,
  generateTimeSlots,
  getDateBounds,
  isSlotPastForToday,
  normalizeAndValidateIndianPhone,
  sanitizeInput,
} from "../../utils/bookingUtils";

const PLACEHOLDER_URL = "PASTE_GOOGLE_APPS_SCRIPT_WEB_APP_URL_HERE";

export function BookingSection({ cfg }) {
  const reveal = useScrollReveal();
  const bounds = useMemo(() => getDateBounds(), []);
  const allSlots = useMemo(() => generateTimeSlots(), []);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [date, setDate] = useState(bounds.min);
  const [time, setTime] = useState("");
  const [guests, setGuests] = useState(2);
  const [occasion, setOccasion] = useState("None");
  const [notes, setNotes] = useState("");
  const [honeypot, setHoneypot] = useState("");

  const [errors, setErrors] = useState({});
  const [statusMessage, setStatusMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState(null);
  const [networkFallback, setNetworkFallback] = useState(null);

  const nameRef = useRef(null);
  const phoneRef = useRef(null);
  const dateRef = useRef(null);
  const timeRef = useRef(null);

  const slotsWithState = useMemo(() => {
    const isToday = date === bounds.min;
    const now = new Date();
    return allSlots.map((slot) => ({
      ...slot,
      disabled: isToday && isSlotPastForToday(slot, now),
    }));
  }, [allSlots, date, bounds.min]);

  useEffect(() => {
    const selected = slotsWithState.find((s) => s.value === time);
    if (!selected || selected.disabled) {
      const firstAvailable = slotsWithState.find((s) => !s.disabled);
      setTime(firstAvailable ? firstAvailable.value : "");
    }
  }, [slotsWithState, time]);

  function resetForm() {
    setConfirmed(null);
    setNetworkFallback(null);
    setErrors({});
    setStatusMessage("");
    setName("");
    setPhone("");
    setDate(bounds.min);
    setGuests(2);
    setOccasion("None");
    setNotes("");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (submitting) return;
    if (honeypot.trim()) return;

    const cleanName = sanitizeInput(name);
    const normalizedPhone = normalizeAndValidateIndianPhone(phone);
    const cleanNotes = sanitizeInput(notes).slice(0, 200);
    const nextErrors = {};

    if (cleanName.length < 2) {
      nextErrors.name = "Please enter your full name (at least 2 characters).";
    }
    if (!normalizedPhone) {
      nextErrors.phone =
        "Enter a valid 10-digit Indian mobile number (starting with 6–9).";
    }
    if (!date || date < bounds.min || date > bounds.max) {
      nextErrors.date = "Choose a date between today and 60 days ahead.";
    }
    const chosenSlot = allSlots.find((s) => s.value === time);
    const slotPassed =
      !chosenSlot || (date === bounds.min && isSlotPastForToday(chosenSlot));
    if (slotPassed) {
      nextErrors.time = "Please choose an upcoming available time slot.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setStatusMessage("Please fix the highlighted fields before submitting.");
      if (nextErrors.name) nameRef.current?.focus();
      else if (nextErrors.phone) phoneRef.current?.focus();
      else if (nextErrors.date) dateRef.current?.focus();
      else if (nextErrors.time) timeRef.current?.focus();
      return;
    }

    setErrors({});
    setNetworkFallback(null);
    setStatusMessage("");

    const payload = {
      name: cleanName,
      phone: normalizedPhone,
      date,
      time,
      guests,
      occasion,
      notes: cleanNotes,
      source: "website",
    };

    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      setNetworkFallback(payload);
      setStatusMessage(
        "You appear offline. Please confirm via WhatsApp or call.",
      );
      return;
    }

    setSubmitting(true);
    try {
      if (SCRIPT_URL === PLACEHOLDER_URL) {
        console.warn(
          "[Booking] Demo mode active — configure SCRIPT_URL in frontend/src/data/siteShowcase.js for live sheet submission.",
        );
        await new Promise((resolve) => setTimeout(resolve, 650));
      } else {
        await fetch(SCRIPT_URL, {
          method: "POST",
          mode: "no-cors",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify(payload),
        });
      }
      setConfirmed(payload);
      setStatusMessage("Reservation request received.");
    } catch {
      setNetworkFallback(payload);
      setStatusMessage(
        "Could not send online right now. Book directly via WhatsApp or phone.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  const whatsappNum =
    WHATSAPP_NUMBER || cfg.phone.replace(/\D/g, "") || "918000012345";
  const telHref = "tel:" + cfg.phone.replaceAll(" ", "");

  return (
    <section id="booking" className="booking-band">
      <div ref={reveal.ref} className={"container " + reveal.className}>
        <div className="section-head">
          <small>Reserve ahead</small>
          <h2>Book a table</h2>
          <p>
            Planning dinner with family or friends? Request your table in
            seconds and confirm straight over WhatsApp.
          </p>
        </div>

        <div className="booking-card">
          <div className="sr-only" aria-live="polite">
            {statusMessage}
          </div>

          {confirmed ? (
            <div className="booking-confirm">
              <div className="booking-confirm-check" aria-hidden="true">
                ✓
              </div>
              <h3>Reservation request received!</h3>
              <p>We&apos;ll confirm your table by call or WhatsApp shortly.</p>
              <div className="booking-summary">
                <div>
                  <strong>Name</strong>
                  <span>{confirmed.name}</span>
                </div>
                <div>
                  <strong>Phone</strong>
                  <span>{confirmed.phone}</span>
                </div>
                <div>
                  <strong>Date</strong>
                  <span>{formatFriendlyDate(confirmed.date)}</span>
                </div>
                <div>
                  <strong>Time</strong>
                  <span>{confirmed.time}</span>
                </div>
                <div>
                  <strong>Guests</strong>
                  <span>{confirmed.guests}</span>
                </div>
                {confirmed.occasion !== "None" && (
                  <div>
                    <strong>Occasion</strong>
                    <span>{confirmed.occasion}</span>
                  </div>
                )}
                {confirmed.notes && (
                  <div>
                    <strong>Requests</strong>
                    <span>{confirmed.notes}</span>
                  </div>
                )}
              </div>
              <div className="booking-actions">
                <a
                  className="button button-turmeric"
                  href={buildWhatsAppBookingUrl(
                    whatsappNum,
                    cfg.name,
                    confirmed,
                  )}
                  target="_blank"
                  rel="noreferrer"
                >
                  Confirm on WhatsApp
                </a>
                <button type="button" className="light" onClick={resetForm}>
                  Make another booking
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate>
              {networkFallback && (
                <div className="booking-banner-error" role="alert">
                  <strong>Could not submit online right now.</strong>
                  <p>
                    Send your details directly on WhatsApp or call us so your
                    table is held right away.
                  </p>
                  <div className="row">
                    <a
                      className="button button-turmeric"
                      href={buildWhatsAppBookingUrl(
                        whatsappNum,
                        cfg.name,
                        networkFallback,
                      )}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Book via WhatsApp
                    </a>
                    <a className="button light" href={telHref}>
                      Call {cfg.phone}
                    </a>
                  </div>
                </div>
              )}

              <div className="hp-field" aria-hidden="true">
                <label htmlFor="booking-website">Website</label>
                <input
                  id="booking-website"
                  name="website"
                  tabIndex={-1}
                  autoComplete="off"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                />
              </div>

              <div className="booking-grid">
                <div className="booking-field">
                  <label htmlFor="booking-name">Full Name *</label>
                  <input
                    id="booking-name"
                    ref={nameRef}
                    type="text"
                    required
                    placeholder="Your name"
                    value={name}
                    aria-invalid={Boolean(errors.name)}
                    aria-describedby={errors.name ? "err-name" : undefined}
                    onChange={(e) => setName(e.target.value)}
                  />
                  {errors.name && (
                    <p id="err-name" role="alert" className="field-error">
                      {errors.name}
                    </p>
                  )}
                </div>

                <div className="booking-field">
                  <label htmlFor="booking-phone">Phone Number *</label>
                  <input
                    id="booking-phone"
                    ref={phoneRef}
                    type="tel"
                    required
                    placeholder="+91 98765 43210"
                    value={phone}
                    aria-invalid={Boolean(errors.phone)}
                    aria-describedby={errors.phone ? "err-phone" : undefined}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                  {errors.phone && (
                    <p id="err-phone" role="alert" className="field-error">
                      {errors.phone}
                    </p>
                  )}
                </div>

                <div className="booking-field">
                  <label htmlFor="booking-date">Date *</label>
                  <input
                    id="booking-date"
                    ref={dateRef}
                    type="date"
                    required
                    min={bounds.min}
                    max={bounds.max}
                    value={date}
                    aria-invalid={Boolean(errors.date)}
                    aria-describedby={errors.date ? "err-date" : undefined}
                    onChange={(e) => setDate(e.target.value)}
                  />
                  {errors.date && (
                    <p id="err-date" role="alert" className="field-error">
                      {errors.date}
                    </p>
                  )}
                </div>

                <div className="booking-field">
                  <label htmlFor="booking-time">Time Slot *</label>
                  <select
                    id="booking-time"
                    ref={timeRef}
                    required
                    value={time}
                    aria-invalid={Boolean(errors.time)}
                    aria-describedby={errors.time ? "err-time" : undefined}
                    onChange={(e) => setTime(e.target.value)}
                  >
                    {!slotsWithState.some((s) => !s.disabled) && (
                      <option value="">No remaining slots today</option>
                    )}
                    {slotsWithState.map((slot) => (
                      <option
                        key={slot.value}
                        value={slot.value}
                        disabled={slot.disabled}
                      >
                        {slot.label}
                        {slot.disabled ? " — Passed" : ""}
                      </option>
                    ))}
                  </select>
                  {errors.time && (
                    <p id="err-time" role="alert" className="field-error">
                      {errors.time}
                    </p>
                  )}
                </div>

                <div className="booking-field">
                  <label>Number of Guests *</label>
                  <div className="guest-stepper">
                    <button
                      type="button"
                      className="light"
                      aria-label="Decrease guests"
                      disabled={guests <= 1}
                      onClick={() => setGuests((g) => Math.max(1, g - 1))}
                    >
                      −
                    </button>
                    <span className="guest-stepper-value" aria-live="polite">
                      {guests} {guests === 1 ? "guest" : "guests"}
                    </span>
                    <button
                      type="button"
                      className="light"
                      aria-label="Increase guests"
                      disabled={guests >= 12}
                      onClick={() => setGuests((g) => Math.min(12, g + 1))}
                    >
                      +
                    </button>
                  </div>
                  <p className="field-hint">
                    12+ guests? <a href={telHref}>Call us directly</a> for group
                    seating.
                  </p>
                </div>

                <div className="booking-field">
                  <label htmlFor="booking-occasion">Occasion (Optional)</label>
                  <select
                    id="booking-occasion"
                    value={occasion}
                    onChange={(e) => setOccasion(e.target.value)}
                  >
                    {SITE_SHOWCASE.occasions.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="booking-field full">
                  <label htmlFor="booking-notes">
                    Special Requests ({notes.length} / 200)
                  </label>
                  <textarea
                    id="booking-notes"
                    maxLength={200}
                    rows={3}
                    placeholder="Dietary notes, high chair, celebration cake…"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </div>
              </div>

              <button
                type="submit"
                className="button-turmeric"
                disabled={submitting}
              >
                {submitting && <span className="spinner" aria-hidden="true" />}
                {submitting ? "Sending request…" : "Reserve My Table"}
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
