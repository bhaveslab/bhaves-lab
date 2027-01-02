import { experiences, requestAvailability, reservationUrl, reservationsComingSoon, type Reservation } from "../experiences";
import "../styles/possibility-sessions.css";
import "../styles/experience-reservations.css";

export function ExperienceReservation({ reservation }: { reservation: Reservation }) {
  const url = reservationUrl(reservation);

  return url
    ? <a className="lab-button" href={url}>Reserve Your Experience <span aria-hidden="true">↗</span></a>
    : <p className="experience-status">{reservationsComingSoon}</p>;
}

export function ExperienceList() {
  const entries = experiences.map((experience) => ({
    ...experience,
    shopifyUrl: reservationUrl(experience.reservation),
  }));
  const allClosed = entries.every(({ shopifyUrl }) => !shopifyUrl);

  return (
    <section id="experiences" className="sessions-invitation experience-list" aria-labelledby="experiences-heading">
      <h2 id="experiences-heading">Experiences with <em>Bhavé.</em></h2>
      {allClosed && <p className="experience-status">{requestAvailability}</p>}
      <ul>
        {entries.map(({ title, path, shopifyUrl }) => (
          <li key={path}>
            <a className="experience-detail-link" href={path}>{title} <span aria-hidden="true">↗</span></a>
            {shopifyUrl
              ? <a className="lab-button" href={shopifyUrl} aria-label={`Reserve ${title}`}>Reserve Your Experience</a>
              : !allClosed && <p className="experience-status">{reservationsComingSoon}</p>}
          </li>
        ))}
      </ul>
    </section>
  );
}
