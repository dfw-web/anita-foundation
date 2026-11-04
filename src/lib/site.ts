export const SITE_NAME = "Anita Puzenyui Foundation";
export const TAGLINE = "Your holistic health is our priority.";

export const PHONE_DISPLAY = "+234 906 115 2100";
export const PHONE_HREF = "tel:+2349061152100";
export const WHATSAPP_HREF = "https://wa.me/2349061152100";
export const LOCATION = "Makurdi, Benue State, Nigeria";

export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"
).replace(/\/$/, "");

export const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About Us" },
  { href: "/what-we-do", label: "What We Do" },
  { href: "/updates", label: "Updates" },
  { href: "/partner", label: "Partner With Us" },
  { href: "/contact", label: "Contact" },
] as const;
