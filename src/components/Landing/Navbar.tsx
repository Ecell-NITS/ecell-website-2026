"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { Menu, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

interface NavLink {
  name: string;
  href: string;
  /** Other path prefixes that should also mark this link active. */
  alsoActiveOn?: string[];
}

/* Your routes (same as the previous navbar). */
const NAV_LINKS: readonly NavLink[] = [
  { name: "HOME", href: "/" },
  // Blog posts live under /blog/<slug>, the list page is /blogs.
  { name: "BLOGS", href: "/blogs", alsoActiveOn: ["/blog"] },
  // { name: "RECRUITMENT", href: "/recruitment" },
  { name: "EVENTS", href: "/initiatives" },
  { name: "GALLERY", href: "/gallery" },
  { name: "TEAM", href: "/team" },
  { name: "ALUMNI", href: "/alumni" },
];

const isActive = (pathname: string, link: NavLink) => {
  if (link.href === "/") return pathname === "/";
  return [link.href, ...(link.alsoActiveOn ?? [])].some(
    (base) => pathname === base || pathname.startsWith(`${base}/`),
  );
};

/* 1px outline that is brighter at the top right than at the bottom left (the LOGIN button). */
const ringStyle: CSSProperties = {
  padding: 1,
  background:
    "linear-gradient(45deg, rgba(255,255,255,.28) 0%, rgba(255,255,255,.95) 70%)",
  WebkitMask:
    "linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)",
  WebkitMaskComposite: "xor",
  maskComposite: "exclude",
};

