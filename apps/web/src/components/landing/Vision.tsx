import { m } from "motion/react";
import type { ReactNode } from "react";
import { Icon } from "../Icon.tsx";
import { PILLARS } from "./content.ts";
import { Heading, SECTION } from "./Heading.tsx";
import { IN_VIEW, RISE, STAGGER } from "./motion.tsx";
import { StatusBadge } from "./StatusBadge.tsx";

type PillarId = (typeof PILLARS)[number]["id"];

/** A small frame around a concept illustration, labelled so nobody mistakes it for a screenshot. */
function Concept({ children }: { children: ReactNode }) {
  return (
    <div
      aria-hidden="true"
      className="relative rounded-xl border border-neutral-800 bg-neutral-950 p-3"
    >
      <span className="absolute right-2 top-2 rounded bg-neutral-800 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-neutral-400">
        Concept
      </span>
      {children}
    </div>
  );
}

const DirectorArt = () => (
  <Concept>
    <p className="mb-2 mr-12 w-fit rounded-lg rounded-bl-none bg-sky-600 px-2.5 py-1.5 text-[11px] text-white">
      Tighten the pauses and add captions in my style
    </p>
    <ul className="flex flex-col gap-1 text-[11px] text-neutral-300">
      {["Remove 6 silences (14 s)", "Add captions, DNA style", "Punch in on the hook"].map((s) => (
        <li key={s} className="flex items-center gap-1.5">
          <span className="grid h-3.5 w-3.5 place-items-center rounded bg-emerald-500/20 text-emerald-400">
            <Icon name="check" className="h-2.5 w-2.5" />
          </span>
          {s}
        </li>
      ))}
    </ul>
    <div className="mt-2 flex gap-1.5 text-[10px] font-semibold">
      <span className="rounded border border-neutral-700 px-2 py-0.5 text-neutral-300">
        Preview
      </span>
      <span className="rounded bg-sky-600 px-2 py-0.5 text-white">Apply</span>
      <span className="rounded border border-neutral-700 px-2 py-0.5 text-neutral-300">Undo</span>
    </div>
  </Concept>
);

const DnaArt = () => (
  <Concept>
    <div className="flex gap-1">
      {["#8b5cf6", "#fb923c", "#38bdf8", "#2dd4bf", "#f4f4f5"].map((c) => (
        <span key={c} className="h-6 w-6 rounded-md" style={{ background: c }} />
      ))}
    </div>
    <p className="mt-2 text-lg font-black leading-none tracking-tight text-neutral-100">
      Aa Inter Black
    </p>
    <span className="mt-2 inline-block rounded bg-black/70 px-1.5 py-0.5 text-[10px] font-bold text-yellow-300">
      Captions like this
    </span>
    <div className="mt-2 flex h-2 gap-0.5">
      {[3, 2, 4, 1, 3, 2, 5, 2].map((w, i) => (
        <span key={i} className="rounded-sm bg-violet-500/70" style={{ flex: w }} />
      ))}
    </div>
    <p className="mt-1 text-[9px] text-neutral-500">Cut rhythm</p>
  </Concept>
);

const PlatformsArt = () => (
  <Concept>
    <div className="flex items-end gap-2">
      {[
        ["16:9", 64, 36],
        ["9:16", 22, 39],
        ["1:1", 32, 32],
        ["4:5", 28, 35],
      ].map(([label, w, h]) => (
        <div key={label} className="flex flex-col items-center gap-1">
          <div
            className="relative overflow-hidden rounded border border-neutral-700 bg-linear-to-br from-orange-400/60 to-pink-500/60"
            style={{ width: Number(w), height: Number(h) }}
          >
            <span className="absolute left-1/2 top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/90" />
            <span className="absolute inset-x-1 bottom-1 h-1 rounded bg-black/60" />
          </div>
          <span className="text-[9px] text-neutral-500">{label}</span>
        </div>
      ))}
    </div>
    <p className="mt-2 flex items-center gap-1 text-[10px] text-neutral-400">
      <Icon name="link" className="h-3 w-3" /> Linked to the master · 1 manual tweak kept
    </p>
  </Concept>
);

