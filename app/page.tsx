import { StickerLoader } from "@/components/StickerLoader";
import { HeroSection } from "@/components/HeroSection";
import { AnimatedMarquee } from "@/components/AnimatedMarquee";
import { AboutSection } from "@/components/AboutSection";
import { WeServeSection } from "@/components/WeServeSection";
import { StoreSection } from "@/components/StoreSection";
import { TestimonialsSection } from "@/components/TestimonialsSection";
import { ContactSection } from "@/components/ContactSection";
import { ComboPromo } from "@/components/ComboPromo";
import { CATEGORIES } from "@/lib/menu";

// Resolved on the server: only these names (not the whole menu dataset) reach the browser.
const CATEGORY_NAMES = Object.fromEntries(CATEGORIES.map((c) => [c.id, c.name]));

export default function HomePage() {
  return (
    <>
      <StickerLoader />
      <HeroSection />
      {/* Every section boundary is straight (no waves anywhere on the site). The tilted
          yellow marquee is the red → white hand-off; About → WE SERVE is a straight white → red edge. */}
      <AnimatedMarquee />
      <AboutSection />
      <WeServeSection categoryNames={CATEGORY_NAMES} />
      {/* Phones only: combo poster */}
      <ComboPromo />
      {/* STORE → testimonials → contact: one white grid-paper run, no waves. */}
      <StoreSection />
      <TestimonialsSection />
      <ContactSection />
    </>
  );
}
