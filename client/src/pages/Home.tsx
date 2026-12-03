import { useEffect } from "react";
import { currentLocale, type VisitorProps } from "@/lib/visitorLocale";
import VisitorHero from "@/components/VisitorHero";
import FeaturedWork from "@/components/FeaturedWork";
import EnglishProfile from "@/components/EnglishProfile";
import AboutSection from "@/components/sections/AboutSection";
import SkillsSection from "@/components/sections/SkillsSection";
import ProjectsSection from "@/components/sections/ProjectsSection";
import ExperienceSection from "@/components/sections/ExperienceSection";
import EducationSection from "@/components/sections/EducationSection";
import DemosSection from "@/components/sections/DemosSection";
import AiDevelopmentSection from "@/components/sections/AiDevelopmentSection";
import ContactSection from "@/components/sections/ContactSection";

export default function Home({ locale = currentLocale() }: VisitorProps) {
  useEffect(() => {
    let pending = "";
    try {
      pending = sessionStorage.getItem("pendingScroll") ?? "";
      sessionStorage.removeItem("pendingScroll");
    } catch {
      /* Storage can be disabled. */
    }
    const section =
      window.location.hash.slice(1) ||
      new URLSearchParams(location.search).get("section") ||
      pending;
    const frame = window.requestAnimationFrame(() => {
      if (section)
        document
          .getElementById(section)
          ?.scrollIntoView({ behavior: "instant" });
      window.dispatchEvent(new Event("portfolio:ready"));
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);
  return (
    <main className="visitor-home">
      <VisitorHero locale={locale} />
      <FeaturedWork locale={locale} />
      {locale === "en" ? (
        <EnglishProfile />
      ) : (
        <div className="profile-original">
          <AboutSection />
          <SkillsSection />
          <ProjectsSection />
          <ExperienceSection />
          <EducationSection />
          <DemosSection />
          <AiDevelopmentSection />
          <ContactSection />
        </div>
      )}
    </main>
  );
}
