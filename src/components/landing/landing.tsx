"use client";

import { MotionConfig } from "framer-motion";
import { LandingNavbar } from "@/components/landing/navbar";
import { Hero } from "@/components/landing/hero";
import { Pain } from "@/components/landing/pain";
import { Shift } from "@/components/landing/shift";
import { How } from "@/components/landing/how";
import { Features } from "@/components/landing/features";
import { Quotes } from "@/components/landing/quotes";
import { Pricing } from "@/components/landing/pricing";
import { Faq } from "@/components/landing/faq";
import { FinalCta } from "@/components/landing/final-cta";
import { Footer } from "@/components/landing/footer";

export function Landing() {
  return (
    <MotionConfig reducedMotion="user">
      <LandingNavbar />
      <main>
        <Hero />
        <Pain />
        <Shift />
        <How />
        <Features />
        <Quotes />
        <Pricing />
        <Faq />
        <FinalCta />
      </main>
      <Footer />
    </MotionConfig>
  );
}
