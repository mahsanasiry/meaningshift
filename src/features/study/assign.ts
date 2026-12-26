export type StudyCondition = "flags" | "no_flags";

export type PlannedAssignment = {
  participantId: string;
  pairId: string;
  condition: StudyCondition;
  // 1-based place in this participant's own order.
  position: number;
};

// A small seeded generator, so the same seed always gives the same plan. Quality is plenty for
// shuffling; this is not used for anything that needs to be unpredictable.
function hashSeed(text: string): number {
  let hash = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function mulberry32(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(items: readonly T[], random: () => number): T[] {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const other = Math.floor(random() * (index + 1));
    const held = result[index] as T;
    result[index] = result[other] as T;
    result[other] = held;
  }
  return result;
}

type PlanInput = {
  participantIds: readonly string[];
  pairIds: readonly string[];
  seed: string;
};

// Every participant sees every pair once. Flags are shown for half of each person's pairs
// (one more or one fewer when the number is odd) and, across people, every pair is shown with
// flags to half of them. The order is shuffled separately for each participant, so that neither
// the condition nor the pair is tied to a place in the sequence.
export function planAssignments({ participantIds, pairIds, seed }: PlanInput): PlannedAssignment[] {
  if (new Set(participantIds).size !== participantIds.length || participantIds.length === 0) {
    throw new Error("Choose at least one participant, each only once.");
  }
  if (new Set(pairIds).size !== pairIds.length || pairIds.length < 2) {
    throw new Error("A study needs at least two different pairs.");
  }

  const random = mulberry32(hashSeed(seed));
  const pairs = shuffle(pairIds, random);
  const participants = shuffle(participantIds, random);
  // Without this, a person with an odd number of pairs would always get the extra pair with flags.
  const offset = random() < 0.5 ? 0 : 1;

  return participants.flatMap((participantId, personIndex) => {
    const conditioned = pairs.map((pairId, pairIndex) => ({
      pairId,
      condition: ((personIndex + pairIndex + offset) % 2 === 0
        ? "flags"
        : "no_flags") as StudyCondition,
    }));
    return shuffle(conditioned, random).map((item, index) => ({
      participantId,
      pairId: item.pairId,
      condition: item.condition,
      position: index + 1,
    }));
  });
}
