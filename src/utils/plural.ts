/**
 * One string per CLDR plural category. Ukrainian needs `one` (1, 21), `few`
 * (2–4, 22–24) and `many` (5–20, 25…); English only `one` and `other`, and
 * fills the rest with its `other` form. `other` covers fractions.
 */
export interface PluralForms {
  one: string;
  few: string;
  many: string;
  other: string;
}

/** Picks the form `count` takes in `locale` ("uk" | "en"). */
export function pluralForm(count: number, forms: PluralForms, locale: string): string {
  const category = new Intl.PluralRules(locale === "uk" ? "uk-UA" : "en-GB").select(count);
  return category in forms ? forms[category as keyof PluralForms] : forms.other;
}
