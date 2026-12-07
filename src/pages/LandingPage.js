
import LandingNavbar from "../components/landing/LandingNavbar";
import HeroSection from "../components/landing/HeroSection";
import LandingTransition from "../components/landing/LandingTransition";
import VisionSection from "../components/landing/VisionSection";
import FeaturesSection from "../components/landing/FeaturesSection";

import "../styles/landing/landing.css";
import SyncSection from "../components/landing/SyncSection";

// ============================================
// FINITY FUSION — LANDING PAGE
// ============================================

export default function LandingPage() {
  return (
    <div
      id="inicio"
      className="finity-landing"
    >
      <LandingNavbar />

      <main>
        <HeroSection />

        <LandingTransition />

        <VisionSection />

        <FeaturesSection />
        <SyncSection />

        {/* Finity Experience */}
      </main>

      {/* Landing Footer */}
    </div>
  );
}
