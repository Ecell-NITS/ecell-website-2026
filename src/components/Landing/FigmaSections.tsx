"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";

const STATS = [
  ["5000+", "Participants"],
  ["50+", "Startups"],
  ["30+", "Events hosted"],
  ["30+", "Partners"],
];

const PEOPLE = [
  ["Sabya Mukharjee", "Business Leader"],
  ["Vivek Poddar", "Industry Expert & Entrepreneur"],
  ["Utkarsh Bhatt", "Co-Founder, Raghaari"],
  [
    "Pushkar Raj Thakur",
    "CEO & Founder at coursedes learning solution pvt ltd.",
  ],
  ["Shantanu Jain", "Co-Founder at Readon.in"],
  ["Sankar Bora", "Founder & COO at DEALSHARE.IN"],
];

const btn =
  "inline-block rounded-full border border-white/60 bg-white/5 px-7 py-3 text-sm font-semibold hover:bg-white/15";
const dark =
  "relative bg-[radial-gradient(ellipse_at_50%_30%,#070a3a,#020312_70%)] px-6 py-20 md:px-[8%]";

const POSTERS = [
  { src: "/figma/poster.jpg", alt: "Engenius 5.0 poster" },
  { src: "/figma/bech.jpg", alt: "Bech Ke Dikhao poster" },
  { src: "/figma/pitch.jpg", alt: "Pitch Boxing poster" },
];

const SPOTS = [
  "z-30",
  "z-20 translate-x-[42%] translate-y-3 rotate-[6deg] scale-95 blur-[3px] brightness-75",
  "z-10 translate-x-[76%] translate-y-5 rotate-[9deg] scale-90 blur-[4px] brightness-[.6]",
];

function PosterStack() {
  const [front, setFront] = useState(0);
  const lockedUntil = useRef(0);

  // The short lock stops cards from flickering while they swap under the cursor.
  const bringForward = (i: number) => {
    if (i === front || Date.now() < lockedUntil.current) return;
    lockedUntil.current = Date.now() + 800;
    setFront(i);
  };

  return (
    <div className="relative mr-36 h-[12.5rem] w-40 shrink-0 sm:mr-56 sm:h-80 sm:w-64 lg:mr-72 lg:h-[26.25rem] lg:w-[21rem]">
      {POSTERS.map((poster, i) => (
        <button
          key={poster.src}
          type="button"
          aria-label={`Show ${poster.alt}`}
          onPointerEnter={() => bringForward(i)}
          onFocus={() => bringForward(i)}
          onClick={() => bringForward(i)}
          className={`absolute inset-0 transform-gpu overflow-hidden rounded shadow-[0_0_30px_#4a1fd0] transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform ${SPOTS[(i - front + POSTERS.length) % POSTERS.length]}`}
        >
          <img
            src={poster.src}
            alt={poster.alt}
            className="h-full w-full object-cover"
          />
        </button>
      ))}
    </div>
  );
}

function Title({ first, second }: { first: string; second: string }) {
  return (
    <h2 className="mb-12 text-center text-3xl font-extrabold uppercase md:text-5xl">
      {first} <span className="rounded bg-[#5b2bf5] px-2">{second}</span>
    </h2>
  );
}

