import Link from "next/link";
import { getMeta } from "@/content";
import {
  PATH_STEPS,
  getMoreSutta,
  moreSuttaPath,
  type PathStep,
} from "@/content/more";
import { Wash } from "@/components/Wash";

function talksFor(step: PathStep) {
  const more = step.suttas.map((slug) => {
    const m = getMoreSutta(slug);
    return { href: moreSuttaPath(slug), title: m.title, teaser: m.teaser };
  });
  if (!step.core) return more;
  const core = getMeta("en", step.core);
  return [
    { href: `/${step.core}`, title: core.title, teaser: core.teaser },
    ...more,
  ];
}

function Talks({ step }: { step: PathStep }) {
  const talks = talksFor(step);
  if (talks.length === 0) {
    return (
      <p className="mt-3 font-serif text-base italic text-ink/70">
        A talk for this step is coming.
      </p>
    );
  }
  return (
    <ul className="mt-3 space-y-4">
      {talks.map((t) => (
        <li key={t.href}>
          <Link href={t.href} className="group block no-underline hover:no-underline">
            <span className="font-serif text-xl leading-snug text-link group-hover:text-accent">
              {t.title} →
            </span>
            <span className="mt-1 block font-serif text-base italic text-ink/70">
              {t.teaser}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function PathView() {
  return (
    <div className="mx-auto w-full max-w-3xl px-6 py-16 sm:py-20">
      <header className="relative overflow-hidden">
        <Wash size="md" position="top-left" intensity={0.1} />
        <h1 className="font-serif text-4xl leading-tight text-ink sm:text-5xl">
          The Eightfold Path
        </h1>
        <p className="mt-4 font-serif text-lg italic leading-relaxed text-ink/70">
          In <Link href="/first-talk">his first talk</Link>, the Buddha named
          eight steps. Here&rsquo;s a talk for each one.
        </p>
      </header>

      <ol className="mt-12 divide-y divide-divider/80 border-y border-divider/80">
        {PATH_STEPS.map((step) => (
          <li key={step.slug} className="py-8">
            <p className="font-sans text-xs uppercase tracking-wider text-ink/70">
              {step.number} · {step.name}
            </p>
            <h2 className="mt-2 font-serif text-2xl leading-snug text-ink">
              {step.title}
            </h2>
            <Talks step={step} />
          </li>
        ))}
      </ol>

      <p className="mt-12 text-center font-sans text-sm">
        <Link href="/more-suttas" className="text-link hover:text-accent">
          More suttas →
        </Link>
      </p>
    </div>
  );
}

export function PathStepView({ step }: { step: PathStep }) {
  return (
    <div className="mx-auto w-full max-w-3xl px-6 py-16 sm:py-20">
      <header className="relative overflow-hidden">
        <Wash size="md" position="top-left" intensity={0.1} />
        <p className="font-sans text-xs uppercase tracking-wider text-ink/70">
          The Eightfold Path · Step {step.number} of 8
        </p>
        <h1 className="mt-3 font-serif text-4xl leading-tight text-ink sm:text-5xl">
          {step.title}
        </h1>
        <p className="mt-4 font-serif text-lg italic text-ink/70">
          {step.name} (<span lang="pi">{step.pali}</span>)
        </p>
      </header>
      <div className="mt-10 border-t border-divider/80 pt-6">
        <Talks step={step} />
      </div>
      <p className="mt-12 text-center font-sans text-sm">
        <Link href="/path" className="text-link hover:text-accent">
          ← All eight steps
        </Link>
      </p>
    </div>
  );
}
