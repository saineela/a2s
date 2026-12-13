import bundled from "../../data/a2s-v2-library.json";
import {SUBJECTS, type Subject} from "../protocol/types";
import type {LibraryPack, LibraryRow} from "./compile";
import {HANDWRITTEN_EXAMPLES} from "./expansion";

/**
 * The A2S 2.0 library dataset.
 *
 * The 726 hand-written rows and their 66 packs live in one JSON file. The file
 * is data only: it holds compact rows, not code and not stored answers. The
 * compiler turns each row into a spec and a trusted model at run time.
 *
 * A host can put the same file on a public URL and call loadRemoteLibrary().
 * If the download fails, the bundled copy stays active.
 */

const EXPECTED_PACKS = 66;
const ROWS_PER_PACK = 11;

let activePacks: LibraryPack[] | undefined;
let bundledPacks: LibraryPack[] | undefined;

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function requiredText(value: unknown, field: string): string {
  if (typeof value !== "string" || !value.trim()) {
    throw new Error(`The A2S dataset needs a non-empty ${field}.`);
  }
  return value;
}

function textList(value: unknown, field: string): string[] {
  if (!Array.isArray(value) || value.some((item) => typeof item !== "string")) {
    throw new Error(`The A2S dataset needs ${field} as a list of strings.`);
  }
  return value as string[];
}

function parseProvenance(value: unknown, packId: string): LibraryPack["provenance"] {
  if (!Array.isArray(value)) throw new Error(`Pack ${packId} needs provenance.`);
  return value.map((item, index) => {
    if (!isRecord(item)) throw new Error(`Pack ${packId} provenance ${index} must be an object.`);
    return {
      source: requiredText(item.source, `pack ${packId} provenance ${index} source`),
      ...(typeof item.url === "string" ? {url: item.url} : {}),
      ...(typeof item.note === "string" ? {note: item.note} : {}),
      ...(typeof item.retrieved === "string" ? {retrieved: item.retrieved} : {}),
    };
  });
}

function parseRow(value: unknown, packId: string, index: number): LibraryRow {
  if (!Array.isArray(value) || value.length < 6 || value.length > 9) {
    throw new Error(`Pack ${packId} row ${index} must have 6 to 9 fields.`);
  }
  for (let field = 0; field < 6; field += 1) {
    if (typeof value[field] !== "string" || !value[field].trim()) {
      throw new Error(`Pack ${packId} row ${index} field ${field} must be a non-empty string.`);
    }
  }
  if (value[6] !== undefined && typeof value[6] !== "string") {
    throw new Error(`Pack ${packId} row ${index} visualization must be a string.`);
  }
  if (value[7] !== undefined && typeof value[7] !== "string" && typeof value[7] !== "number") {
    throw new Error(`Pack ${packId} row ${index} level must be a string or a number.`);
  }
  if (value[8] !== undefined && typeof value[8] !== "string") {
    throw new Error(`Pack ${packId} row ${index} tags must be a string.`);
  }
  return value as LibraryRow;
}

function parsePack(value: unknown, index: number): LibraryPack {
  if (!isRecord(value)) throw new Error(`Pack ${index} must be an object.`);
  const id = requiredText(value.id, `pack ${index} id`);
  const subject = requiredText(value.subject, `pack ${id} subject`);
  if (!SUBJECTS.includes(subject as Subject)) {
    throw new Error(`Pack ${id} has an unknown subject "${subject}".`);
  }
  if (!Array.isArray(value.rows)) throw new Error(`Pack ${id} needs rows.`);
  if (value.rows.length !== ROWS_PER_PACK) {
    throw new Error(`Pack ${id} needs ${ROWS_PER_PACK} rows, got ${value.rows.length}.`);
  }
  return {
    id,
    subject: subject as Subject,
    title: requiredText(value.title, `pack ${id} title`),
    description: requiredText(value.description, `pack ${id} description`),
    concepts: textList(value.concepts, `pack ${id} concepts`),
    assumptions: textList(value.assumptions, `pack ${id} assumptions`),
    limitations: textList(value.limitations, `pack ${id} limitations`),
    provenance: parseProvenance(value.provenance, id),
    rows: value.rows.map((row, rowIndex) => parseRow(row, id, rowIndex)),
  };
}

/** Check a downloaded or bundled dataset and return its packs. */
export function parseLibraryDataset(value: unknown): LibraryPack[] {
  if (!isRecord(value) || value.schema !== "a2s/v2-library") {
    throw new Error('The A2S dataset must carry schema "a2s/v2-library".');
  }
  if (!Array.isArray(value.packs)) throw new Error("The A2S dataset needs a packs list.");
  const packs = value.packs.map(parsePack);
  if (packs.length !== EXPECTED_PACKS) {
    throw new Error(`The A2S dataset needs ${EXPECTED_PACKS} packs, got ${packs.length}.`);
  }
  const rows = packs.reduce((sum, pack) => sum + pack.rows.length, 0);
  if (rows !== HANDWRITTEN_EXAMPLES) {
    throw new Error(`The A2S dataset needs ${HANDWRITTEN_EXAMPLES} rows, got ${rows}.`);
  }
  const ids = new Set<string>();
  for (const pack of packs) {
    if (ids.has(pack.id)) throw new Error(`Duplicate pack id "${pack.id}".`);
    ids.add(pack.id);
  }
  return packs;
}

/** The copy inside the package. It is the fallback for every host. */
export function bundledLibraryPacks(): LibraryPack[] {
  bundledPacks ??= parseLibraryDataset(bundled);
  return bundledPacks;
}

/** The active packs: the downloaded copy, or the bundled copy. */
export function getLibraryPacks(): LibraryPack[] {
  activePacks ??= bundledLibraryPacks();
  return activePacks;
}

/** Replace the active packs after a checked download. */
export function setLibraryPacks(packs: LibraryPack[]): void {
  activePacks = packs;
}
