import { WHATSAPP_NUMBER } from "../../data/siteShowcase";
import { buildWhatsAppQuickUrl } from "../../utils/bookingUtils";

export function FloatingActions({ cfg }) {
  const telHref = "tel:" + cfg.phone.replaceAll(" ", "");
  const whatsappHref = buildWhatsAppQuickUrl(
    WHATSAPP_NUMBER || cfg.phone.replace(/\D/g, ""),
    cfg.name,
  );

  return (
    <div className="floating-actions">
      <a
        className="floating-whatsapp"
        href={whatsappHref}
        target="_blank"
        rel="noreferrer"
        aria-label={`Chat with ${cfg.name} on WhatsApp`}
      >
        <span aria-hidden="true">💬</span>
        <span className="floating-whatsapp-label">WhatsApp Us</span>
      </a>
      <a className="mobile-call-bar" href={telHref}>
        📞 Call {cfg.name} · {cfg.phone}
      </a>
    </div>
  );
}
