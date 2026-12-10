"use client";

import { useEffect } from "react";
import Header from "@/components/Header";
import Hero from "@/components/Hero";
import SaleTicker from "@/components/SaleTicker";
import StatsBar from "@/components/StatsBar";
import ProfessionalCleaning from "@/components/ProfessionalCleaning";
import EngineeredPerformance from "@/components/EngineeredPerformance";
import WashWithoutLimits from "@/components/WashWithoutLimits";
import FourSteps from "@/components/FourSteps";
import UseCase from "@/components/UseCase";
import ComparisonTable from "@/components/ComparisonTable";
import CompactModules from "@/components/CompactModules";
import CustomerReviewsUnboxings from "@/components/CustomerReviewsUnboxings";
import Testimonials from "@/components/Testimonials";
import CTABanner from "@/components/CTABanner";
import Footer from "@/components/Footer";
import MobileStickyBuyBar from "@/components/MobileStickyBuyBar";

export default function Home() {
  useEffect(() => {
    // Ensure the page always opens at the Hero section (top) on load
    if (typeof window !== "undefined" && !window.location.hash) {
      if ("scrollRestoration" in window.history) {
        window.history.scrollRestoration = "manual";
      }
      window.scrollTo(0, 0);
    }
  }, []);

  return (
    <main>
      <Header />
      <div className="relative z-[2] bg-white lg:shadow-[0_30px_60px_rgba(0,0,0,0.4)]">
        <Hero />
        <SaleTicker />
        <StatsBar />
        <EngineeredPerformance />
        <ProfessionalCleaning />
        <WashWithoutLimits />
        <FourSteps />
        <UseCase />
        <ComparisonTable />
        <CompactModules />
        <CustomerReviewsUnboxings />
        <Testimonials />
        <CTABanner />
      </div>
      <Footer stickyReveal />
      <MobileStickyBuyBar />
    </main>
  );
}