export default function Navbar() {
  const pathname = usePathname() ?? "/";
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const closeMenu = () => setOpen(false);

  // Slightly stronger glass once the page scrolls.
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close the mobile menu whenever the route changes.
  useEffect(() => setOpen(false), [pathname]);

  // Close on Escape, on a click outside, and when the desktop layout kicks in.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    const onPointer = (e: PointerEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node))
        setOpen(false);
    };
    const mq = window.matchMedia("(min-width: 1024px)");
    const onMq = () => mq.matches && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    mq.addEventListener("change", onMq);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
      mq.removeEventListener("change", onMq);
    };
  }, [open]);

  const focusRing =
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#14102a]";

  return (
    /*
      Fixed, like your previous navbar, so nothing in your layout moves.
      Hero animates the <nav> inside (it uses the `translate` property, which
      this component never sets, so the two do not fight).
    */
    <header className="pointer-events-none fixed inset-x-0 top-0 z-[150] px-4 sm:px-5">
      <nav
        ref={navRef}
        aria-label="Main"
        className="pointer-events-auto relative mx-auto mt-[33px] w-full max-w-[1128px]"
      >
        <div
          className={[
            "flex h-[51px] items-center justify-between rounded-full border px-4 backdrop-blur-xl transition-[background-color,box-shadow] duration-300 motion-reduce:transition-none sm:px-6 lg:grid lg:grid-cols-[1fr_auto_1fr] lg:px-[33px]",
            scrolled
              ? "border-white/[0.12] bg-[rgba(33,30,28,0.6)] shadow-[0_10px_30px_rgba(0,0,0,0.5)]"
              : "border-white/[0.08] bg-[rgba(33,30,28,0.3)]",
          ].join(" ")}
        >
          {/* Logo (left) */}
          <Link
            href="/"
            aria-label="E-Cell home"
            className={`relative block h-[30px] w-[30px] rounded-full transition-transform hover:scale-105 ${focusRing}`}
          >
            <Image
              src="/ecelllogo.png"
              alt="E-Cell Logo"
              fill
              sizes="30px"
              priority
              className="object-contain brightness-0 invert"
            />
          </Link>

          {/* Desktop links (center) */}
          <ul className="hidden items-center gap-9 lg:flex">
            {NAV_LINKS.map((link) => (
              <li key={link.name}>
                <Link
                  href={link.href}
                  aria-current={isActive(pathname, link) ? "page" : undefined}
                  className={`block rounded-sm py-1 text-[13px] leading-none text-white transition-opacity hover:opacity-70 ${focusRing}`}
                >
                  {link.name}
                </Link>
              </li>
            ))}
          </ul>

          {/* Right: avatar or LOGIN (desktop), hamburger (mobile) */}
          <div className="flex items-center justify-self-end">
            {user ? (
              <Link
                href="/dashboard"
                aria-label="Dashboard"
                className={`hidden h-[30px] w-[30px] items-center justify-center overflow-hidden rounded-full border border-blue-500/20 bg-blue-500/10 shadow-[0_0_15px_rgba(59,130,246,0.3)] transition-transform hover:scale-110 lg:flex ${focusRing}`}
              >
                <Image
                  src={user?.picture || "/profile_picture_holder.webp"}
                  alt="Profile"
                  width={30}
                  height={30}
                  className="h-full w-full object-cover"
                />
              </Link>
            ) : (
              <Link
                href="/login"
                className={`relative hidden h-[30px] items-center rounded-full px-3 text-[13px] leading-none text-white transition-colors hover:bg-white/10 lg:flex ${focusRing}`}
              >
                <span
                  aria-hidden
                  className="pointer-events-none absolute inset-0 rounded-full"
                  style={ringStyle}
                />
                LOGIN
              </Link>
            )}

            <button
              ref={buttonRef}
              type="button"
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
              aria-controls={panelId}
              onClick={() => setOpen((v) => !v)}
              className={`grid h-9 w-9 place-items-center rounded-full text-white transition-colors hover:bg-white/10 lg:hidden ${focusRing}`}
            >
              {open ? (
                <X size={22} strokeWidth={1.5} />
              ) : (
                <Menu size={22} strokeWidth={1.5} />
              )}
            </button>
          </div>
        </div>

        {/* Mobile panel */}
        <div
          id={panelId}
          className={`absolute inset-x-0 top-full mt-2 origin-top rounded-3xl border border-white/[0.1] bg-[#0c0c0e]/95 p-3 shadow-[0_20px_50px_rgba(0,0,0,0.55)] backdrop-blur-xl transition-[opacity,transform,visibility] duration-200 motion-reduce:transition-none lg:hidden ${
            open
              ? "visible scale-100 opacity-100"
              : "invisible scale-95 opacity-0"
          }`}
        >
          <ul className="flex flex-col">
            {NAV_LINKS.map((link) => {
              const active = isActive(pathname, link);
              return (
                <li key={link.name}>
                  <Link
                    href={link.href}
                    onClick={closeMenu}
                    aria-current={active ? "page" : undefined}
                    className={`block rounded-xl px-4 py-3 text-[15px] tracking-wide transition-colors ${focusRing} ${
                      active
                        ? "bg-white/[0.08] text-white"
                        : "text-white/80 hover:bg-white/[0.05] hover:text-white"
                    }`}
                  >
                    {link.name}
                  </Link>
                </li>
              );
            })}
          </ul>
          {user ? (
            <Link
              href="/dashboard"
              onClick={closeMenu}
              className={`mt-2 flex h-11 items-center justify-center rounded-full text-[15px] tracking-wide text-blue-300 transition-colors hover:bg-white/10 hover:text-blue-200 ${focusRing}`}
            >
              DASHBOARD
            </Link>
          ) : (
            <Link
              href="/login"
              onClick={closeMenu}
              className={`relative mt-2 flex h-11 items-center justify-center rounded-full text-[15px] tracking-wide text-white transition-colors hover:bg-white/10 ${focusRing}`}
            >
              <span
                aria-hidden
                className="pointer-events-none absolute inset-0 rounded-full"
                style={ringStyle}
              />
              LOGIN
            </Link>
          )}
        </div>
      </nav>
    </header>
  );
}