import { WHATSAPP_HREF } from "@/lib/site";
import { WhatsAppIcon } from "./Icons";

export function WhatsAppButton() {
  return (
    <a
      href={WHATSAPP_HREF}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with us on WhatsApp (opens in a new tab)"
      className="wa-pulse fixed bottom-4 right-4 z-30 inline-flex h-16 w-16 items-center justify-center rounded-full border-4 border-white bg-sky text-white shadow-lg hover:bg-sky-ink sm:bottom-6 sm:right-6"
    >
      <WhatsAppIcon size={32} />
    </a>
  );
}
