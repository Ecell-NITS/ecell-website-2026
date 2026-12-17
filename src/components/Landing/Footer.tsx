import React from "react";
import { Facebook, Instagram, Linkedin } from "lucide-react";
import Image from "next/image";
import ScrollToTopButton from "../About/ScrollToTopButton";

const Footer: React.FC = () => {
  return (
    <footer className="relative overflow-hidden border border-b-0 border-white bg-[#020617] pt-14 pb-10 lg:pt-[88px]">
      {/* Section Edge Fade */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-[1] h-24 bg-gradient-to-b from-[#020617] to-transparent" />

      <div className="mx-auto px-6 sm:px-8 lg:px-12 xl:px-16">
        {/* Changed Grid Logic: grid-cols-2 for mobile (2 layers), grid-cols-4 for desktop */}
        <div className="mb-16 grid grid-cols-2 gap-8 lg:mb-[72px] lg:grid-cols-4 lg:gap-16">
          <div className="col-span-2 lg:col-span-1">
            <Image
              src="https://res.cloudinary.com/dp92qug2f/image/upload/v1678341670/Ecell%20website/E-Cell-Logo-White_qhkb0q.webp"
              alt="E-Cell Logo"
              className="mb-5 h-11 w-auto lg:mb-7 lg:h-14"
              width={200}
              height={64}
              sizes="(max-width: 1024px) 200px, 200px"
              loading="lazy"
              placeholder="empty"
            />
            <p className="mb-7 pr-4 text-[13px] leading-[1.7] text-gray-500">
              Empowering the next generation of innovators at NIT Silchar. We
              build, nurture, and grow the entrepreneurial ecosystem of North
              East India.
            </p>
            <div className="flex gap-3.5">
              {[
                {
                  href: "https://www.facebook.com/ecell.nit.silchar/",
                  icon: Facebook,
                },
                {
                  href: "https://www.instagram.com/ecell.nitsilchar/",
                  icon: Instagram,
                },
                {
                  href: "https://www.linkedin.com/company/ecell-nit-silchar",
                  icon: Linkedin,
                },
              ].map((item, i) => {
                const IconComponent = item.icon;
                return (
                  <a
                    key={i}
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="glass flex h-9 w-9 items-center justify-center rounded-xl text-gray-400 transition-all hover:border-blue-500/30 hover:text-blue-500"
                  >
                    <IconComponent size={16} />
                  </a>
                );
              })}
            </div>
          </div>

          <div>
            <h4 className="mb-5 text-[11px] font-bold tracking-widest text-white uppercase lg:mb-7">
              Navigation
            </h4>
            <ul className="space-y-3.5">
              {[
                { label: "Home", href: "/" },
                { label: "About Us", href: "/about" },
                { label: "Events", href: "/initiatives" },
                { label: "Our Team", href: "/team" },
                { label: "Blogs", href: "/blogs" },
                { label: "Gallery", href: "/gallery" },
              ].map((item) => (
                <li key={item.label}>
                  <a
                    href={item.href}
                    className="text-[13px] text-gray-500 transition-colors hover:text-blue-400"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="mb-5 text-[11px] font-bold tracking-widest text-white uppercase lg:mb-7">
              Other Links
            </h4>
            <ul className="space-y-3.5">
              {[
                { label: "NIT Silchar", href: "http://www.nits.ac.in/" },
                { label: "Engenius", href: "/ENGENIUS" },
                { label: "Empresario", href: "/EMPRESARIO" },
                { label: "EIC", href: "/EIC-2026" },
                { label: "Eminence", href: "/EMINENCE" },
              ].map((item) => (
                <li key={item.label}>
                  <a
                    href={item.href}
                    target={item.href.startsWith("http") ? "_blank" : undefined}
                    rel={
                      item.href.startsWith("http")
                        ? "noopener noreferrer"
                        : undefined
                    }
                    className="text-[13px] text-gray-500 transition-colors hover:text-blue-400"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="col-span-2 lg:col-span-1">
            <h4 className="mb-5 text-[11px] font-bold tracking-widest text-white uppercase lg:mb-7">
              Newsletter
            </h4>
            <p className="mb-5 text-[13px] leading-[1.7] text-gray-500">
              Keep yourself updated. Subscribe to our monthly newsletter.
            </p>
            <div className="group relative">
              <input
                type="email"
                placeholder="Email address"
                className="w-full rounded-2xl border border-white/10 bg-white/5 px-5 py-3.5 text-[13px] text-white transition-all focus:border-blue-500 focus:outline-none"
              />
              <button className="absolute top-2 right-2 bottom-2 rounded-xl bg-blue-600 px-4 text-[13px] text-white transition-colors hover:bg-blue-700">
                Join
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-col items-center justify-between gap-6 border-t border-white/5 pt-10 md:flex-row">
          <p className="text-center text-[11px] text-gray-600 md:text-left">
            © {new Date().getFullYear()} E-Cell, NIT Silchar. All rights
            reserved.
          </p>
          {/* <div className="flex gap-8">
            <a
              href="#"
              className="text-xs text-gray-600 transition-colors hover:text-white"
            >
              Privacy Policy
            </a>
            <a
              href="#"
              className="text-xs text-gray-600 transition-colors hover:text-white"
            >
              Terms of Use
            </a>
          </div> */}
        </div>
      </div>

      <ScrollToTopButton />
    </footer>
  );
};

export default Footer;
