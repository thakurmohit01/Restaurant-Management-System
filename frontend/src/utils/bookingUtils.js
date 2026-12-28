export function sanitizeInput(value) {
  return String(value ?? "")
    .replace(/[<>]/g, "")
    .replace(/[\u0000-\u001F\u007F]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function normalizeAndValidateIndianPhone(raw) {
  const cleaned = String(raw ?? "").replace(/[\s\-()]/g, "");
  const match = cleaned.match(/^(?:\+91)?([6-9]\d{9})$/);
  if (!match) return null;
  const digits = match[1];
  return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
}

function toLocalIsoDate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getDateBounds(now = new Date()) {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const end = new Date(start);
  end.setDate(end.getDate() + 60);
  return {
    min: toLocalIsoDate(start),
    max: toLocalIsoDate(end),
  };
}

export function formatFriendlyDate(isoDate) {
  if (!isoDate) return "";
  const [y, m, d] = isoDate.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function generateTimeSlots() {
  const slots = [];
  for (let serviceMinutes = 720; serviceMinutes <= 1530; serviceMinutes += 30) {
    const clockMinutes = serviceMinutes % 1440;
    const h24 = Math.floor(clockMinutes / 60);
    const mins = clockMinutes % 60;
    const suffix = h24 >= 12 ? "PM" : "AM";
    const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
    const value = `${h12}:${String(mins).padStart(2, "0")} ${suffix}`;
    const isLateNight = serviceMinutes >= 1440;
    slots.push({
      serviceMinutes,
      clockMinutes,
      value,
      label: isLateNight ? `${value} (Late Night)` : value,
    });
  }
  return slots;
}

export function isSlotPastForToday(slot, now = new Date()) {
  const currentMins = now.getHours() * 60 + now.getMinutes();
  if (currentMins >= 120) {
    return slot.serviceMinutes <= currentMins;
  }
  return slot.serviceMinutes >= 1440 && slot.clockMinutes <= currentMins;
}

export function buildWhatsAppBookingUrl(
  whatsappNumber,
  restaurantName,
  booking,
) {
  const digits = String(whatsappNumber || "").replace(/\D/g, "");
  const lines = [
    `Hello ${restaurantName}! I'd like to confirm my table reservation:`,
    `Name: ${booking.name}`,
    `Phone: ${booking.phone}`,
    `Date: ${formatFriendlyDate(booking.date)} (${booking.date})`,
    `Time: ${booking.time}`,
    `Guests: ${booking.guests}`,
  ];
  if (booking.occasion && booking.occasion !== "None") {
    lines.push(`Occasion: ${booking.occasion}`);
  }
  if (booking.notes) {
    lines.push(`Special Requests: ${booking.notes}`);
  }
  return `https://wa.me/${digits}?text=${encodeURIComponent(lines.join("\n"))}`;
}

export function buildWhatsAppQuickUrl(whatsappNumber, restaurantName) {
  const digits = String(whatsappNumber || "").replace(/\D/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(
    `Hello ${restaurantName}! I have a question about dining with you.`,
  )}`;
}
