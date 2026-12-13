import {auditCorpus, bundledLibraryPacks, ensureLibrary, runScenario} from "../src/v2/index";

ensureLibrary();
console.log(`packs: ${bundledLibraryPacks().length}`);
console.log(`scenarios: ${ensureLibrary().length}`);
const first = runScenario(ensureLibrary()[0].spec.id);
console.log(first?.result.headline);
console.log(first?.result.values);
const report = auditCorpus();
console.log(JSON.stringify({ok: report.ok, total: report.total, errors: report.errors.slice(0, 10), warnings: report.warnings.slice(0, 10)}, null, 2));
