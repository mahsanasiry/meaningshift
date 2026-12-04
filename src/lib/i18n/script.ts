import { getLanguageLabel, isSupportedLanguage, type SupportedLanguageCode } from "./languages";

export type DominantScript = "latin" | "arabic" | "mixed" | "unknown";

const MIN_LETTERS = 8;
const DOMINANCE = 0.75;

// Counts only letters, so digits and punctuation never tip the balance.
export function dominantScript(text: string): DominantScript {
  let latin = 0;
  let arabic = 0;
  for (const character of text) {
    if (!/\p{L}/u.test(character)) {
      continue;
    }
    if (/\p{Script=Latin}/u.test(character)) {
      latin += 1;
    } else if (/\p{Script=Arabic}/u.test(character)) {
      arabic += 1;
    }
  }

  const letters = latin + arabic;
  if (letters < MIN_LETTERS) {
    return "unknown";
  }
  if (latin / letters >= DOMINANCE) {
    return "latin";
  }
  return arabic / letters >= DOMINANCE ? "arabic" : "mixed";
}

const EXPECTED_SCRIPT: Record<SupportedLanguageCode, "latin" | "arabic"> = {
  en: "latin",
  fa: "arabic",
};

// A wrong language label breaks both the direction of the text and the detection, so a clear
// clash is reported. Short, mixed or unclear text is given the benefit of the doubt.
export function languageScriptMismatch(text: string, languageCode: string): string | null {
  if (!isSupportedLanguage(languageCode)) {
    return null;
  }
  const found = dominantScript(text);
  if (found === "unknown" || found === "mixed" || found === EXPECTED_SCRIPT[languageCode]) {
    return null;
  }

  const written = found === "latin" ? "the Latin alphabet" : "Persian or Arabic script";
  const chosen = getLanguageLabel(languageCode).replace(/\s*\(.*\)$/u, "");
  return `This text is written in ${written}, but the language is set to ${chosen}. Choose the matching language.`;
}
