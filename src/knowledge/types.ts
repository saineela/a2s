import type {Subject} from "../protocol/types";

export type KnowledgeConcept = {
  term: string;
  definition: string;
  formula?: string;
};

export type KnowledgeTopic = {
  id: string;
  subject: Subject;
  title: string;
  summary: string;
  concepts: KnowledgeConcept[];
  formulas: string[];
  misconceptions: string[];
  phenomena: string[];
  tags: string[];
  engines: string[];
  level: "primary" | "middle" | "secondary";
};

export type KnowledgePack = {
  subject: Subject;
  title: string;
  description: string;
  topics: KnowledgeTopic[];
};

export const LEVEL_LABELS: Record<KnowledgeTopic["level"], string> = {
  primary: "Primary",
  middle: "Middle school",
  secondary: "Secondary",
};
