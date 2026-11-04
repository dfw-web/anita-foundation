import { PHONE_DISPLAY, PHONE_HREF } from "@/lib/site";
import { PhoneIcon } from "./Icons";

/** Tap-to-call button. */
export function ContactLinks() {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
      <a href={PHONE_HREF} className="btn">
        <PhoneIcon />
        <span>
          Call <span className="whitespace-nowrap">{PHONE_DISPLAY}</span>
        </span>
      </a>
    </div>
  );
}
