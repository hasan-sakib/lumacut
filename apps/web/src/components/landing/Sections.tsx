import { Link } from "react-router";
import { m, useReducedMotion, useScroll, useSpring } from "motion/react";
import { Accordion } from "radix-ui";
import { useRef } from "react";
import { Icon } from "../Icon.tsx";
import { AI_FLOW, FAQ, FEATURES, ROADMAP, STEPS } from "./content.ts";
import { StatusBadge } from "./StatusBadge.tsx";
import { Heading, SECTION } from "./Heading.tsx";
import { IN_VIEW, RISE, Reveal, STAGGER } from "./motion.tsx";

/** Import → Edit → Export. */
export function Steps() {
  const reduced = useReducedMotion() === true;
  const listRef = useRef<HTMLOListElement>(null);
  // The rail above the steps fills as you scroll through them.
  const { scrollYProgress } = useScroll({ target: listRef, offset: ["start 85%", "end 55%"] });
  const fill = useSpring(scrollYProgress, { stiffness: 120, damping: 28 });
  return (
    <section id="how" className={SECTION}>
      <Heading
        eyebrow="How it works"
        title="From files to a finished video in three steps"
        status="now"
      />
      <div aria-hidden="true" className="relative mx-[16.6%] mb-6 hidden h-1 md:block">
        <div className="absolute inset-0 rounded-full bg-neutral-800" />
        <m.div
          className="absolute inset-0 origin-left rounded-full bg-linear-to-r from-sky-500 via-indigo-500 to-violet-500"
          style={{ scaleX: reduced ? 1 : fill }}
        />
        {[0, 50, 100].map((at) => (
          <span
            key={at}
            className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-sky-400 bg-neutral-950"
            style={{ left: `${String(at)}%` }}
          />
        ))}
      </div>
      <m.ol ref={listRef} {...IN_VIEW} variants={STAGGER} className="grid gap-5 md:grid-cols-3">
        {STEPS.map((step, i) => (
          <m.li
            key={step.title}
            variants={RISE}
            className="relative rounded-2xl border border-neutral-800 bg-neutral-900 p-6"
          >
            <span className="absolute right-5 top-4 font-mono text-4xl font-bold text-neutral-800">
              {i + 1}
            </span>
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-sky-500/15 text-sky-400">
              <Icon name={step.icon} className="h-5 w-5" />
            </span>
            <h3 className="mt-4 text-lg font-semibold">{step.title}</h3>
            <p className="mt-1.5 text-sm text-neutral-400">{step.text}</p>
          </m.li>
        ))}
      </m.ol>
    </section>
  );
}

/** The rest of what's in the box, as icon cards. */
export function FeatureGrid() {
  return (
    <section aria-label="More features" className={SECTION}>
      <Heading
        eyebrow="Everything else"
        status="now"
        title="The tools a real edit needs"
        text="Built in, not bolted on."
      />
      <m.ul {...IN_VIEW} variants={STAGGER} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {FEATURES.map((f) => (
          <m.li
            key={f.title}
            variants={RISE}
            whileHover={{ y: -4, transition: { type: "spring", stiffness: 400, damping: 26 } }}
            className="rounded-2xl border border-neutral-800 bg-neutral-900 p-5 transition-colors hover:border-neutral-700"
          >
            <span className="grid h-10 w-10 place-items-center rounded-lg bg-sky-500/15 text-sky-400">
              <Icon name={f.icon} className="h-5 w-5" />
            </span>
            <h3 className="mt-4 font-semibold">{f.title}</h3>
            <p className="mt-1 text-sm text-neutral-400">{f.text}</p>
          </m.li>
        ))}
      </m.ul>
    </section>
  );
}

/** How the AI will work with you: it asks first, every time. */
export function AiFlow() {
  return (
    <section aria-label="How the AI works with you" className={SECTION}>
      <Heading
        eyebrow="AI that asks first"
        title="You stay the director"
        text="When the AI features arrive, they will follow one rule: nothing changes until you approve it."
        status="building"
      />
      <m.ol {...IN_VIEW} variants={STAGGER} className="grid gap-3 sm:grid-cols-5">
        {AI_FLOW.map((step, i) => (
          <m.li
            key={step.title}
            variants={RISE}
            className="relative rounded-2xl border border-neutral-800 bg-neutral-900 p-5 text-center"
          >
            <span className="mx-auto grid h-11 w-11 place-items-center rounded-full bg-sky-500/15 text-sky-400">
              <Icon name={step.icon} className="h-5 w-5" />
            </span>
            <h3 className="mt-3 font-semibold">
              <span className="text-neutral-500">{i + 1}.</span> {step.title}
            </h3>
            <p className="mt-1 text-sm text-neutral-400">{step.text}</p>
          </m.li>
        ))}
      </m.ol>
    </section>
  );
}

