"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowDown } from "lucide-react";

/* ---------- The mesh: one perspective plate (exported from Figma), used twice ---------- */
const PLATE =
  "M0 217.82L1440 -475M0 238.87L1440 -305.35M0 259.93L1440 -174.59M0 280.98L1440 -67.38M0 302.03L1440 24.68M0 323.08L1440 106.61M0 344.14L1440 181.67M0 365.19L1440 252.08M0 386.24L1440 319.49M0 407.29L1440 385.23M0 428.35L1440 450.42M0 449.4L1440 516.15M0 470.45L1440 583.56M0 491.5L1440 653.97M0 512.56L1440 729.03M0 533.61L1440 810.96M0 554.66L1440 903.02M0 575.72L1440 1010.23M0 596.77L1440 1140.99M0 617.82L0 217.82M0 617.82L0 217.82M0 617.82L1440 1310.64M0.03 617.83L0.03 217.81M0.13 617.88L0.13 217.76M0.45 618.04L0.45 217.6M1.33 618.46L1.33 217.18M3.38 619.45L3.38 216.19M7.71 621.53L7.71 214.11M16.11 625.57L16.11 210.07M31.39 632.92L31.39 202.72M57.72 645.59L57.72 190.05M101.09 666.46L101.09 169.19M169.82 699.52L169.82 136.12M275.25 750.25L275.25 85.39M432.44 825.88L432.44 9.76M986.27 1092.34L986.27 -256.7M1440 1310.64L1440 -475";
// one extra upright that only the right-hand plate has in the final design
const EXTRA = "M662 -101.3V936.3";

// motion measured from the Figma prototype
const DELAY = 144; // ms
const DURATION = 2440; // ms

/** cubic-bezier(x1, 0, x2, 1) */
function ease(x: number, x1 = 0.733, x2 = 0.243) {
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 24; i++) {
    const t = (lo + hi) / 2;
    const bx = 3 * (1 - t) ** 2 * t * x1 + 3 * (1 - t) * t * t * x2 + t ** 3;
    if (bx < x) lo = t;
    else hi = t;
  }
  const t = (lo + hi) / 2;
  return 3 * (1 - t) * t * t + t ** 3;
}

/** Each plate turns from 180 degrees to 0 while sliding in from off screen. */
const pose = (e: number) =>
  `translate(${-1440 * (1 - e)} 0) rotate(${180 * (1 - e)} 720 417)`;

/* ---------- Text that rises out of a mask ---------- */
function Rise({
  show,
  calm,
  delay,
  duration,
  children,
}: {
  show: boolean;
  calm: boolean;
  delay: number;
  duration: number;
  children: React.ReactNode;
}) {
  return (
    <span className="-mb-[0.18em] block overflow-hidden pb-[0.18em]">
      <motion.span
        className="block"
        initial={calm ? false : { y: "130%" }}
        animate={show ? { y: "0%" } : undefined}
        transition={{ delay, duration, ease: [0.33, 1, 0.68, 1] }}
      >
        {children}
      </motion.span>
    </span>
  );
}

export default function Hero() {
  const ref = useRef<HTMLElement>(null);
  const bgRef = useRef<HTMLVideoElement>(null);
  const leftRef = useRef<SVGGElement>(null);
  const rightRef = useRef<SVGGElement>(null);
  const [play, setPlay] = useState(false); // page is visible
  const calm = !!useReducedMotion();

  // The page stays hidden behind the preloader, so wait until it is visible.
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (
        ref.current &&
        getComputedStyle(ref.current).visibility === "visible"
      ) {
        setPlay(true);
        window.clearInterval(timer);
      }
    }, 100);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const bg = bgRef.current;
    if (!bg || calm) return;
    bg.muted = true;
    bg.play().catch(() => undefined);
  }, [calm]);

  useEffect(() => {
    if (play) window.dispatchEvent(new Event("hero-intro-start"));
  }, [play]);

  useEffect(() => {
    const plates = [leftRef.current, rightRef.current];
    const set = (e: number) =>
      plates.forEach((g) => {
        g?.setAttribute("transform", pose(e));
        g?.setAttribute("opacity", "1");
      });
    if (calm) return set(1);
    if (!play) return;
    let frame = 0;
    let begin: number | undefined;
    const tick = (now: number) => {
      begin ??= now;
      const x = Math.min(1, Math.max(0, (now - begin - DELAY) / DURATION));
      set(ease(x));
      if (x < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [play, calm]);

  // The navbar drops in while the plates are swinging.
  useEffect(() => {
    if (!play || calm) return;
    const drop = document.querySelector("nav")?.animate(
      [
        { translate: "0 -200%", opacity: 0 },
        { translate: "0 0", opacity: 1 },
      ],
      { delay: 1000, duration: 500, easing: "ease-out", fill: "backwards" },
    );
    return () => drop?.cancel();
  }, [play, calm]);

  const rise = { show: play, calm };

  return (
    <section
      ref={ref}
      className="relative flex min-h-[100svh] flex-col items-center justify-center overflow-hidden bg-[#04001a] px-6 text-center lg:-mt-20"
    >
      <div aria-hidden className="pointer-events-none absolute inset-0 isolate">
        <video
          ref={bgRef}
          src="/Hero/background.mp4"
          muted
          loop
          playsInline
          preload="auto"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <svg
          viewBox="0 0 1440 794"
          preserveAspectRatio="xMidYMid slice"
          fill="none"
          stroke="#B3B3B3"
          strokeOpacity={0.23}
          className="absolute inset-0 h-full w-full"
        >
          <g ref={leftRef} opacity={0}>
            <path d={PLATE} />
          </g>
          {/* mirror image of the same plate */}
          <g transform="matrix(-1 0 0 1 1440 0)">
            <g ref={rightRef} opacity={0}>
              <path d={PLATE + EXTRA} />
            </g>
          </g>
        </svg>
      </div>

      <h1 className="relative text-5xl leading-none font-medium tracking-tight text-white [text-shadow:0_4px_1px_rgba(105,25,190,0.9)] sm:text-6xl md:text-7xl lg:text-[5.3vw]">
        <Rise {...rise} delay={0.73} duration={0.47}>
          Empowering
        </Rise>
        <Rise {...rise} delay={1.33} duration={0.34}>
          Dreams,
        </Rise>
        <Rise {...rise} delay={0.73} duration={0.67}>
          Building the Future
        </Rise>
      </h1>

      <p className="relative mt-8 max-w-xl text-base leading-relaxed font-light [text-wrap:balance] text-[#cfc9e6]">
        <Rise {...rise} delay={1.0} duration={0.23}>
          Our philosophy is simple; nurture innovative minds, foster
        </Rise>
        <Rise {...rise} delay={1.33} duration={0.27}>
          entrepreneurial spirit, and give you the resources to do your best
          work.
        </Rise>
      </p>

      <button
        type="button"
        aria-label="Scroll down"
        onClick={() =>
          document
            .getElementById("about")
            ?.scrollIntoView({ behavior: "smooth" })
        }
        className="relative mt-12 text-gray-400 hover:text-white"
      >
        <ArrowDown size={32} strokeWidth={1} />
      </button>
    </section>
  );
}
