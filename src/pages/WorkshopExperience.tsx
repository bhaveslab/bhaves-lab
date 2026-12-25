import { useEffect } from "react";
import { ExperienceReservation } from "../components/ExperienceReservations";
import { workshopExperiences } from "../experiences";
import { Link } from "../router";
import "../styles/observatory.css";
import "../styles/possibility-sessions.css";

export function WorkshopExperience({ experience }: { experience: (typeof workshopExperiences)[number] }) {
  useEffect(() => {
    document.title = `${experience.title} — BHAVÉ’S LAB`;
  }, [experience.title]);

  return (
    <div className="observatory sessions-world">
      <a className="lab-skip" href="#main">Skip to content</a>
      <header className="sessions-header">
        <Link to="/" className="lab-brand">BHAVÉ’S LAB</Link>
        <a href="/#experiences">← Experiences</a>
      </header>
      <main id="main" className="sessions-main">
        <p className="lab-kicker">WITH BHAVÉ</p>
        <h1>{experience.title}</h1>
        <p className="sessions-intro">{experience.description}</p>
        <ExperienceReservation reservation={experience.reservation} />
      </main>
    </div>
  );
}
