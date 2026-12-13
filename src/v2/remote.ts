import {useLibraryPacks} from "./corpus";
import {parseLibraryDataset} from "./dataset";

/**
 * Download a public A2S dataset and make it active.
 *
 * The file is checked before it replaces the bundled copy. A failed download
 * or an invalid file leaves the bundled copy active.
 */
export type LibrarySource = "remote" | "bundled";

export async function loadRemoteLibrary(
  url: string | undefined,
  options: {timeoutMs?: number} = {},
): Promise<LibrarySource> {
  const trimmed = url?.trim();
  if (!trimmed) return "bundled";
  try {
    const response = await fetch(trimmed, {
      cache: "no-store",
      signal: AbortSignal.timeout(options.timeoutMs ?? 4_000),
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    useLibraryPacks(parseLibraryDataset(await response.json()));
    return "remote";
  } catch {
    return "bundled";
  }
}