const CheckArt = () => (
  <Concept>
    <ul className="flex flex-col gap-1.5 text-[11px]">
      <li className="flex items-center gap-1.5 text-neutral-300">
        <Icon name="check" className="h-3 w-3 text-emerald-400" /> Loudness on target (−14 LUFS)
      </li>
      <li className="flex items-center gap-1.5 text-neutral-300">
        <Icon name="check" className="h-3 w-3 text-emerald-400" /> No missing media
      </li>
      <li className="flex items-center justify-between gap-1.5 rounded bg-amber-500/10 px-1.5 py-1 text-amber-300">
        <span className="flex items-center gap-1.5">
          <Icon name="eye" className="h-3 w-3" /> Caption covers a face at 0:12
        </span>
        <span className="rounded bg-amber-500/20 px-1.5 text-[10px] font-semibold">Fix</span>
      </li>
    </ul>
  </Concept>
);

const LibraryArt = () => (
  <Concept>
    <div className="flex items-center gap-1.5 rounded-md border border-neutral-700 px-2 py-1 text-[11px] text-neutral-300">
      <Icon name="search" className="h-3 w-3 text-neutral-500" /> where I talk about pricing
    </div>
    <ul className="mt-2 flex flex-col gap-1 text-[10px] text-neutral-400">
      {[
        ["podcast-ep12.mp4", "14:02"],
        ["launch-vlog.mp4", "3:47"],
      ].map(([file, at]) => (
        <li key={file} className="flex items-center gap-2">
          <span className="h-5 w-8 rounded bg-linear-to-br from-sky-500/50 to-indigo-500/50" />
          <span className="flex-1 truncate">{file}</span>
          <span className="rounded bg-sky-500/15 px-1 font-mono text-sky-300">{at}</span>
        </li>
      ))}
    </ul>
  </Concept>
);

const ART: Record<PillarId, () => ReactNode> = {
  director: DirectorArt,
  dna: DnaArt,
  platforms: PlatformsArt,
  check: CheckArt,
  library: LibraryArt,
};

/** The five pillars of where Lumacut is going, each honest about its status. */
export function Vision() {
  return (
    <section id="vision" className={SECTION}>
      <Heading
        eyebrow="The vision"
        title="Five things we're building next"
        text="AI does the repetitive work; you make the creative calls. Here is what we're building on top of today's editor."
      />
      <m.ul {...IN_VIEW} variants={STAGGER} className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {PILLARS.map((pillar, i) => {
          const Art = ART[pillar.id];
          return (
            <m.li
              key={pillar.id}
              variants={RISE}
              className={`flex flex-col gap-4 rounded-2xl border border-neutral-800 bg-neutral-900 p-6 ${
                i === 0 ? "lg:col-span-2 lg:flex-row" : ""
              }`}
            >
              <div className={i === 0 ? "lg:flex-1" : ""}>
                <div className="flex items-center justify-between gap-3">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-sky-500/15 text-sky-400">
                    <Icon name={pillar.icon} className="h-5 w-5" />
                  </span>
                  <StatusBadge status={pillar.status} />
                </div>
                <h3 className="mt-4 text-lg font-semibold">{pillar.title}</h3>
                <p className="mt-1 text-sm text-neutral-300">{pillar.promise}</p>
                <ul className="mt-3 flex flex-col gap-1.5 text-sm text-neutral-400">
                  {pillar.points.map((point) => (
                    <li key={point} className="flex gap-2">
                      <span
                        aria-hidden="true"
                        className="mt-2 h-1 w-1 shrink-0 rounded-full bg-neutral-500"
                      />
                      {point}
                    </li>
                  ))}
                </ul>
              </div>
              <div className={i === 0 ? "lg:w-80" : ""}>
                <Art />
              </div>
            </m.li>
          );
        })}
      </m.ul>
    </section>
  );
}
