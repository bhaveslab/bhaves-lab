/* Discovery completion-page optional reading card.
 * Mount ONLY after a confirmed submission and receipt. No participant data is read or transmitted.
 */
(() => {
  'use strict';
  const COPY = {
    en: {
      eyebrow: 'OPTIONAL READING', title: 'Unlimited Possibilities', subtitle: 'The Pattern of Choice',
      description: 'If you would like to explore observation, choice, and possibility further, this book is available independently of your Discovery participation.',
      cta: 'Explore the book', price: '$10 · Digital book', disclaimer: 'Optional. No purchase is required.'
    },
    es: {
      eyebrow: 'LECTURA OPCIONAL', title: 'Unlimited Possibilities', subtitle: 'The Pattern of Choice',
      description: 'Si deseas explorar más sobre la observación, las decisiones y las posibilidades, este libro está disponible de forma independiente de tu participación en Discovery.',
      cta: 'Explorar el libro', price: '10 USD · Libro digital', disclaimer: 'Opcional. No es necesario comprar nada.'
    },
    fr: {
      eyebrow: 'LECTURE FACULTATIVE', title: 'Unlimited Possibilities', subtitle: 'The Pattern of Choice',
      description: 'Si vous souhaitez approfondir l’observation, le choix et les possibilités, ce livre est proposé indépendamment de votre participation à Discovery.',
      cta: 'Découvrir le livre', price: '10 USD · Livre numérique', disclaimer: 'Facultatif. Aucun achat nécessaire.'
    },
    ar: {
      eyebrow: 'قراءة اختيارية', title: 'Unlimited Possibilities', subtitle: 'The Pattern of Choice',
      description: 'إذا رغبت في استكشاف الملاحظة والاختيار والإمكانات بمزيد من العمق، فهذا الكتاب متاح بشكل مستقل عن مشاركتك في Discovery.',
      cta: 'استكشف الكتاب', price: '10 دولارات أمريكية · كتاب رقمي', disclaimer: 'اختياري. لا يلزم أي شراء.'
    },
    zh: {
      eyebrow: '可选阅读', title: 'Unlimited Possibilities', subtitle: 'The Pattern of Choice',
      description: '如果你想进一步探索观察、选择与可能性，可以独立于 Discovery 的参与过程了解这本书。',
      cta: '了解这本书', price: '10 美元 · 电子书', disclaimer: '完全自愿，无需购买。'
    }
  };
  const BOOK_URL = 'https://bhaveslab.com/library';
  const COVER_URL = '/observatory/unlimited-possibilities-final-cover.webp';
  function resolveLocale(value) {
    const base = String(value || 'en').toLowerCase().split(/[-_]/)[0];
    return Object.prototype.hasOwnProperty.call(COPY, base) ? base : 'en';
  }
  function addText(parent, tag, value, className) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    node.textContent = value;
    parent.appendChild(node);
    return node;
  }
  function mount(container, locale = 'en') {
    if (!(container instanceof Element)) return false;
    if (document.getElementById('discovery-book-promo')) return true;
    const lang = resolveLocale(locale);
    const copy = COPY[lang];
    const aside = document.createElement('aside');
    aside.id = 'discovery-book-promo';
    aside.className = 'discovery-book-promo';
    aside.setAttribute('aria-label', copy.eyebrow);
    aside.setAttribute('lang', lang === 'zh' ? 'zh-Hans' : lang);
    aside.setAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr');
    const image = document.createElement('img');
    image.src = COVER_URL;
    image.alt = 'Unlimited Possibilities — The Pattern of Choice';
    image.loading = 'lazy';
    image.width = 140;
    image.height = 210;
    aside.appendChild(image);
    const body = document.createElement('div');
    body.className = 'discovery-book-promo__body';
    addText(body, 'p', copy.eyebrow, 'discovery-book-promo__eyebrow');
    addText(body, 'h2', copy.title, 'discovery-book-promo__title');
    addText(body, 'p', copy.subtitle, 'discovery-book-promo__subtitle');
    addText(body, 'p', copy.description, 'discovery-book-promo__description');
    addText(body, 'p', copy.price, 'discovery-book-promo__price');
    const link = document.createElement('a');
    link.className = 'discovery-book-promo__link';
    link.href = BOOK_URL;
    link.textContent = copy.cta;
    body.appendChild(link);
    addText(body, 'p', copy.disclaimer, 'discovery-book-promo__disclaimer');
    aside.appendChild(body);
    container.appendChild(aside);
    return true;
  }
  window.DiscoveryBookPromo = Object.freeze({ mount, BOOK_URL, COVER_URL, supportedLocales: Object.keys(COPY) });
})();