/** Where Lumacut is going, in order, with no dates promised. */
export function Roadmap() {
  return (
    <section aria-label="Roadmap" className={SECTION}>
      <Heading
        eyebrow="Roadmap"
        title="What's here, and what's next"
        text="In order of arrival. We'll update this as features ship."
      />
      <m.ol {...IN_VIEW} variants={STAGGER} className="grid gap-4 md:grid-cols-4">
        {ROADMAP.map((stage) => (
          <m.li
            key={stage.when}
            variants={RISE}
            className={`rounded-2xl border p-5 ${
              stage.status === "now"
                ? "border-emerald-500/40 bg-emerald-500/5"
                : "border-dashed border-neutral-700 bg-neutral-900/60"
            }`}
          >
            <div className="mb-3 flex items-center justify-between gap-2">
              <h3 className="text-lg font-bold tracking-tight">{stage.when}</h3>
              <StatusBadge status={stage.status} />
            </div>
            <ul className="flex flex-col gap-2 text-sm text-neutral-300">
              {stage.items.map((item) => (
                <li key={item} className="flex gap-2">
                  <Icon
                    name={stage.status === "now" ? "check" : "clock"}
                    className={`mt-0.5 h-4 w-4 shrink-0 ${stage.status === "now" ? "text-emerald-400" : "text-neutral-500"}`}
                  />
                  {item}
                </li>
              ))}
            </ul>
          </m.li>
        ))}
      </m.ol>
    </section>
  );
}

/** The closing call to action: start with what exists, get the AI as it lands. */
export function StartBand() {
  return (
    <section aria-label="Get started" className={`${SECTION} !pt-0`}>
      <Reveal className="relative overflow-hidden rounded-3xl border border-neutral-800 bg-linear-to-br from-sky-500/15 via-indigo-500/10 to-violet-500/15 px-6 py-12 text-center lg:py-16">
        <h2 className="mx-auto max-w-2xl text-balance text-3xl font-bold tracking-tight sm:text-4xl">
          Start editing free today
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-neutral-400">
          The whole editor is free during the beta, and the AI features arrive in the same projects
          as they land.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link
            to="/register"
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-sky-600 px-6 text-sm font-semibold text-white shadow-lg shadow-sky-600/25 transition hover:bg-sky-500"
          >
            Get started free <Icon name="arrowRight" />
          </Link>
          <a
            href="#vision"
            className="inline-flex h-11 items-center rounded-xl border border-neutral-700 bg-neutral-900 px-6 text-sm font-semibold text-neutral-100 transition hover:bg-neutral-800"
          >
            See the vision
          </a>
        </div>
      </Reveal>
    </section>
  );
}

export function Faq() {
  return (
    <section id="faq" className={`${SECTION} max-w-3xl`}>
      <Heading eyebrow="FAQ" title="Questions, answered" />
      <Accordion.Root type="single" collapsible asChild>
        <m.div {...IN_VIEW} variants={STAGGER} className="flex flex-col gap-2">
          {FAQ.map((item) => (
            <Accordion.Item key={item.q} value={item.q} asChild>
              <m.div
                variants={RISE}
                className="overflow-hidden rounded-xl border border-neutral-800 bg-neutral-900"
              >
                <Accordion.Header>
                  <Accordion.Trigger className="group flex w-full items-center gap-4 px-5 py-4 text-left font-medium outline-none hover:bg-neutral-800/50 focus-visible:bg-neutral-800/50">
                    <span className="flex-1">{item.q}</span>
                    <Icon
                      name="chevronDown"
                      className="h-4 w-4 shrink-0 text-neutral-500 transition-transform group-data-[state=open]:rotate-180"
                    />
                  </Accordion.Trigger>
                </Accordion.Header>
                <Accordion.Content className="lc-accordion-content text-sm text-neutral-400">
                  <div className="px-5 pb-4">{item.a}</div>
                </Accordion.Content>
              </m.div>
            </Accordion.Item>
          ))}
        </m.div>
      </Accordion.Root>
    </section>
  );
}
