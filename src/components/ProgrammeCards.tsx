import {
  Baby,
  BookOpen,
  HeartPulse,
  ShieldPlus,
  Smile,
  Stethoscope,
  type LucideIcon,
} from "lucide-react";
import type { CSSProperties } from "react";
import { PROGRAMMES, type ProgrammeIcon } from "@/lib/content";

const ICONS: Record<ProgrammeIcon, LucideIcon> = {
  outreach: Stethoscope,
  reproductive: HeartPulse,
  child: Baby,
  dental: Smile,
  prevention: ShieldPlus,
  education: BookOpen,
};

export function ProgrammeCards() {
  return (
    <ul className="reveal-group grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {PROGRAMMES.map((p, i) => {
        const Icon = ICONS[p.icon];
        return (
          <li key={p.department} className="reveal-step" style={{ "--i": i } as CSSProperties}>
            <div className="card h-full rounded-3xl border-2 border-sky/30 bg-white p-6 sm:p-7">
              <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-sky/10 text-sky">
                <Icon size={30} strokeWidth={1.75} aria-hidden="true" />
              </span>
              <h3 className="mt-5 text-xl">{p.department}</h3>
              <p className="mt-2">{p.activities}</p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
