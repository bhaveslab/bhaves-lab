export const UNLIMITED_PAYMENT_LINK = {
  id: "plink_1Ud8sH2c1Eq7UIp47XOCobYF",
  url: "https://buy.stripe.com/eVq28k7wo21s0sK1gLbQY0y",
} as const;

export const EBOOKS = {
  journal: {
    sku: "natural-resource-journal-en-v1",
    language: "English",
    lang: "en",
    title: "I Am a Natural Resource",
    subtitle: "A Journal of Formation — Living Laboratory Edition",
    cents: 1500,
    currency: "usd",
    pages: 40,
    filename: "I_Am_a_Natural_Resource_Journal_Fillable.pdf",
    sha256: "cbb1c57a707d579e4fe8c654201384f0d810cce8a29d6e0a2062475a900bcf6d",
    bytes: 4062386,
    path: "ebooks/cbb1c57a707d579e4fe8c654201384f0d810cce8a29d6e0a2062475a900bcf6d.pdf",
    priceEnv: "STRIPE_EBOOK_JOURNAL_PRICE_ID",
  },
  unlimited: {
    sku: "unlimited-possibilities-en-v1",
    language: "English",
    lang: "en",
    title: "Unlimited Possibilities",
    subtitle: "The Pattern of Choice",
    cents: 1000,
    currency: "usd",
    pages: 17,
    filename: "Unlimited_Possibilities_The_Pattern_of_Choice.pdf",
    sha256: "1abb66ccdfe5b324dffbefe62d48edd34cdbc869356c004f450cb2cfd55be42b",
    bytes: 3643117,
    path: "ebooks/1abb66ccdfe5b324dffbefe62d48edd34cdbc869356c004f450cb2cfd55be42b.pdf",
    priceEnv: "STRIPE_EBOOK_GAME_PRICE_ID",
  },
  // Historical edition keys are retained solely to honor prior paid receipts.
  game: {
    sku: "possibility-game-en-v2",
    language: "English",
    lang: "en",
    title: "The Possibility Game",
    subtitle: "One Shot. One Character. Your Life Is the Playing Field.",
    cents: 1000,
    currency: "usd",
    pages: 14,
    filename: "The_Possibility_Game_One_Shot.pdf",
    sha256: "97cf0aecaf4574abfa96910c2f6e5ce7bcba391f0c6837fa9721b3296c6e3e5e",
    bytes: 2900537,
    path: "ebooks/97cf0aecaf4574abfa96910c2f6e5ce7bcba391f0c6837fa9721b3296c6e3e5e.pdf",
    priceEnv: "STRIPE_EBOOK_GAME_PRICE_ID",
  },
  // Historical receipts retain the original asset and price checks.
  gameLegacy: {
    sku: "possibility-game-en-v1",
    language: "English",
    lang: "en",
    title: "The Possibility Game",
    subtitle: "30 Days to a Possible Reality — and Beyond",
    cents: 999,
    currency: "usd",
    pages: 49,
    filename: "The_Possibility_Game_Observatory_Edition.pdf",
    sha256: "14cce07e292853a1e2046df796124f48e78051f1b878241e9f0acd0749fba83d",
    bytes: 2979876,
    path: "ebooks/14cce07e292853a1e2046df796124f48e78051f1b878241e9f0acd0749fba83d.pdf",
    priceEnv: "STRIPE_EBOOK_GAME_LEGACY_PRICE_ID",
  },
} as const;
export type Edition = keyof typeof EBOOKS;
export function editionForSku(sku: unknown): Edition | null {
  return (Object.keys(EBOOKS) as Edition[]).find((key) => EBOOKS[key].sku === sku) ?? null;
}
export class EbookError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

export const JOURNAL_ORIGINAL = {
  filename: "I_Am_a_Natural_Resource_Journal_Final.pdf",
  bytes: 4007465,
  sha256: "22073c887f15a45ba4b2b4b62ea2484f104607d6e02d568dc0f9fa96b2e1562a",
  path: "ebooks/22073c887f15a45ba4b2b4b62ea2484f104607d6e02d568dc0f9fa96b2e1562a.pdf",
} as const;
