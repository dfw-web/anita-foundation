import { PHONE_DISPLAY, PHONE_HREF, WHATSAPP_HREF } from "@/lib/site";
import { PhoneIcon, WhatsAppIcon } from "./Icons";

/** Call and WhatsApp buttons. */
export function ContactLinks() {
  const cls = "btn";
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
      <a href={PHONE_HREF} className={cls}>
        <PhoneIcon />
        <span>
          Call <span className="whitespace-nowrap">{PHONE_DISPLAY}</span>
        </span>
      </a>
      <a
        href={WHATSAPP_HREF}
        target="_blank"
        rel="noopener noreferrer"
        className={cls}
      >
        <WhatsAppIcon />
        <span>
          WhatsApp <span className="whitespace-nowrap">{PHONE_DISPLAY}</span>
          <span className="sr-only"> (opens in a new tab)</span>
        </span>
      </a>
    </div>
  );
}
