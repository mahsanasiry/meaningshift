# MeaningShift

A research tool for finding where the meaning of a claim shifts when it is translated or republished.

You put two versions of one claim side by side, for example an English report and its Persian translation, and MeaningShift marks the passages where the meaning may differ: numbers, dates and times, conditions, strength of certainty, who said it, and plain differences in wording. A person reviews each mark and records a decision with a reason.

> **Status: work in progress.** The core of the application works and is tested. Study mode, end-to-end tests and the accessibility audit are still being built. See [Roadmap](#roadmap).

<!-- Add a screenshot at docs/screenshot.png, then uncomment the next line. -->
<!-- ![A claim pair with its flagged differences](docs/screenshot.png) -->

## The idea

When a claim crosses a language or is republished, small changes can alter what it says: a figure that moved from 4% to 5%, a "may" that became a plain statement, an "if" that disappeared, a source that was dropped. These changes are easy to miss when reading two versions one after the other.

The research question behind the tool:

> Does showing a reviewer rule-based flags help them notice changes in meaning, compared with reading the two versions unaided?

MeaningShift is built to answer it. The flags are suggestions for a human reviewer. **The tool never says that a claim is true or false**, and a passage without a mark can still differ in meaning.

## What works today

- Accounts, with a private workspace for each research project and two roles: owner and reviewer.
- Claim pairs: two versions of a claim, each with its text, language (English or Persian), source name, source address and publication date.
- A deterministic detection engine for English and Persian. No network calls and no machine learning.
- A side-by-side view with marks that do not rely on colour alone, correct right-to-left layout for Persian, and a list of the flags grouped by kind.
- A review workflow: confirm, reject or mark as uncertain, with a required reason, plus an overall status for each pair.
- An append-only history of everything that was decided, by whom, when and why.
- Search, filters and sorting that are kept in the page address, with paging.
- Export of a workspace as JSON or CSV.
- A button that loads 27 made-up sample pairs, so the application can be tried straight away.
- A responsive interface with a dark mode, and a skip link and labelled controls for keyboard and screen reader users.

## How detection works

Each version is analysed on its own: the engine extracts numbers, dates, conditions, hedges, attributions and wording. It then matches what it found in version A with what it found in version B, in either language, and reports what has no counterpart or does not match.

| Kind                   | What is compared                                                                                   |
| ---------------------- | -------------------------------------------------------------------------------------------------- |
| Numbers                | Digits in either script, separators, percentages, numbers written in words, "2.5 million"          |
| Dates and times        | ISO and slash dates, month names, years, relative dates ("last year"), times, the Persian calendar |
| Conditions             | "if", "unless", "only when" and their Persian equivalents                                          |
| Certainty and strength | Hedges and boosters such as "may", "could", "reportedly", "proves", with the direction of change   |
| Source attribution     | Who is said to have said something, and whether the verb is neutral or distances the speaker       |
| Wording only           | Differences that none of the other checks explain (same-language pairs)                            |

Some examples of what it understands:

- `70%` and `۷۰ درصد` are the same figure.
- `October 2025` and `مهر ۱۴۰۴` are the same month, because the Persian month is converted to the Gregorian calendar.
- `The ministry said ...` and `وزارت اعلام کرد ...` carry the same attribution, even though the names are in different scripts.

The engine lives in `src/features/detection`. Languages are separate modules (`languages/en.ts`, `languages/fa.ts`) and detectors are separate modules, so a language or a kind of check can be added without touching the rest.

## Limits of detection

The engine looks for specific, listed signals. It does not understand sentences. Please read the flags as "worth a look", and a missing flag as "nothing found by these checks".

- **Negation and scope are not understood.** A removed "not" may only show up as a wording difference, or not at all.
- **Paraphrase is not understood.** Two sentences with the same meaning in different words are not recognised as equal, and two with different meaning in similar words are not recognised as different.
- **Wording-only differences are found only between versions in the same language.**
- **Names of sources are compared only within one script.** For a pair across scripts, the engine can tell that an attribution is present in one version and missing in the other, but not whether the names match.
- **Multipliers are not numbers:** "double" in English and "دو برابر" in Persian are not treated as equal, which gives a false warning.
- **A lone "one" or "یک" is ignored,** because it is usually an article or a pronoun.
- **Weekday names are not dates.**
- **Months in two calendars are treated as equal when most of their days overlap** (at least 60%). This is a deliberate approximation.
- **The word lists are finite.** A hedge, a speech verb or a month spelling that is not on a list is missed.
- **Only English and Persian are supported.** A pair in another language is refused.

Detection runs when a pair is saved, and the owner can run it again until someone has reviewed the pair. Changing the rules later does not change flags that were already stored.

## Technology

Next.js (App Router), React, TypeScript in strict mode, Tailwind CSS, Supabase (PostgreSQL, Auth and Row Level Security), TanStack Query, React Hook Form and Zod. Tests use Vitest and Testing Library. Fonts are installed from npm and served with the application.

## Getting started

You need Node.js 26 (see `.nvmrc`) and a free Supabase project.

1. Install the dependencies:

   ```bash
   npm install
   ```

2. Create a Supabase project. In **SQL Editor**, run the files in `supabase/migrations` one at a time, in the order of their names.

3. In Supabase, under **Authentication**, set the Site URL to the address you will use for development (for example `http://localhost:3000`). For local development you can turn off email confirmation; leave it on for any real deployment.

4. Copy `.env.example` to `.env.local` and fill in the two values from **Project Settings, API**:

   ```bash
   NEXT_PUBLIC_SUPABASE_URL=
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
   ```

   Only the public (publishable) key is used. No secret key is needed or should be added.

5. Start the application:

   ```bash
   npm run dev
   ```

6. Create an account, create a workspace and open its claim pairs. On an empty workspace, **Add sample pairs** loads 27 made-up pairs.

### Scripts

| Command                | What it does                                  |
| ---------------------- | --------------------------------------------- |
| `npm run dev`          | Starts the development server                 |
| `npm run build`        | Builds for production                         |
| `npm run lint`         | Runs ESLint with no warnings allowed          |
| `npm run typecheck`    | Runs the TypeScript compiler without emitting |
| `npm run test`         | Runs the unit and component tests once        |
| `npm run test:watch`   | Runs the tests again whenever a file changes  |
| `npm run format`       | Formats the code with Prettier                |
| `npm run format:check` | Checks the formatting without changing files  |

## Tests and continuous integration

There are close to 400 automated tests. They cover the detection engine, including every sample pair, the validation rules, the data logic and the forms and components.

Every pull request runs the formatting check, ESLint, the type check, the tests and a production build, and audits the production dependencies with `npm audit --omit=dev`.

## Project structure

```text
src/
  app/                 Pages and route handlers
  components/ui/       Shared interface components
  features/
    detection/         The detection engine and its language rules
    differences/       Showing and storing flagged differences
    review/            Decisions, overall status and history
    pairs/             Claim pairs, search, filters and paging
    workspaces/        Workspaces and members
    export/            JSON and CSV export
    samples/           The made-up sample pairs
    auth/              Sign-in, sign-up and the app shell
  lib/                 Supabase clients, validation and helpers
  tests/unit/          Unit and component tests
supabase/migrations/   Database schema, security rules and functions
```

## Data and security

Access rules are enforced in the database with Row Level Security, so the interface is not the only thing standing between a person and someone else's data.

- Each workspace is visible only to its members.
- Only the owner can add claim pairs and reviewers.
- Decisions and status changes can only be added. They cannot be edited or deleted, and every change is recorded with its author and time.
- Once anyone has reviewed a pair, its versions and flags are locked.
- Saving a pair, with both of its versions, happens in one database function, so a pair never exists with only one version.

## Design decisions

- **Rules instead of a model.** Rule-based detection is predictable, can be explained flag by flag, runs offline, and is easy to test. The price is the limited coverage described above.
- **Flags are suggestions.** The wording of every flag says "possible", and the review step needs a written reason.
- **Detection runs in the browser when a pair is saved** and the result is stored, so that every reviewer sees the same flags.
- **Search, filtering and sorting are done in the application** over the pairs of one workspace. This suits hundreds of pairs. For thousands, it should move into the database.
- **Times are shown in UTC** in the review history, so that all reviewers read the same moment.
- **CSV export guards against spreadsheet formulas** by prefixing text that starts with `=`, `+`, `-` or `@`, and is written with a byte order mark so that Excel reads Persian text correctly.

## Known limitations

- There is no password reset yet.
- Pairs cannot be deleted or edited from the interface.
- Email confirmation is turned off in the development setup described above.
- `npm audit` may report advisories in development-only tools. The production dependencies are checked in CI and must have none.
- The sample pairs are made up and are not a benchmark of detection quality.

## Roadmap

- Study mode: a researcher assigns pairs to reviewers with the flags shown for half of them and hidden for the rest, in a balanced and randomised order, records the right answer for each pair privately, and compares the reviewers' accuracy, misses, false alarms and time in the two conditions.
- End-to-end tests with Playwright and automated accessibility checks with axe.
- A settings page, password reset and email confirmation for deployment.
- A deployed demo.
