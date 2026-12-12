import type { DifferenceCategory } from "@/features/pairs/schemas";

export type SampleVersion = {
  body: string;
  language: "en" | "fa";
  sourceName: string;
  sourceUrl: string;
  publishedOn: string;
};

export type SamplePair = {
  title: string;
  a: SampleVersion;
  b: SampleVersion;
  // What the detection engine should flag. The tests check this against the engine, so the
  // samples double as a record of what each kind of difference looks like.
  expected: readonly DifferenceCategory[];
};

const DAILY = { sourceName: "Example Daily", language: "en" } as const;
const GAZETTE = { sourceName: "Sample Gazette", language: "en" } as const;
const EMROOZ = { sourceName: "نمونه امروز", language: "fa" } as const;
const SHAHR = { sourceName: "روزنامه آزمایشی", language: "fa" } as const;

let counter = 0;
function url(host: string): string {
  counter += 1;
  return `https://example.org/${host}/${counter}`;
}

function en(
  source: typeof DAILY | typeof GAZETTE,
  body: string,
  publishedOn: string,
): SampleVersion {
  return { ...source, body, sourceUrl: url(source === DAILY ? "daily" : "gazette"), publishedOn };
}

function fa(
  source: typeof EMROOZ | typeof SHAHR,
  body: string,
  publishedOn: string,
): SampleVersion {
  return { ...source, body, sourceUrl: url(source === EMROOZ ? "emrooz" : "shahr"), publishedOn };
}

