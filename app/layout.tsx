import type { Metadata, Viewport } from "next";
import { Signika } from "next/font/google";
import "./globals.css";
import { SmoothScrollProvider } from "@/components/SmoothScrollProvider";
import { CustomCursor } from "@/components/CustomCursor";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { SITE } from "@/lib/site";
import { INTRO_SEEN_KEY } from "@/lib/ready";

// Signika: secondary / body font. One variable-weight file (300–700) covers regular, medium, semibold and bold.
const signika = Signika({ subsets: ["latin"], variable: "--font-signika", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: `${SITE.name} — Cravings? YEET it.`, template: `%s · ${SITE.name}` },
  description: "Big bites. Bold flavours. Good moods. Smash burgers, zinger burgers, wings, wraps, strips meals, loaded fries and shakes from YEET RESTO CAFÉ.",
  openGraph: {
    title: `${SITE.name} — Cravings? YEET it.`,
    description: "Big bites. Bold flavours. Good moods.",
    images: [{ url: "/brand/yeet-logo.png", alt: "YEET RESTO CAFÉ logo" }],
    type: "website",
  },
  // Favicons come from app/icon.png and app/apple-icon.png (small, purpose-sized files).
};

export const viewport: Viewport = {
  themeColor: "#dd0303",
  width: "device-width",
  initialScale: 1,
  // Lets the floating mobile header and footer pad around the iOS notch and home indicator.
  viewportFit: "cover",
};

// Decides before first paint whether the homepage loader runs, and which kind:
//  - Not the homepage (e.g. /menu opened directly): "done", no loader at all.
//  - "play": first homepage visit of the session → the loading sticker. The seen flag is set only
//    when the loader finishes, so a reload before that shows it again.
//  - "refresh": later homepage loads, and reduced-motion visitors → the same loader. With reduced
//    motion the sticker shows without movement until the page is ready, then the page appears.
const introScript = `
(function(){try{
  var d = document.documentElement;
  if (location.pathname !== '/') { d.setAttribute('data-intro','done'); return; }
  // The homepage loader restores the scroll position itself, after the pinned sections exist.
  history.scrollRestoration = 'manual';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var seen = sessionStorage.getItem(${JSON.stringify(INTRO_SEEN_KEY)});
  if (!reduce && !seen) {
    d.setAttribute('data-intro','play');
  } else {
    d.setAttribute('data-intro','refresh');
  }
}catch(e){}})();`;

// Adobe Fonts Web Project kit (SILICONE). Loaded from Adobe, never self-hosted.
const ADOBE_FONTS_CSS = "https://use.typekit.net/bfu2ihn.css";
const fontScript = `(function(){var l=document.createElement('link');l.rel='stylesheet';l.id='yeet-fonts';l.href=${JSON.stringify(ADOBE_FONTS_CSS)};document.head.appendChild(l);})();`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    // suppressHydrationWarning: introScript sets data-intro on <html> before hydration on purpose.
    // It only covers this element's own attributes, not its children.
    <html lang="en" className={signika.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: introScript }} />
        {/* SILICONE (brand display font) from the YEET Adobe Fonts Web Project. Served by Adobe, never
            self-hosted. Early connections to the stylesheet and font hosts keep the wait short; on the
            homepage the loader waits for SILICONE itself, so the swap happens under it. */}
        <link rel="preconnect" href="https://use.typekit.net" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://p.typekit.net" crossOrigin="anonymous" />
        {/* Added by script so it never blocks the first paint (a third-party stylesheet otherwise holds
            rendering for a DNS + TLS + CSS round trip to Adobe); <noscript> keeps it without JS. */}
        <script dangerouslySetInnerHTML={{ __html: fontScript }} />
        <noscript>
          <link rel="stylesheet" href={ADOBE_FONTS_CSS} />
        </noscript>
      </head>
      <body className="antialiased">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[200] focus:rounded-full focus:bg-white focus:px-4 focus:py-2 focus:text-brand"
        >
          Skip to content
        </a>
        <SmoothScrollProvider>
          <CustomCursor />
          <SiteHeader />
          <div id="main">{children}</div>
          <SiteFooter />
        </SmoothScrollProvider>
      </body>
    </html>
  );
}
