import { featuredRetreatEdition, retreatEditions } from "../retreat-editions";

export type Reservation = {
  productHandle: string;
  reservationsOpen: boolean;
};

type Experience = {
  title: string;
  path: string;
  description: string;
  reservation: Reservation;
};

export const reservationsComingSoon = "Reservations Opening Soon";

export const requestAvailability = "Request Availability";

export function reservationUrl({ productHandle, reservationsOpen }: Reservation) {
  return reservationsOpen && productHandle
    ? `https://shop.bhaveslab.com/products/${encodeURIComponent(productHandle)}`
    : null;
}

const retreat = retreatEditions[featuredRetreatEdition];

export const livingRetreat: Experience = {
  title: "The Living Retreat",
  path: "/the-living-retreat",
  description: "Language, culture and consciousness through everyday life.",
  reservation: retreat,
};

export const privateSessions: Experience = {
  title: "Private Possibility Sessions",
  path: "/sessions",
  description: "One-on-one conversations with Bhavé about what you’re observing and what’s possible.",
  reservation: { productHandle: "private-possibility-sessions", reservationsOpen: false },
};

export const workshopExperiences: Experience[] = [
  {
    title: "I Am a Natural Resource Workshop",
    path: "/experiences/i-am-a-natural-resource-workshop",
    description: "Explore how your presence, awareness and choices shape what’s possible in everyday life.",
    reservation: { productHandle: "i-am-a-natural-resource-workshop", reservationsOpen: false },
  },
  {
    title: "The Art of Observation Workshop",
    path: "/experiences/the-art-of-observation-workshop",
    description: "Practice distinguishing what you observe from the meaning you give it.",
    reservation: { productHandle: "the-art-of-observation-workshop", reservationsOpen: false },
  },
  {
    title: "Returning to Core Spiritual Lessons",
    path: "/experiences/returning-to-core-spiritual-lessons",
    description: "Explore consciousness, presence and self-observation with Bhavé.",
    reservation: { productHandle: "returning-to-core-spiritual-lessons", reservationsOpen: false },
  },
];

export const experiences = [livingRetreat, privateSessions, ...workshopExperiences];