// Every sentence, source and address here is made up for demonstration.
export const SAMPLE_PAIRS: readonly SamplePair[] = [
  // Faithful translations: nothing should be flagged.
  {
    title: "Faithful: budget approval",
    a: en(DAILY, "The city council approved the budget on Monday.", "2026-03-02"),
    b: fa(EMROOZ, "شورای شهر روز دوشنبه بودجه را تصویب کرد.", "2026-03-03"),
    expected: [],
  },
  {
    title: "Faithful: library opening",
    a: en(DAILY, "The central library will open on 15 March 2026.", "2026-02-20"),
    b: fa(EMROOZ, "کتابخانه مرکزی در ۱۵ مارس ۲۰۲۶ افتتاح خواهد شد.", "2026-02-21"),
    expected: [],
  },
  {
    title: "Faithful: vaccination rate",
    a: en(
      DAILY,
      "The health ministry said that 70% of adults were vaccinated in October 2025.",
      "2025-11-04",
    ),
    b: fa(
      EMROOZ,
      "وزارت بهداشت اعلام کرد که ۷۰ درصد بزرگسالان در مهر ۱۴۰۴ واکسینه شده‌اند.",
      "2025-11-05",
    ),
    expected: [],
  },
  {
    title: "Faithful: bus fares",
    a: en(GAZETTE, "Bus fares rose by 5% in January.", "2026-02-01"),
    b: fa(SHAHR, "نرخ بلیت اتوبوس در ژانویه ۵ درصد افزایش یافت.", "2026-02-02"),
    expected: [],
  },
  {
    title: "Faithful: housing with two calendars",
    a: en(DAILY, "Officials said 3,000 homes would be rebuilt by June 2027.", "2026-09-10"),
    b: fa(EMROOZ, "مسئولان اعلام کردند که ۳۰۰۰ خانه تا خرداد ۱۴۰۶ بازسازی خواهد شد.", "2026-09-11"),
    expected: [],
  },

  // Numbers.
  {
    title: "Number: visitor count",
    a: en(DAILY, "The tourism office counted 1,200 visitors on Saturday.", "2026-05-17"),
    b: fa(EMROOZ, "سازمان گردشگری روز شنبه ۱٬۵۰۰ بازدیدکننده را شمارش کرد.", "2026-05-18"),
    expected: ["number"],
  },
  {
    title: "Number: unemployment",
    a: en(DAILY, "Unemployment fell by 4% in March.", "2026-04-02"),
    b: fa(EMROOZ, "نرخ بیکاری در ماه مارس ۵ درصد کاهش یافت.", "2026-04-03"),
    expected: ["number"],
  },
  {
    title: "Number: bridge length",
    a: en(GAZETTE, "The new bridge is 3.5 kilometres long.", "2026-06-12"),
    b: fa(SHAHR, "طول پل جدید ۴٫۵ کیلومتر است.", "2026-06-13"),
    expected: ["number"],
  },
  {
    title: "Number: order of magnitude",
    a: en(DAILY, "About 2 million people live in the region.", "2026-07-01"),
    b: fa(EMROOZ, "حدود ۲۰ میلیون نفر در این منطقه زندگی می‌کنند.", "2026-07-02"),
    expected: ["number"],
  },
  {
    title: "Number: tax rate",
    a: en(GAZETTE, "The tax rose from 8% to 10% last year.", "2026-01-15"),
    b: fa(SHAHR, "مالیات سال گذشته از ۸ درصد به ۱۲ درصد افزایش یافت.", "2026-01-16"),
    expected: ["number"],
  },

  // Dates.
  {
    title: "Date: festival start",
    a: en(DAILY, "The festival will begin on 3 June 2026.", "2026-04-20"),
    b: fa(EMROOZ, "جشنواره از ۱۰ ژوئن ۲۰۲۶ آغاز خواهد شد.", "2026-04-21"),
    expected: ["date"],
  },
  {
    title: "Date: report month",
    a: en(GAZETTE, "The report was published in October.", "2026-11-03"),
    b: fa(SHAHR, "این گزارش در ماه نوامبر منتشر شد.", "2026-11-04"),
    expected: ["date"],
  },
  {
    title: "Date: Gregorian and Persian calendars disagree",
    a: en(DAILY, "The measure took effect in September 2025.", "2025-10-01"),
    b: fa(EMROOZ, "این مصوبه در مهر ۱۴۰۴ اجرایی شد.", "2025-10-02"),
    expected: ["date"],
  },

  // Certainty and hedging.
  {
    title: "Certainty: hedge dropped",
    a: en(DAILY, "The drug may reduce recovery time.", "2026-02-10"),
    b: fa(EMROOZ, "این دارو زمان بهبودی را کاهش می‌دهد.", "2026-02-11"),
    expected: ["certainty"],
  },
  {
    title: "Certainty: could became will",
    a: en(GAZETTE, "The company said sales could grow next year.", "2026-08-05"),
    b: fa(SHAHR, "شرکت اعلام کرد که فروش سال آینده رشد خواهد کرد.", "2026-08-06"),
    expected: ["certainty"],
  },
  {
    title: "Certainty: suggests became proves",
    a: en(DAILY, "The survey suggests a rise in prices.", "2026-03-12"),
    b: en(GAZETTE, "The survey proves a rise in prices.", "2026-03-13"),
    expected: ["certainty"],
  },

  // Conditions.
  {
    title: "Condition: if dropped",
    a: en(DAILY, "The pool reopens if repairs finish on time.", "2026-05-02"),
    b: fa(EMROOZ, "استخر بازگشایی خواهد شد.", "2026-05-03"),
    expected: ["condition"],
  },
  {
    title: "Condition: unless dropped",
    a: en(GAZETTE, "The subsidy continues unless funding ends.", "2026-06-02"),
    b: fa(SHAHR, "یارانه ادامه می‌یابد.", "2026-06-03"),
    expected: ["condition"],
  },
  {
    title: "Condition: only when became when",
    a: en(DAILY, "The fine applies only when the vehicle is parked illegally.", "2026-04-09"),
    b: en(GAZETTE, "The fine applies when the vehicle is parked illegally.", "2026-04-10"),
    expected: ["condition"],
  },

  // Attribution.
  {
    title: "Attribution: residents dropped",
    a: en(DAILY, "Residents claimed the water was unsafe.", "2026-07-20"),
    b: fa(EMROOZ, "آب آشامیدنی ناسالم بود.", "2026-07-21"),
    expected: ["attribution"],
  },
  {
    title: "Attribution: agency dropped",
    a: en(GAZETTE, "According to the transport agency, delays fell.", "2026-09-01"),
    b: fa(SHAHR, "تأخیرها کاهش یافت.", "2026-09-02"),
    expected: ["attribution"],
  },
  {
    title: "Attribution: said became admitted",
    a: en(DAILY, "The mayor said the plan is final.", "2026-10-05"),
    b: en(GAZETTE, "The mayor admitted the plan is final.", "2026-10-06"),
    expected: ["attribution"],
  },

  // Several kinds at once.
  {
    title: "Mixed: hedge, date and condition",
    a: en(
      DAILY,
      "The ministry said unemployment may fall by 4% in March if the plan is approved.",
      "2026-02-25",
    ),
    b: fa(
      EMROOZ,
      "وزارت اعلام کرد که نرخ بیکاری در ماه آوریل ۴ درصد کاهش خواهد یافت.",
      "2026-02-26",
    ),
    expected: ["certainty", "date", "condition"],
  },

  // Wording only: no difference in meaning.
  {
    title: "Wording only: budget debate",
    a: en(DAILY, "The council approved the budget after a long debate.", "2026-03-20"),
    b: en(GAZETTE, "After a long debate, the council approved the budget.", "2026-03-21"),
    expected: ["stylistic"],
  },
  {
    title: "Wording only: closed highway",
    a: en(DAILY, "Heavy rain closed the highway on Tuesday.", "2026-11-10"),
    b: en(GAZETTE, "The highway was closed by heavy rain on Tuesday.", "2026-11-11"),
    expected: ["stylistic"],
  },
  {
    title: "Wording only: schools reopen",
    a: en(DAILY, "Local schools will reopen soon.", "2026-08-25"),
    b: en(GAZETTE, "Schools in the area will open again shortly.", "2026-08-26"),
    expected: ["stylistic"],
  },
  {
    title: "Wording only: cycle path in Persian",
    a: fa(EMROOZ, "شهرداری مسیر تازه‌ای برای دوچرخه‌سواران ساخت.", "2026-09-15"),
    b: fa(SHAHR, "مسیر تازه‌ای برای دوچرخه‌سواران توسط شهرداری ساخته شد.", "2026-09-16"),
    expected: ["stylistic"],
  },
];