export default function FigmaSections() {
  const [popup, setPopup] = useState(false);

  // Open the popup shortly after the opening animation finishes.
  useEffect(() => {
    let timer = 0;
    const onStart = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (window.scrollY < window.innerHeight / 2) setPopup(true);
      }, 7500);
    };
    window.addEventListener("hero-intro-start", onStart);
    return () => {
      window.removeEventListener("hero-intro-start", onStart);
      window.clearTimeout(timer);
    };
  }, []);

  return (
    <>
      <section id="about" className={dark}>
        <div className="mx-auto mb-16 grid max-w-5xl grid-cols-2 gap-6 text-center md:grid-cols-4 md:gap-12">
          {STATS.map(([value, label]) => (
            <div
              key={label}
              className="rounded-2xl border border-white/50 py-6 text-[#5b2bf5]"
            >
              <b className="block text-4xl font-medium">{value}</b>
              <span className="text-sm uppercase">{label}</span>
            </div>
          ))}
        </div>
        <h2 className="text-center text-2xl font-extrabold text-[#5b2bf5] uppercase md:text-5xl md:leading-tight">
          Our purpose is to empower dreams
          <br className="hidden xl:block" /> &amp; build a culture of
          innovation.
        </h2>
        <p className="mx-auto mt-10 max-w-2xl text-center font-medium">
          E-Cell NIT Silchar is committed to fostering entrepreneurial spirit,
          nurturing innovative minds, and creating a dynamic ecosystem where
          students transform ideas into impactful ventures. For years, we’ve
          been empowering changemakers and redefining what’s possible. Explore
          our Purpose &amp; Vision, Journey, and more.
        </p>
      </section>

      <section
        id="events"
        className={`${dark} flex flex-col items-center justify-between gap-12 xl:flex-row`}
      >
        <div className="max-w-xl leading-8 text-white/70">
          <h2 className="mb-8 text-3xl font-extrabold text-white uppercase md:text-5xl">
            Ongoing <span className="rounded bg-[#5b2bf5] px-2">Events</span>
          </h2>
          <p>
            Throughout the year E-Cell NIT Silchar organizes various events
            based on Entrepreneurship and Innovation. From exciting competitions
            and insightful workshops to inspiring sessions and hands-on
            experiences, these events turn ideas into action. E-Cell provides
            students with a platform to think beyond the conventional, explore
            new possibilities, and build the skills, confidence, and mindset to
            create something impactful.
          </p>
          <p className="my-6">
            Come join the fun, spark your ideas, and be a part of the
            entrepreneurial journey with E-Cell NIT Silchar!
          </p>
          <Link href="/initiatives" className={`${btn} text-white`}>
            EXPLORE ↗
          </Link>
        </div>
        <PosterStack />
      </section>

      <section className={dark}>
        <Title first="Our" second="Visionaries" />
        <div className="mx-auto grid max-w-[63rem] gap-8 md:grid-cols-2 md:gap-x-7 lg:gap-y-24">
          {PEOPLE.map(([name, role], i) => (
            <motion.div
              key={name}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="relative flex min-h-32 items-stretch justify-between overflow-hidden rounded-xl border border-[#5b2bf5] bg-[#05061c] shadow-[0_4px_16px_#3a17c0] lg:h-44"
            >
              {/* blue light line that keeps passing across the card */}
              <motion.span
                aria-hidden
                className="pointer-events-none absolute -top-1/4 z-10 h-[150%] w-6 rotate-[30deg] bg-gradient-to-r from-transparent via-[#3b5bd9] to-transparent opacity-60 blur-[5px] motion-reduce:hidden"
                initial={{ left: "-30%" }}
                animate={{ left: "130%" }}
                // Cards take turns, so only one or two lines show at once.
                transition={{
                  duration: 1.8,
                  delay: i * 1.2,
                  repeat: Infinity,
                  repeatDelay: PEOPLE.length * 1.2 - 1.8,
                  ease: "linear",
                }}
              />
              <p className="min-w-0 self-center p-4 text-lg break-words sm:px-7 lg:text-[22px]">
                {name}
                <span className="mt-2 block text-xs font-semibold text-[#5b3df5] lg:text-sm">
                  {role}
                </span>
              </p>
              <img
                src={`/figma/v${i}.jpg`}
                alt={name}
                className="w-28 shrink-0 self-stretch object-cover sm:w-36 lg:w-[173px]"
              />
            </motion.div>
          ))}
        </div>
      </section>

      <section className={dark}>
        <div className="mx-auto max-w-5xl border border-white/40 p-5 shadow-[0_0_80px_#25108a] sm:p-8 md:p-12">
          <Title first="Director’s" second="Message" />
          <div className="flex flex-col items-center gap-10 md:flex-row md:items-start">
            <p className="leading-8 text-white/70">
              It is with immense pride and a profound sense of responsibility
              that I serve as the Director at NIT Silchar. Nestled in the
              vibrant and culturally rich landscape of Assam, NIT Silchar
              embodies the spirit of the region, serving as a cornerstone of
              academic excellence and innovation. We are committed to nurturing
              not only skilled engineers but visionary leaders who can transform
              ideas into impactful ventures. I strongly encourage our students
              to explore entrepreneurial opportunities and contribute towards
              building sustainable solutions for society.
            </p>
            <div className="w-48 shrink-0 font-bold text-[#7c5cff]">
              <img
                src="/figma/dir.jpg"
                alt="Director"
                className="mb-3 w-full rounded-lg"
              />
              Prof. Dilip Kumar Baidya
              <span className="block text-xs">
                Director, National Institute of Technology Silchar
              </span>
            </div>
          </div>
        </div>
      </section>

      <section className="relative bg-[#09090b] px-6 py-20 shadow-[0_-4px_30px_#3a17c0]">
        <Title first="Our" second="Testimonials" />
        <div className="mx-auto flex max-w-3xl flex-col items-center gap-8 md:flex-row md:items-start">
          <img
            src="/figma/mayank.jpg"
            alt="Mayank Yadav"
            className="h-32 w-32 shrink-0 rounded-full object-cover"
          />
          <blockquote className="text-lg leading-8 text-white/70 italic">
            “It was nostalgic to see NIT Silchar students and faculty. I really
            enjoyed the candid conversation with students and the energy in the
            room to do something big. Would love to come back soon and work
            towards building a solid entrepreneurial ecosystem in the campus.”
            <footer className="mt-6 text-base font-bold text-white not-italic">
              Mayank Yadav
              <span className="block text-xs text-[#7c5cff]">
                Senior Director (Products) @ Turing
              </span>
            </footer>
          </blockquote>
        </div>
      </section>

      <AnimatePresence>
        {popup && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[200] flex items-center justify-center bg-black/70 p-4"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Ongoing events"
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className="relative max-h-[calc(100svh-1.5rem)] w-full max-w-[380px] overflow-y-auto rounded-2xl border border-white/80 bg-gradient-to-b from-[#03020f] to-[#1b0445] px-5 py-[min(2.5rem,5svh)] text-center"
            >
              <button
                type="button"
                aria-label="Close"
                onClick={() => setPopup(false)}
                className="absolute top-3 right-5 text-lg font-bold"
              >
                X
              </button>
              <h3 className="text-xl font-extrabold sm:text-[22px]">
                ONGOING EVENTS
              </h3>
              <p className="mt-[min(1.5rem,2.5svh)] text-2xl font-bold tracking-[0.1em] text-[#4f36f5] sm:text-[26px]">
                ENGENIUS 5.0
              </p>
              <img
                src="/figma/poster.jpg"
                alt="Engenius 5.0 poster"
                className="mx-auto my-[min(1.75rem,3svh)] h-[min(220px,30svh)] w-auto shadow-[0_0_30px_#2e1a80]"
              />
              <div className="flex flex-col items-center gap-3">
                <Link href="/ENGENIUS" className={`${btn} w-52`}>
                  Register Now
                </Link>
                <a
                  href="/engenius-brochure.pdf"
                  download
                  className={`${btn} w-52`}
                >
                  Download Brochure
                </a>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
