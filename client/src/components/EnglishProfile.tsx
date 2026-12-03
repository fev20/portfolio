import { ArrowRight, ArrowUpRight } from "lucide-react";
import { profile, skills } from "@/data/portfolio";

export default function EnglishProfile() {
  return (
    <div className="site-inner profile-sections">
      <section id="about">
        <h2>About me</h2>
        <div>
          <p>
            I’m a computer engineering student at Konkuk University’s GLOCAL
            Campus. Through the seKUrity student group, I study web security,
            cryptography and incident response.
          </p>
          <p>
            My current interests include hardware fault injection and the
            software that runs on embedded devices. I use Arduino and Raspberry
            Pi to connect what I learn about hardware to observable system
            behavior.
          </p>
        </div>
      </section>
      <section id="skills">
        <h2>Skills</h2>
        <div className="profile-skill-list">
          {skills.map(skill => (
            <div key={skill.category}>
              <h3>{skill.category}</h3>
              <p>{skill.items.join(" · ")}</p>
            </div>
          ))}
        </div>
      </section>
      <section id="projects">
        <h2>Projects</h2>
        <div>
          <p>
            My project archive includes web security studies, embedded hardware
            work and educational demos.
          </p>
          <a className="visitor-text-link" href="/en/projects/">
            Browse all projects
            <ArrowRight size={16} />
          </a>
        </div>
      </section>
      <section id="experience">
        <h2>Experience</h2>
        <div>
          <p>
            I joined WhiteHat School’s fourth cohort, mentored members of
            seKUrity and helped organize student coding activities. At AND-LAB I
            investigated Android hardware and prepared PinePhone experiments.
          </p>
          <a className="visitor-text-link" href="/#experience">
            Experience records in Korean
            <ArrowRight size={16} />
          </a>
        </div>
      </section>
      <section id="education">
        <h2>Education</h2>
        <div>
          <p>
            At Konkuk University’s GLOCAL Campus, I study computer engineering.
            My additional training includes network and operating-system
            security, incident response and semiconductor design.
          </p>
          <a className="visitor-text-link" href="/#education">
            Courses and credentials in Korean
            <ArrowRight size={16} />
          </a>
        </div>
      </section>
      <section id="demos">
        <h2>Recorded demos</h2>
        <div>
          <p>
            The embedded DOOM project documents work on an IP camera and shows
            how the team approached the hardware and firmware.
          </p>
          <a className="visitor-text-link" href="/demos/embedded-doom-port/">
            Demo record in Korean
            <ArrowRight size={16} />
          </a>
        </div>
      </section>
      <section id="ai-development">
        <h2>AI in Practice</h2>
        <div>
          <p>
            Each tool description explains what I set out to test, how AI
            assisted implementation and what the evidence supports.
          </p>
          <a className="visitor-text-link" href="/en/tools/">
            Explore tools and demos
            <ArrowRight size={16} />
          </a>
        </div>
      </section>
      <section id="contact">
        <h2>Contact</h2>
        <div className="hero-actions">
          <a className="visitor-text-link" href={`mailto:${profile.email}`}>
            Email
            <ArrowUpRight size={16} />
          </a>
          <a
            className="visitor-text-link"
            href={profile.github}
            target="_blank"
            rel="noopener noreferrer"
          >
            GitHub
            <ArrowUpRight size={16} />
          </a>
          {profile.blog && (
            <a
              className="visitor-text-link"
              href={profile.blog}
              target="_blank"
              rel="noopener noreferrer"
            >
              Blog in Korean
              <ArrowUpRight size={16} />
            </a>
          )}
        </div>
      </section>
    </div>
  );
}
