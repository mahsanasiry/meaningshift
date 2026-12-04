import { describe, expect, it } from "vitest";
import { dominantScript, languageScriptMismatch } from "@/lib/i18n/script";

const ENGLISH = "The ministry said unemployment fell by four percent";
const PERSIAN = "وزارت اعلام کرد که نرخ بیکاری کاهش یافت";

describe("dominantScript", () => {
  it("recognises Latin and Persian text", () => {
    expect(dominantScript(ENGLISH)).toBe("latin");
    expect(dominantScript(PERSIAN)).toBe("arabic");
  });

  it("ignores digits and punctuation", () => {
    expect(dominantScript("۱۲۳ ۴۵۶ ۷۸۹ ... !!! 12345 67890")).toBe("unknown");
  });

  it("does not guess from very little text", () => {
    expect(dominantScript("Hello")).toBe("unknown");
    expect(dominantScript("")).toBe("unknown");
  });

  it("calls an even mix mixed", () => {
    expect(dominantScript("ministry said وزارت اعلام کرد")).toBe("mixed");
  });

  it("keeps Persian text with a few Latin words Persian", () => {
    expect(dominantScript("وزارت بهداشت و سازمان WHO گزارش دادند که آمار تغییر کرده")).toBe(
      "arabic",
    );
  });
});

describe("languageScriptMismatch", () => {
  it("accepts text that matches its language", () => {
    expect(languageScriptMismatch(ENGLISH, "en")).toBeNull();
    expect(languageScriptMismatch(PERSIAN, "fa")).toBeNull();
  });

  it("explains English text labelled Persian", () => {
    const message = languageScriptMismatch(ENGLISH, "fa");
    expect(message).toContain("Latin alphabet");
    expect(message).toContain("set to Persian");
  });

  it("explains Persian text labelled English", () => {
    const message = languageScriptMismatch(PERSIAN, "en");
    expect(message).toContain("Persian or Arabic script");
    expect(message).toContain("set to English");
  });

  it("gives short, mixed and unsupported cases the benefit of the doubt", () => {
    expect(languageScriptMismatch("Prices", "fa")).toBeNull();
    expect(languageScriptMismatch("ministry said وزارت اعلام کرد", "fa")).toBeNull();
    expect(languageScriptMismatch(ENGLISH, "fr")).toBeNull();
  });
});
