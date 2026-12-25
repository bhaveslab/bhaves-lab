type RetreatEdition = {
  location: string;
  country: string;
  edition: string;
  dates: string;
  description: string;
  socialDescription: string;
  hero: { desktop: string; mobile: string; social: string; alt: string; width: number; height: number };
  gallery: { src: string; alt: string; caption: string; width: number; height: number }[];
  credits: { title: string; source: string; license: string; licenseUrl: string }[];
  productHandle: string;
  reservationsOpen: boolean;
};

// Switch the featured key to rotate editions. Keep earlier records and their images.
export const featuredRetreatEdition = "tulum-edition-one";

export const retreatEditions: Record<string, RetreatEdition> = {
  "tulum-edition-one": {
    location: "Tulum",
    country: "Mexico",
    edition: "Edition One",
    dates: "",
    description: "On Mexico’s Caribbean coast, Tulum is the setting for The Living Retreat’s first edition. Listen to Spanish as it’s spoken day to day, take in the flavors and rhythms of the region, and see what catches your attention when you give yourself time to look.",
    socialDescription: "Explore Spanish, culture and consciousness in Tulum with Bhavé.",
    hero: {
      desktop: "/retreat/tulum-1680.webp",
      mobile: "/retreat/tulum-820.webp",
      social: "/retreat/tulum-social.jpg",
      alt: "Sunlit palms and turquoise water on Tulum’s Caribbean coast.",
      width: 1680,
      height: 1120,
    },
    gallery: [
      {
        src: "/retreat/tulum-820.webp",
        alt: "Palms overlooking the turquoise Caribbean in Tulum",
        caption: "The Caribbean coast in Tulum.",
        width: 820,
        height: 547,
      },
      {
        src: "/retreat/merida-market.webp",
        alt: "Tortillas and fresh produce at a market stall in Mérida, Yucatán",
        caption: "Tortillas and produce at a market in Mérida, Yucatán.",
        width: 1100,
        height: 920,
      },
    ],
    credits: [
      {
        title: "Tulum coast by Amar Preciado",
        source: "https://www.pexels.com/photo/tulum-beach-with-palm-trees-and-turquoise-waters-31688473/",
        license: "Pexels License",
        licenseUrl: "https://www.pexels.com/license/",
      },
      {
        title: "Mérida market by Marysol*",
        source: "https://commons.wikimedia.org/wiki/File:M%C3%A9rida_market.jpg",
        license: "CC BY-SA 2.0, resized",
        licenseUrl: "https://creativecommons.org/licenses/by-sa/2.0/",
      },
    ],
    productHandle: "the-living-retreat-tulum-edition-one",
    reservationsOpen: false,
  },
};
