
import LandingNavbar from "../components/landing/LandingNavbar";
import HeroSection from "../components/landing/HeroSection";

import "../styles/landing/landing.css";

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
      </main>
    </div>
  );
}
