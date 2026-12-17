/* eslint-disable @typescript-eslint/ban-ts-comment */
// @ts-nocheck
"use client";

import React, { useState } from "react";
import toast from "react-hot-toast";
import api from "@/lib/api";

/*
  Sizes below were measured from the Figma design (1800px wide content area).
  --u = 1 design pixel, so everything scales with the screen width and keeps the
  same proportions as the design. max(...) stops text from getting too small on phones.
*/
const u = (n: number) => `calc(var(--u) * ${n})`;
const fs = (n: number, min = 14) => `max(${min}px, ${u(n)})`;

const ContactForm: React.FC = () => {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim() || !email.trim() || !message.trim()) {
      toast.error("Please fill in all fields");
      return;
    }

    setIsLoading(true);
    try {
      await api.post("/api/query/send", { name, email, message });
      toast.success(
        "Message sent successfully! We'll get back to you soon. 📩",
      );
      setName("");
      setEmail("");
      setMessage("");
    } catch (err: unknown) {
      const error = err as {
        response?: { data?: { message?: string; error?: string } };
      };
      toast.error(
        error.response?.data?.message ??
          error.response?.data?.error ??
          "Failed to send message. Please try again.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  const fieldStyle = {
    fontSize: fs(14, 13),
    paddingLeft: `max(14px, ${u(19)})`,
    paddingRight: `max(14px, ${u(19)})`,
  };
  const fieldClass =
    "w-full rounded-[12px] border border-[#0a1026] bg-[#040a21] text-white placeholder-[#99a1af] transition-colors focus:border-[#5c3cff] focus:outline-none";

  return (
    <section
      id="contactus"
      className="relative bg-[#020617] px-6 text-white lg:px-0"
      style={{
        "--u": "clamp(0.6px, calc(100vw / 1800), 1.1px)",
        paddingTop: `max(48px, ${u(70)})`,
        paddingBottom: `max(48px, ${u(80)})`,
      }}
    >
      {/* soft indigo glow at the top edge of the section */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 bg-gradient-to-b from-[#171552] to-transparent"
        style={{ height: u(60) }}
      />

      {/* Title + quote */}
      <div className="relative z-10 text-center">
        <h2
          className="flex justify-center font-extrabold tracking-tight"
          style={{
            fontSize: fs(59, 32),
            lineHeight: 1,
            gap: `max(16px, ${u(50)})`,
          }}
        >
          <span className="text-white">CONTACT</span>
          <span className="text-[#5c3cff]">US</span>
        </h2>
        <p
          className="font-light text-[#99a1af] italic"
          style={{ fontSize: fs(19, 13), marginTop: `max(14px, ${u(30)})` }}
        >
          “ We love hearing from passionate entrepreneurs, students, and
          partners! ”
        </p>
      </div>

      {/* Two columns */}
      <div
        className="relative z-10 mx-auto flex flex-col gap-10 lg:mx-0 lg:mr-[calc(var(--u)*182)] lg:ml-[calc(var(--u)*274)] lg:flex-row lg:items-start lg:justify-between"
        style={{ marginTop: `max(40px, ${u(112)})` }}
      >
        {/* Left: text */}
        <div className="lg:w-[calc(var(--u)*490)] lg:flex-none">
          <h3
            className="font-bold tracking-tight text-white"
            style={{ fontSize: fs(55, 34), lineHeight: 1 }}
          >
            Let&apos;s Connect!
          </h3>
          <p
            className="text-[#d1d5dc]"
            style={{
              fontSize: fs(20, 15),
              lineHeight: 1.65,
              marginTop: `max(16px, ${u(34)})`,
            }}
          >
            Have questions, ideas, or want to collaborate with{" "}
            <span className="whitespace-nowrap">
              <span className="font-bold text-white">E-CELL NITS</span>?
            </span>
            <br />
            Reach out to us and our team will get back to you as soon as
            possible.
          </p>
          <p
            className="text-[#d1d5dc]"
            style={{
              fontSize: fs(20, 15),
              lineHeight: 1.65,
              marginTop: `max(20px, ${u(40)})`,
            }}
          >
            8136099500, 7002431874
            <br />
            ecell@nits.ac.in
          </p>
        </div>

        {/* Right: form card */}
        <div
          className="w-full max-w-[482px] rounded-[20px] border border-[#322390] bg-[#030718] lg:w-[calc(var(--u)*482)] lg:max-w-none lg:flex-none"
          style={{ padding: `max(20px, ${u(38)})` }}
        >
          <form
            onSubmit={handleSubmit}
            className="flex flex-col"
            style={{ gap: `max(14px, ${u(19)})` }}
          >
            <input
              type="text"
              placeholder="Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className={fieldClass}
              style={{ ...fieldStyle, height: `max(46px, ${u(52)})` }}
            />
            <input
              type="email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className={fieldClass}
              style={{ ...fieldStyle, height: `max(46px, ${u(52)})` }}
            />
            <textarea
              placeholder="Message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              required
              className={`${fieldClass} resize-none`}
              style={{
                ...fieldStyle,
                height: `max(100px, ${u(120)})`,
                paddingTop: `max(12px, ${u(16)})`,
              }}
            />
            <button
              type="submit"
              disabled={isLoading}
              className="w-full rounded-[12px] bg-[#5c3cff] text-center font-bold text-white transition-colors hover:bg-[#4a30cc] disabled:cursor-not-allowed disabled:opacity-50"
              style={{
                fontSize: fs(14, 13),
                height: `max(46px, ${u(52)})`,
                marginTop: `max(8px, ${u(13)})`,
              }}
            >
              {isLoading ? "Sending..." : "Send Message"}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
};

export default ContactForm;
