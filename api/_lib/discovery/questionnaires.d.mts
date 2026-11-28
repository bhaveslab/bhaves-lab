type Language = 'en' | 'es' | 'fr' | 'ar' | 'zh';
type Section = { title: string; questions: string[] };
export function readQuestionnaires(): {
  v1: Record<Language, Section[]>;
  v2: Record<Language, { sections: Section[]; intro: string; closing: string }>;
};
