import type {Subject} from "../protocol/types";
import {BIOLOGY_PACK} from "./biology";
import {CHEMISTRY_PACK} from "./chemistry";
import {COMPUTING_PACK} from "./computing";
import {EARTH_PACK} from "./earth";
import {MATHEMATICS_PACK} from "./mathematics";
import {PHYSICS_PACK} from "./physics";
import type {KnowledgePack, KnowledgeTopic} from "./types";

export * from "./types";

export const KNOWLEDGE_PACKS: KnowledgePack[] = [
  PHYSICS_PACK,
  CHEMISTRY_PACK,
  BIOLOGY_PACK,
  MATHEMATICS_PACK,
  EARTH_PACK,
  COMPUTING_PACK,
];

export const KNOWLEDGE_TOPICS: KnowledgeTopic[] = KNOWLEDGE_PACKS.flatMap((pack) => pack.topics);
const TOPIC_BY_ID = new Map(KNOWLEDGE_TOPICS.map((topic) => [topic.id, topic]));

export function getTopic(id: string): KnowledgeTopic | undefined {
  return TOPIC_BY_ID.get(id);
}

export function topicsForSubject(subject: Subject): KnowledgeTopic[] {
  return KNOWLEDGE_TOPICS.filter((topic) => topic.subject === subject);
}

export function knowledgeForEngine(engineId: string): KnowledgeTopic[] {
  return KNOWLEDGE_TOPICS.filter((topic) => topic.engines.includes(engineId));
}

const SUBJECT_KEYWORDS: Record<Subject, string[]> = {
  physics: [
    "force",
    "motion",
    "speed",
    "velocity",
    "acceleration",
    "gravity",
    "energy",
    "wave",
    "circuit",
    "voltage",
    "current",
    "magnet",
    "pressure",
    "pendulum",
    "projectile",
    "torque",
    "light",
    "sound",
    "heat",
    "radioactive",
    "half-life",
  ],
  chemistry: [
    "chemical",
    "reaction",
    "acid",
    "base",
    "ph",
    "mole",
    "solution",
    "mix",
    "precipitate",
    "gas",
    "atom",
    "bond",
    "periodic",
    "neutral",
    "indicator",
    "vinegar",
    "sodium",
    "copper",
    "oxygen",
    "carbon",
  ],
  biology: [
    "cell",
    "photosynthesis",
    "respiration",
    "dna",
    "gene",
    "evolution",
    "ecosystem",
    "population",
    "enzyme",
    "blood",
    "plant",
    "animal",
    "bacteria",
    "species",
    "food chain",
  ],
  mathematics: [
    "equation",
    "graph",
    "function",
    "quadratic",
    "algebra",
    "probability",
    "statistics",
    "geometry",
    "triangle",
    "calculus",
    "derivative",
    "integral",
    "sequence",
    "mean",
    "median",
  ],
  "earth-space": [
    "earth",
    "moon",
    "sun",
    "planet",
    "star",
    "season",
    "climate",
    "weather",
    "volcano",
    "earthquake",
    "solar",
    "tide",
    "water cycle",
    "orbit",
    "atmosphere",
  ],
  computing: [
    "algorithm",
    "sort",
    "complexity",
    "data structure",
    "recursion",
    "network",
    "code",
    "program",
    "computer",
    "array",
    "stack",
    "queue",
    "big o",
  ],
};

export function detectSubject(text: string): Subject | undefined {
  const haystack = ` ${text.toLowerCase()} `;
  let best: Subject | undefined;
  let bestScore = 0;
  for (const [subject, keywords] of Object.entries(SUBJECT_KEYWORDS) as Array<[Subject, string[]]>) {
    let score = 0;
    for (const keyword of keywords) {
      if (haystack.includes(` ${keyword} `) || haystack.includes(`${keyword}s `) || haystack.includes(`${keyword} `)) {
        score += keyword.includes(" ") ? 3 : 2;
      }
    }
    if (score > bestScore) {
      best = subject;
      bestScore = score;
    }
  }
  return best;
}

function tokens(query: string): string[] {
  return query
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((token) => token.length > 1);
}

export function searchKnowledge(query: string, limit = 5): KnowledgeTopic[] {
  const words = tokens(query);
  if (words.length === 0) return [];
  const lowerQuery = query.toLowerCase();

  const scored = KNOWLEDGE_TOPICS.map((topic) => {
    let score = 0;
    const title = topic.title.toLowerCase();
    const summary = topic.summary.toLowerCase();
    const terms = topic.concepts.map((concept) => `${concept.term} ${concept.definition}`.toLowerCase());
    const formulas = topic.formulas.join(" ").toLowerCase();
    const phenomena = topic.phenomena.join(" ").toLowerCase();

    if (title.includes(lowerQuery)) score += 12;
    for (const word of words) {
      if (topic.id.toLowerCase().includes(word)) score += 4;
      if (title.includes(word)) score += 6;
      if (topic.tags.some((tag) => tag.toLowerCase() === word)) score += 5;
      if (terms.some((term) => term.includes(word))) score += 3;
      if (summary.includes(word)) score += 1;
      if (formulas.includes(word)) score += 1;
      if (phenomena.includes(word)) score += 1;
    }
    return {topic, score};
  });

  return scored
    .filter((item) => item.score >= 2)
    .sort((left, right) => right.score - left.score || left.topic.title.localeCompare(right.topic.title))
    .slice(0, Math.max(1, limit))
    .map((item) => item.topic);
}

export function topicContext(ids: string[], maxTopics = 6): string {
  return ids
    .map((id) => getTopic(id))
    .filter((topic): topic is KnowledgeTopic => Boolean(topic))
    .slice(0, maxTopics)
    .map(
      (topic) =>
        `- ${topic.title}: ${topic.summary} Key ideas: ${topic.concepts
          .slice(0, 3)
          .map((concept) => concept.term)
          .join(", ")}.`,
    )
    .join("\n");
}

export function knowledgeSummary(): string {
  return KNOWLEDGE_PACKS.map(
    (pack) => `${pack.title} (${pack.topics.length}): ${pack.topics.map((topic) => topic.title).join(", ")}.`,
  ).join("\n");
}

export function knowledgeStats(): {topics: number; packs: number; concepts: number} {
  return {
    topics: KNOWLEDGE_TOPICS.length,
    packs: KNOWLEDGE_PACKS.length,
    concepts: KNOWLEDGE_TOPICS.reduce((total, topic) => total + topic.concepts.length, 0),
  };
}
