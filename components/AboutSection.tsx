/**
 * About: its own full-screen (one viewport tall), minimal, centred white section between the yellow marquee and the red WE SERVE section.
 * The copy is the existing temporary brand line until the client supplies the real YEET story.
 */
export function AboutSection() {
  return (
    <section id="about" data-surface="white" aria-labelledby="about-title" className="surface-white flex min-h-[100svh] items-center py-[clamp(5rem,10vw,9rem)]">
      <div className="mx-auto w-full max-w-[46rem] px-5 text-center">
        <h2 id="about-title" className="font-display text-[clamp(3.25rem,8vw,7rem)] uppercase leading-none text-brand">
          About
        </h2>
        <p className="mx-auto mt-8 max-w-[36ch] font-body text-[clamp(1.15rem,1.7vw,1.6rem)] leading-relaxed text-ink/85">
          A loud little café for big bites, crunchy sides and good company. Come hungry, leave happy.
        </p>
        <p className="mt-4 font-body text-xs text-ink/55">Sample copy until the real YEET story is supplied.</p>
      </div>
    </section>
  );
}
