import { ABOUT } from "@/lib/about";

/**
 * About: its own full-screen (one viewport tall), minimal, centred white section between the yellow marquee and the red WE SERVE section.
 * The copy lives in lib/about.ts.
 */
export function AboutSection() {
  return (
    <section id="about" data-surface="white" aria-labelledby="about-title" className="surface-white flex min-h-[100svh] items-center py-[clamp(5rem,10vw,9rem)] max-lg:portrait:min-h-[70svh]">
      <div className="mx-auto w-full max-w-[52rem] px-5 text-center">
        <h2 id="about-title" className="font-display text-[clamp(2.1rem,min(11vw,11svh),6rem)] uppercase leading-none text-brand">
          {ABOUT.heading.map((line) => (
            <span key={line} className="block whitespace-nowrap">
              {line}{" "}
            </span>
          ))}
        </h2>
        <div className="mx-auto mt-[clamp(1.5rem,3.5svh,2.5rem)] max-w-[56ch] space-y-[1em] font-body text-[clamp(1.05rem,1.35vw,1.35rem)] leading-relaxed text-ink/85">
          {ABOUT.body.map((paragraph) => (
            <p key={paragraph} className="text-pretty">
              {paragraph}
            </p>
          ))}
        </div>
        <p className="mx-auto mt-[clamp(1.5rem,3.5svh,2.5rem)] text-balance font-display text-[clamp(1.25rem,1.9vw,2rem)] uppercase leading-tight text-brand">{ABOUT.tagline}</p>
      </div>
    </section>
  );
}
