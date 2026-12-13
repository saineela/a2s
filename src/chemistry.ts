import {A2SError, type Observation} from "./protocol/types";

/**
 * A small, checked chemistry base for A2S.
 *
 * Amounts are in moles and volume is in litres. The model covers strong and
 * weak acid-base neutralisation, gas-forming reactions, precipitation and
 * metal displacement. It is a teaching model, not a laboratory procedure.
 */

export type ChemicalState = "solid" | "liquid" | "gas" | "aqueous";
export type ChemicalRole = "acid" | "base" | "neutral" | "indicator";

export type Chemical = {
  id: string;
  name: string;
  formula: string;
  aliases: string[];
  color: string;
  state: ChemicalState;
  role: ChemicalRole;
  strength?: "strong" | "weak";
  protons?: number;
  hydroxides?: number;
  /** Rough pH of the substance in water, used only for indicator colours. */
  characteristicPh?: number;
  hazard?: string;
  note?: string;
};

export type ReactionEnergy = "exothermic" | "endothermic" | "neutral";
export type ReactionType =
  | "neutralisation"
  | "precipitation"
  | "gas"
  | "displacement"
  | "combustion"
  | "decomposition"
  | "redox";

export type Reaction = {
  id: string;
  name: string;
  /** Reactant chemical ids. Ratio follows the order a, b. */
  a: string;
  b: string;
  ratio: readonly [number, number];
  equation: string;
  products: string;
  type: ReactionType;
  energy: ReactionEnergy;
  summary: string;
  observations: Observation[];
  color?: string;
  gas?: string;
  precipitate?: string;
  phAtEquivalence?: number;
  safety: string[];
  conditions?: string;
  /** A reactant that speeds the reaction but is not used up. */
  catalyst?: string;
};

export const CHEMICALS: Chemical[] = [
  {
    id: "hcl",
    name: "Hydrochloric acid",
    formula: "HCl",
    aliases: ["hydrochloric acid", "muriatic acid", "hydrogen chloride", "hcl"],
    color: "#EEF8FF",
    state: "aqueous",
    role: "acid",
    strength: "strong",
    protons: 1,
    characteristicPh: 1,
    hazard: "Corrosive. Causes skin burns and eye damage.",
  },
  {
    id: "h2so4",
    name: "Sulfuric acid",
    formula: "H₂SO₄",
    aliases: ["sulfuric acid", "sulphuric acid", "h2so4", "oil of vitriol"],
    color: "#F4F7E8",
    state: "liquid",
    role: "acid",
    strength: "strong",
    protons: 2,
    characteristicPh: 1,
    hazard: "Highly corrosive. Add acid to water, never water to acid.",
  },
  {
    id: "vinegar",
    name: "Acetic acid (vinegar)",
    formula: "CH₃COOH",
    aliases: ["vinegar", "acetic acid", "ethanoic acid", "ch3cooh"],
    color: "#F3EBDD",
    state: "aqueous",
    role: "acid",
    strength: "weak",
    protons: 1,
    characteristicPh: 3,
    hazard: "Dilute vinegar is mild. Concentrated acetic acid is corrosive.",
  },
  {
    id: "naoh",
    name: "Sodium hydroxide",
    formula: "NaOH",
    aliases: ["sodium hydroxide", "caustic soda", "lye", "naoh"],
    color: "#F0FAF7",
    state: "aqueous",
    role: "base",
    strength: "strong",
    hydroxides: 1,
    characteristicPh: 13,
    hazard: "Corrosive. Causes severe skin and eye burns.",
  },
  {
    id: "ammonia",
    name: "Ammonia solution",
    formula: "NH₃",
    aliases: ["ammonia", "ammonium hydroxide", "nh3", "nh4oh"],
    color: "#F2FAFF",
    state: "aqueous",
    role: "base",
    strength: "weak",
    hydroxides: 1,
    characteristicPh: 10.5,
    hazard: "Gives off irritant vapour. Use in a ventilated space.",
  },
  {
    id: "baking_soda",
    name: "Sodium bicarbonate",
    formula: "NaHCO₃",
    aliases: ["baking soda", "bicarbonate of soda", "sodium bicarbonate", "nahco3"],
    color: "#F7F7F2",
    state: "solid",
    role: "base",
    strength: "weak",
    hydroxides: 1,
    characteristicPh: 8.3,
  },
  {
    id: "na2co3",
    name: "Sodium carbonate",
    formula: "Na₂CO₃",
    aliases: ["sodium carbonate", "washing soda", "soda ash", "na2co3"],
    color: "#F4F8F7",
    state: "solid",
    role: "base",
    strength: "weak",
    hydroxides: 2,
    characteristicPh: 11,
    hazard: "Irritant. Avoid contact with eyes.",
  },
  {
    id: "caco3",
    name: "Calcium carbonate",
    formula: "CaCO₃",
    aliases: ["calcium carbonate", "marble", "limestone", "chalk", "caco3"],
    color: "#EDEDE6",
    state: "solid",
    role: "base",
    strength: "weak",
    hydroxides: 2,
    characteristicPh: 9,
  },
  {
    id: "nacl",
    name: "Sodium chloride",
    formula: "NaCl",
    aliases: ["sodium chloride", "table salt", "salt", "nacl"],
    color: "#F7FAFC",
    state: "solid",
    role: "neutral",
    characteristicPh: 7,
  },
  {
    id: "agno3",
    name: "Silver nitrate",
    formula: "AgNO₃",
    aliases: ["silver nitrate", "agno3", "lunar caustic"],
    color: "#F4F4F4",
    state: "aqueous",
    role: "neutral",
    characteristicPh: 7,
    hazard: "Stains skin and clothing. Light-sensitive.",
  },
  {
    id: "ki",
    name: "Potassium iodide",
    formula: "KI",
    aliases: ["potassium iodide", "ki"],
    color: "#F5F5F2",
    state: "aqueous",
    role: "neutral",
    characteristicPh: 7,
  },
  {
    id: "pbno3",
    name: "Lead(II) nitrate",
    formula: "Pb(NO₃)₂",
    aliases: ["lead nitrate", "lead(ii) nitrate", "plumbous nitrate", "pbno3"],
    color: "#F2F2F0",
    state: "aqueous",
    role: "neutral",
    characteristicPh: 7,
    hazard: "Toxic. Do not ingest. Wash hands after handling.",
  },
  {
    id: "cuso4",
    name: "Copper(II) sulfate",
    formula: "CuSO₄",
    aliases: ["copper sulfate", "copper sulphate", "copper(ii) sulfate", "blue vitriol", "cuso4"],
    color: "#2F80C9",
    state: "aqueous",
    role: "neutral",
    characteristicPh: 6,
    hazard: "Harmful if swallowed. Irritant to skin and eyes.",
  },
  {
    id: "cacl2",
    name: "Calcium chloride",
    formula: "CaCl₂",
    aliases: ["calcium chloride", "cacl2"],
    color: "#F4F8F8",
    state: "aqueous",
    role: "neutral",
    characteristicPh: 7,
  },
  {
    id: "h2o2",
    name: "Hydrogen peroxide",
    formula: "H₂O₂",
    aliases: ["hydrogen peroxide", "h2o2", "peroxide"],
    color: "#F2FAFA",
    state: "aqueous",
    role: "neutral",
    characteristicPh: 6,
    hazard: "Oxidiser. Concentrated solutions burn skin and eyes.",
  },
  {
    id: "iron",
    name: "Iron",
    formula: "Fe",
    aliases: ["iron", "fe", "iron filings", "iron nail"],
    color: "#6B7280",
    state: "solid",
    role: "neutral",
    note: "A grey metal.",
  },
  {
    id: "zinc",
    name: "Zinc",
    formula: "Zn",
    aliases: ["zinc", "zn", "zinc granules"],
    color: "#9AA4AE",
    state: "solid",
    role: "neutral",
  },
  {
    id: "magnesium",
    name: "Magnesium",
    formula: "Mg",
    aliases: ["magnesium", "mg", "magnesium ribbon"],
    color: "#C7CDD3",
    state: "solid",
    role: "neutral",
    note: "A light, reactive metal.",
  },
  {
    id: "copper",
    name: "Copper",
    formula: "Cu",
    aliases: ["copper", "cu", "copper metal"],
    color: "#B87333",
    state: "solid",
    role: "neutral",
  },
  {
    id: "ch4",
    name: "Methane",
    formula: "CH₄",
    aliases: ["methane", "natural gas", "ch4"],
    color: "#F7F7F7",
    state: "gas",
    role: "neutral",
    hazard: "Flammable gas. Ignites easily.",
  },
  {
    id: "o2",
    name: "Oxygen",
    formula: "O₂",
    aliases: ["oxygen", "o2"],
    color: "#F2F8FF",
    state: "gas",
    role: "neutral",
  },
  {
    id: "h2",
    name: "Hydrogen",
    formula: "H₂",
    aliases: ["hydrogen", "h2"],
    color: "#F7FAFC",
    state: "gas",
    role: "neutral",
    hazard: "Flammable gas. Mixed with air it can explode.",
  },
  {
    id: "water",
    name: "Water",
    formula: "H₂O",
    aliases: ["water", "h2o", "distilled water"],
    color: "#EAF4FA",
    state: "liquid",
    role: "neutral",
    characteristicPh: 7,
  },
  {
    id: "universal_indicator",
    name: "Universal indicator",
    formula: "indicator",
    aliases: ["universal indicator", "ph indicator", "indicator"],
    color: "#4CAF50",
    state: "aqueous",
    role: "indicator",
    characteristicPh: 7,
  },
  {
    id: "phenolphthalein",
    name: "Phenolphthalein",
    formula: "C₂₀H₁₄O₄",
    aliases: ["phenolphthalein", "phenol phthalein"],
    color: "#FAFAF7",
    state: "aqueous",
    role: "indicator",
    characteristicPh: 7,
  },
];

export const REACTIONS: Reaction[] = [
  {
    id: "hcl-naoh",
    name: "Strong acid meets strong base",
    a: "hcl",
    b: "naoh",
    ratio: [1, 1],
    equation: "HCl + NaOH → NaCl + H₂O",
    products: "Sodium chloride and water",
    type: "neutralisation",
    energy: "exothermic",
    summary: "Hydrogen ions from the acid and hydroxide ions from the base form water. The salt stays dissolved.",
    observations: [
      {kind: "heat", label: "Warms up", detail: "Neutralisation releases heat."},
      {kind: "color", label: "Stays clear", detail: "Sodium chloride is colourless in water."},
      {kind: "value", label: "pH moves to 7", detail: "At exact equality the solution is neutral."},
    ],
    phAtEquivalence: 7,
    safety: ["Both reactants are corrosive before they are mixed."],
  },
  {
    id: "h2so4-naoh",
    name: "Sulfuric acid is neutralised",
    a: "h2so4",
    b: "naoh",
    ratio: [1, 2],
    equation: "H₂SO₄ + 2NaOH → Na₂SO₄ + 2H₂O",
    products: "Sodium sulfate and water",
    type: "neutralisation",
    energy: "exothermic",
    summary: "Each sulfuric acid molecule gives two protons, so it needs two hydroxide ions.",
    observations: [
      {kind: "heat", label: "Warms up", detail: "Two neutralisation steps release heat."},
      {kind: "value", label: "pH moves to 7", detail: "The acid and base cancel at the right ratio."},
    ],
    phAtEquivalence: 7,
    safety: ["Sulfuric acid is highly corrosive. Add it slowly to water."],
  },
  {
    id: "vinegar-naoh",
    name: "Weak acid meets strong base",
    a: "vinegar",
    b: "naoh",
    ratio: [1, 1],
    equation: "CH₃COOH + NaOH → CH₃COONa + H₂O",
    products: "Sodium acetate and water",
    type: "neutralisation",
    energy: "exothermic",
    summary: "Acetic acid is weak, so it gives up its proton slowly. The salt left behind makes the solution slightly basic.",
    observations: [
      {kind: "heat", label: "Warms up", detail: "The reaction is exothermic, but less strongly than a strong acid."},
      {kind: "value", label: "pH above 7", detail: "At equivalence, sodium acetate is weakly basic."},
    ],
    phAtEquivalence: 8.7,
    safety: ["Sodium hydroxide is corrosive. Vinegar is an irritant when concentrated."],
  },
  {
    id: "vinegar-baking_soda",
    name: "Baking soda and vinegar",
    a: "vinegar",
    b: "baking_soda",
    ratio: [1, 1],
    equation: "CH₃COOH + NaHCO₃ → CH₃COONa + H₂O + CO₂↑",
    products: "Sodium acetate, water and carbon dioxide",
    type: "gas",
    energy: "endothermic",
    summary: "The acid reacts with bicarbonate to release carbon dioxide gas. The mixture foams and cools slightly.",
    observations: [
      {kind: "fizz", label: "Rapid fizzing", detail: "Carbon dioxide bubbles form at once."},
      {kind: "heat", label: "Cools slightly", detail: "This reaction takes in a little heat."},
      {kind: "color", label: "Stays clear", detail: "The products are colourless in water."},
    ],
    gas: "CO₂",
    color: "#F3F2E9",
    phAtEquivalence: 8.2,
    safety: ["The foam can overflow. Use a large container."],
  },
  {
    id: "hcl-baking_soda",
    name: "Acid and bicarbonate",
    a: "hcl",
    b: "baking_soda",
    ratio: [1, 1],
    equation: "HCl + NaHCO₃ → NaCl + H₂O + CO₂↑",
    products: "Sodium chloride, water and carbon dioxide",
    type: "gas",
    energy: "endothermic",
    summary: "Hydrochloric acid displaces carbon dioxide from bicarbonate. The gas is the same one you breathe out.",
    observations: [
      {kind: "fizz", label: "Strong fizzing", detail: "Carbon dioxide is released quickly."},
      {kind: "heat", label: "Slight cooling", detail: "The reaction is slightly endothermic."},
    ],
    gas: "CO₂",
    color: "#F4F8FA",
    safety: ["Add bicarbonate in small portions so the foam does not overflow."],
  },
  {
    id: "hcl-na2co3",
    name: "Acid and carbonate",
    a: "hcl",
    b: "na2co3",
    ratio: [2, 1],
    equation: "2HCl + Na₂CO₃ → 2NaCl + H₂O + CO₂↑",
    products: "Sodium chloride, water and carbon dioxide",
    type: "gas",
    energy: "exothermic",
    summary: "Carbonate ions take two protons and break down into water and carbon dioxide.",
    observations: [
      {kind: "fizz", label: "Fizzing", detail: "Carbon dioxide bubbles stream out."},
      {kind: "value", label: "Two acid molecules per carbonate", detail: "The 2:1 ratio matters for the limiting reagent."},
    ],
    gas: "CO₂",
    color: "#F3F8FA",
    safety: ["Use a vented container. Carbon dioxide can build up in a closed space."],
  },
  {
    id: "agno3-nacl",
    name: "White silver chloride",
    a: "agno3",
    b: "nacl",
    ratio: [1, 1],
    equation: "AgNO₃ + NaCl → AgCl↓ + NaNO₃",
    products: "Silver chloride precipitate and sodium nitrate",
    type: "precipitation",
    energy: "neutral",
    summary: "Silver ions and chloride ions leave the solution as solid silver chloride. This is a test for chloride ions.",
    observations: [
      {kind: "precipitate", label: "White solid forms", detail: "A curdy white precipitate of silver chloride appears."},
      {kind: "color", label: "Solution clears", detail: "The remaining sodium nitrate is colourless."},
    ],
    precipitate: "AgCl",
    color: "#F2F2ED",
    safety: ["Silver nitrate stains skin. Handle with gloves."],
  },
  {
    id: "agno3-ki",
    name: "Yellow silver iodide",
    a: "agno3",
    b: "ki",
    ratio: [1, 1],
    equation: "AgNO₃ + KI → AgI↓ + KNO₃",
    products: "Silver iodide precipitate and potassium nitrate",
    type: "precipitation",
    energy: "neutral",
    summary: "Silver iodide is very insoluble, so it drops out as a bright yellow solid.",
    observations: [
      {kind: "precipitate", label: "Yellow solid forms", detail: "Silver iodide gives a pale yellow precipitate."},
      {kind: "color", label: "Liquid turns cloudy", detail: "The yellow solid is spread through the solution."},
    ],
    precipitate: "AgI",
    color: "#F2D24B",
    safety: ["Silver nitrate stains. Potassium iodide is low hazard."],
  },
  {
    id: "pbno3-ki",
    name: "Golden rain",
    a: "pbno3",
    b: "ki",
    ratio: [1, 2],
    equation: "Pb(NO₃)₂ + 2KI → PbI₂↓ + 2KNO₃",
    products: "Lead(II) iodide precipitate and potassium nitrate",
    type: "precipitation",
    energy: "neutral",
    summary: "Lead iodide forms a bright yellow precipitate. When it is hot it dissolves, then crystals form as it cools.",
    observations: [
      {kind: "precipitate", label: "Yellow precipitate", detail: "Lead(II) iodide forms a striking yellow solid."},
      {kind: "value", label: "2:1 ratio", detail: "Each lead ion needs two iodide ions."},
    ],
    precipitate: "PbI₂",
    color: "#F0C53A",
    safety: ["Lead compounds are toxic. Do not taste or inhale the solid."],
  },
  {
    id: "cuso4-naoh",
    name: "Blue copper hydroxide",
    a: "cuso4",
    b: "naoh",
    ratio: [1, 2],
    equation: "CuSO₄ + 2NaOH → Cu(OH)₂↓ + Na₂SO₄",
    products: "Copper(II) hydroxide precipitate and sodium sulfate",
    type: "precipitation",
    energy: "neutral",
    summary: "Hydroxide ions remove copper ions from solution as a blue gelatinous precipitate.",
    observations: [
      {kind: "precipitate", label: "Blue gel forms", detail: "Copper(II) hydroxide is a pale blue solid."},
      {kind: "color", label: "Blue fades", detail: "The deep blue copper sulfate solution loses its colour."},
    ],
    precipitate: "Cu(OH)₂",
    color: "#4A9BD6",
    safety: ["Copper salts are harmful if swallowed. Sodium hydroxide is corrosive."],
  },
  {
    id: "cuso4-iron",
    name: "Iron displaces copper",
    a: "cuso4",
    b: "iron",
    ratio: [1, 1],
    equation: "CuSO₄ + Fe → FeSO₄ + Cu",
    products: "Iron(II) sulfate and copper metal",
    type: "displacement",
    energy: "exothermic",
    summary: "Iron is more reactive than copper, so it pushes copper out of solution and takes its place.",
    observations: [
      {kind: "color", label: "Blue fades to pale green", detail: "Iron(II) sulfate is pale green."},
      {kind: "precipitate", label: "Copper coating", detail: "Red-brown copper deposits on the iron."},
      {kind: "heat", label: "Slight warming", detail: "The displacement releases a little heat."},
    ],
    color: "#A8C6B8",
    safety: ["Copper sulfate is harmful. Dispose of the mixture responsibly."],
  },
  {
    id: "cuso4-zinc",
    name: "Zinc displaces copper",
    a: "cuso4",
    b: "zinc",
    ratio: [1, 1],
    equation: "CuSO₄ + Zn → ZnSO₄ + Cu",
    products: "Zinc sulfate and copper metal",
    type: "displacement",
    energy: "exothermic",
    summary: "Zinc is above copper in the reactivity series, so it reduces copper ions to copper metal.",
    observations: [
      {kind: "color", label: "Blue disappears", detail: "Zinc sulfate is colourless."},
      {kind: "precipitate", label: "Copper deposit", detail: "A red-brown solid forms on the zinc."},
    ],
    color: "#E1EEE9",
    safety: ["Zinc granules are not dangerous, but copper sulfate is harmful."],
  },
  {
    id: "cuso4-magnesium",
    name: "Magnesium displaces copper",
    a: "cuso4",
    b: "magnesium",
    ratio: [1, 1],
    equation: "CuSO₄ + Mg → MgSO₄ + Cu",
    products: "Magnesium sulfate and copper metal",
    type: "displacement",
    energy: "exothermic",
    summary: "Magnesium is very reactive. It reduces copper ions quickly and releases heat.",
    observations: [
      {kind: "color", label: "Blue fades", detail: "Magnesium sulfate is colourless."},
      {kind: "heat", label: "Warms up", detail: "This displacement is strongly exothermic."},
    ],
    color: "#E6F0EC",
    safety: ["The mixture can become hot. Hold the container safely."],
  },
  {
    id: "hcl-zinc",
    name: "Zinc and acid make hydrogen",
    a: "hcl",
    b: "zinc",
    ratio: [2, 1],
    equation: "Zn + 2HCl → ZnCl₂ + H₂↑",
    products: "Zinc chloride and hydrogen gas",
    type: "gas",
    energy: "exothermic",
    summary: "Zinc displaces hydrogen from the acid. The gas is hydrogen, not oxygen.",
    observations: [
      {kind: "fizz", label: "Steady bubbles", detail: "Hydrogen gas forms on the metal surface."},
      {kind: "heat", label: "Warms up", detail: "The reaction is exothermic."},
      {kind: "value", label: "Gas test", detail: "A lit splint gives a small pop with hydrogen."},
    ],
    gas: "H₂",
    color: "#F2F8FA",
    safety: ["Hydrogen is flammable. Keep flames away and work in a ventilated space."],
  },
  {
    id: "hcl-magnesium",
    name: "Magnesium and acid react fast",
    a: "hcl",
    b: "magnesium",
    ratio: [2, 1],
    equation: "Mg + 2HCl → MgCl₂ + H₂↑",
    products: "Magnesium chloride and hydrogen gas",
    type: "gas",
    energy: "exothermic",
    summary: "Magnesium is more reactive than zinc, so this reaction is faster and hotter.",
    observations: [
      {kind: "fizz", label: "Vigorous fizzing", detail: "Hydrogen leaves the metal surface quickly."},
      {kind: "heat", label: "Gets hot", detail: "The solution can become hot enough to be uncomfortable."},
    ],
    gas: "H₂",
    color: "#F4FAFA",
    safety: ["Hydrogen is flammable. The reaction is vigorous. Use small pieces and eye protection."],
  },
  {
    id: "hcl-iron",
    name: "Iron and acid make hydrogen",
    a: "hcl",
    b: "iron",
    ratio: [2, 1],
    equation: "Fe + 2HCl → FeCl₂ + H₂↑",
    products: "Iron(II) chloride and hydrogen gas",
    type: "gas",
    energy: "exothermic",
    summary: "Iron reacts slowly with acid. The green colour shows iron(II) ions.",
    observations: [
      {kind: "fizz", label: "Slow bubbles", detail: "Hydrogen forms more slowly than with zinc or magnesium."},
      {kind: "color", label: "Pale green solution", detail: "Iron(II) chloride is pale green."},
    ],
    gas: "H₂",
    color: "#DDEBE2",
    safety: ["Hydrogen is flammable. Avoid flames."],
  },
  {
    id: "h2so4-zinc",
    name: "Zinc and sulfuric acid",
    a: "h2so4",
    b: "zinc",
    ratio: [1, 1],
    equation: "Zn + H₂SO₄ → ZnSO₄ + H₂↑",
    products: "Zinc sulfate and hydrogen gas",
    type: "gas",
    energy: "exothermic",
    summary: "Dilute sulfuric acid reacts with zinc to make hydrogen.",
    observations: [
      {kind: "fizz", label: "Bubbles on the zinc", detail: "Hydrogen gas is released."},
      {kind: "heat", label: "Warms up", detail: "The reaction releases heat."},
    ],
    gas: "H₂",
    color: "#F2F8FA",
    safety: ["Dilute acid is an irritant. Hydrogen is flammable."],
  },
  {
    id: "h2o2-ki",
    name: "Catalytic breakdown of hydrogen peroxide",
    a: "h2o2",
    b: "ki",
    ratio: [1, 1],
    equation: "2H₂O₂ --KI--> 2H₂O + O₂↑",
    products: "Water and oxygen gas",
    type: "decomposition",
    energy: "exothermic",
    summary: "Iodide ions catalyse the breakdown of hydrogen peroxide. The iodide is not used up.",
    observations: [
      {kind: "fizz", label: "Fast oxygen bubbles", detail: "Oxygen gas is released rapidly."},
      {kind: "heat", label: "Warms up", detail: "The breakdown is exothermic."},
      {kind: "value", label: "Catalyst", detail: "The potassium iodide speeds the reaction but is recovered."},
    ],
    gas: "O₂",
    color: "#F2FAF8",
    catalyst: "ki",
    safety: ["Hydrogen peroxide is an oxidiser. Wear eye protection; the foam can spurt."],
  },
  {
    id: "cacl2-na2co3",
    name: "White calcium carbonate",
    a: "cacl2",
    b: "na2co3",
    ratio: [1, 1],
    equation: "CaCl₂ + Na₂CO₃ → CaCO₃↓ + 2NaCl",
    products: "Calcium carbonate precipitate and sodium chloride",
    type: "precipitation",
    energy: "neutral",
    summary: "Calcium ions and carbonate ions form insoluble calcium carbonate, the same solid as chalk and limestone.",
    observations: [
      {kind: "precipitate", label: "White solid forms", detail: "Calcium carbonate appears as a fine white precipitate."},
      {kind: "color", label: "Cloudy mixture", detail: "The solid stays suspended for a while."},
    ],
    precipitate: "CaCO₃",
    color: "#EFEFE8",
    safety: ["Both solutions are low hazard, but avoid swallowing them."],
  },
  {
    id: "ch4-o2",
    name: "Methane burns",
    a: "ch4",
    b: "o2",
    ratio: [1, 2],
    equation: "CH₄ + 2O₂ → CO₂ + 2H₂O",
    products: "Carbon dioxide and water",
    type: "combustion",
    energy: "exothermic",
    summary: "Methane burns in oxygen to give carbon dioxide and water. The reaction needs a spark or flame.",
    observations: [
      {kind: "light", label: "Blue flame", detail: "The flame gives out light and a lot of heat."},
      {kind: "heat", label: "Very hot", detail: "Combustion releases a large amount of energy."},
      {kind: "value", label: "Needs ignition", detail: "Methane and oxygen do not react on their own at room temperature."},
    ],
    color: "#F7F7F3",
    safety: ["Methane is flammable. Do not ignite it in a closed container."],
    conditions: "Ignition",
  },
  {
    id: "h2-o2",
    name: "Hydrogen burns",
    a: "h2",
    b: "o2",
    ratio: [2, 1],
    equation: "2H₂ + O₂ → 2H₂O",
    products: "Water",
    type: "combustion",
    energy: "exothermic",
    summary: "Hydrogen burns with a squeaky pop. The only product is water.",
    observations: [
      {kind: "light", label: "Squeaky pop", detail: "A lit splint ignites the mixture with a sharp sound."},
      {kind: "heat", label: "Very hot", detail: "The reaction releases a lot of energy."},
      {kind: "color", label: "Water forms", detail: "Cool the flame and water condenses."},
    ],
    color: "#EAF4FA",
    safety: ["Hydrogen and oxygen can explode. Use tiny amounts and eye protection."],
    conditions: "Spark or flame",
  },
  {
    id: "hcl-ammonia",
    name: "Ammonium chloride forms",
    a: "hcl",
    b: "ammonia",
    ratio: [1, 1],
    equation: "NH₃ + HCl → NH₄Cl",
    products: "Ammonium chloride",
    type: "neutralisation",
    energy: "exothermic",
    summary: "Ammonia is a weak base. It takes a proton from hydrochloric acid to form ammonium chloride.",
    observations: [
      {kind: "color", label: "Clear solution", detail: "Ammonium chloride is colourless in water."},
      {kind: "heat", label: "Warms up", detail: "The neutralisation is exothermic."},
      {kind: "value", label: "pH below 7", detail: "The salt of a weak base and a strong acid is acidic."},
    ],
    phAtEquivalence: 5.1,
    safety: ["Ammonia vapour is irritant. Work in a ventilated space."],
  },
  {
    id: "hcl-caco3",
    name: "Marble chips and acid",
    a: "hcl",
    b: "caco3",
    ratio: [2, 1],
    equation: "CaCO₃ + 2HCl → CaCl₂ + H₂O + CO₂↑",
    products: "Calcium chloride, water and carbon dioxide",
    type: "gas",
    energy: "exothermic",
    summary: "Acid dissolves calcium carbonate and releases carbon dioxide. The marble chips get smaller.",
    observations: [
      {kind: "fizz", label: "Bubbles from the chips", detail: "Carbon dioxide forms on the solid surface."},
      {kind: "color", label: "Chips shrink", detail: "The calcium carbonate is used up."},
    ],
    gas: "CO₂",
    color: "#F2F7F4",
    safety: ["Acid is corrosive. Use dilute acid and goggles."],
  },
  {
    id: "vinegar-caco3",
    name: "Vinegar on chalk",
    a: "vinegar",
    b: "caco3",
    ratio: [2, 1],
    equation: "2CH₃COOH + CaCO₃ → Ca(CH₃COO)₂ + H₂O + CO₂↑",
    products: "Calcium acetate, water and carbon dioxide",
    type: "gas",
    energy: "endothermic",
    summary: "Weak vinegar reacts slowly with calcium carbonate. Bubbles appear on the chalk or eggshell.",
    observations: [
      {kind: "fizz", label: "Slow fizzing", detail: "Carbon dioxide forms slowly because vinegar is a weak acid."},
      {kind: "color", label: "Surface etches", detail: "The solid slowly dissolves."},
    ],
    gas: "CO₂",
    color: "#F0EFE6",
    safety: ["The reaction is slow and mild. Still avoid contact with eyes."],
  },
  {
    id: "h2so4-baking_soda",
    name: "Sulfuric acid and bicarbonate",
    a: "h2so4",
    b: "baking_soda",
    ratio: [1, 2],
    equation: "H₂SO₄ + 2NaHCO₃ → Na₂SO₄ + 2H₂O + 2CO₂↑",
    products: "Sodium sulfate, water and carbon dioxide",
    type: "gas",
    energy: "exothermic",
    summary: "One sulfuric acid molecule supplies two protons, so it needs two bicarbonate ions.",
    observations: [
      {kind: "fizz", label: "Very fast fizzing", detail: "Carbon dioxide is released quickly."},
      {kind: "heat", label: "Warms up", detail: "The neutralisation releases heat."},
    ],
    gas: "CO₂",
    color: "#F4F7F4",
    safety: ["Sulfuric acid is highly corrosive. Use dilute acid and small amounts."],
  },
];

const NORMALISE_SUBSCRIPTS: Record<string, string> = {
  "₀": "0",
  "₁": "1",
  "₂": "2",
  "₃": "3",
  "₄": "4",
  "₅": "5",
  "₆": "6",
  "₇": "7",
  "₈": "8",
  "₉": "9",
  "⁺": "+",
  "⁻": "-",
};

export function normaliseChemicalName(value: string): string {
  return value
    .toLowerCase()
    .split("")
    .map((character) => NORMALISE_SUBSCRIPTS[character] ?? character)
    .join("")
    .replace(/[^a-z0-9]/g, "");
}

export function findChemical(query: string): Chemical | undefined {
  const needle = normaliseChemicalName(query);
  if (!needle) return undefined;

  for (const chemical of CHEMICALS) {
    const keys = [chemical.id, chemical.name, chemical.formula, ...chemical.aliases];
    if (keys.some((key) => normaliseChemicalName(key) === needle)) return chemical;
  }

  if (needle.length < 3) return undefined;
  const partial = CHEMICALS.filter((chemical) => {
    const keys = [chemical.id, chemical.name, chemical.formula, ...chemical.aliases].map(normaliseChemicalName);
    return keys.some((key) => key.includes(needle) || needle.includes(key));
  });
  return partial.length === 1 ? partial[0] : undefined;
}

export function getChemical(id: string): Chemical | undefined {
  return CHEMICALS.find((chemical) => chemical.id === id);
}

function reactionPair(reaction: Reaction): string {
  return [reaction.a, reaction.b].sort().join("+");
}

export function reactionFor(a: Chemical, b: Chemical): Reaction | undefined {
  const key = [a.id, b.id].sort().join("+");
  return REACTIONS.find((reaction) => reactionPair(reaction) === key);
}

export type MixInput = {
  chemicalA: string;
  chemicalB: string;
  /** Moles. Defaults to the stoichiometric amount. */
  amountA?: number;
  /** Moles. Defaults to the stoichiometric amount. */
  amountB?: number;
  /** Litres. Needed for a pH estimate. */
  volume?: number;
};

export type MixResult = {
  a: Chemical;
  b: Chemical;
  reaction?: Reaction;
  amountA: number;
  amountB: number;
  volume?: number;
  limiting?: {chemical: Chemical; moles: number};
  excess?: {chemical: Chemical; moles: number};
  products: string;
  equation?: string;
  headline: string;
  summary: string;
  observations: Observation[];
  color: string;
  ph?: number;
  temperature: "warmer" | "cooler" | "little change";
  gas?: string;
  precipitate?: string;
  safety: string[];
  explanation: string;
  values: Record<string, number | string | boolean>;
};

export function universalIndicatorColor(ph: number): {hex: string; name: string} {
  if (ph < 3) return {hex: "#D64545", name: "red"};
  if (ph < 5) return {hex: "#E8833A", name: "orange"};
  if (ph < 6.5) return {hex: "#E8C13A", name: "yellow"};
  if (ph < 7.5) return {hex: "#4CAF50", name: "green"};
  if (ph < 9) return {hex: "#2F80C9", name: "blue"};
  return {hex: "#7A5AF8", name: "violet"};
}

function blendColors(a: string, b: string): string {
  const parse = (value: string) => {
    const hex = value.replace("#", "");
    if (hex.length !== 6) return [255, 255, 255];
    return [0, 2, 4].map((index) => Number.parseInt(hex.slice(index, index + 2), 16));
  };
  const left = parse(a);
  const right = parse(b);
  const mixed = left.map((value, index) => Math.round((value + right[index]) / 2));
  return `#${mixed.map((value) => value.toString(16).padStart(2, "0")).join("")}`;
}

function isIndicator(chemical: Chemical): boolean {
  return chemical.role === "indicator";
}

function indicatorResult(a: Chemical, b: Chemical): MixResult | undefined {
  const indicator = isIndicator(a) ? a : isIndicator(b) ? b : undefined;
  if (!indicator) return undefined;
  const other = indicator === a ? b : a;
  const ph = other.characteristicPh ?? 7;
  const universal = universalIndicatorColor(ph);
  const phenolphthalein = indicator.id === "phenolphthalein";
  const color = phenolphthalein ? (ph >= 8.2 ? "#E85D9E" : "#FAFAF7") : universal.hex;
  const name = phenolphthalein
    ? ph >= 8.2
      ? "pink"
      : "colourless"
    : universal.name;

  const observations: Observation[] = [
    {
      kind: "color",
      label: `Indicator turns ${name}`,
      detail: phenolphthalein
        ? ph >= 8.2
          ? "Phenolphthalein is pink in a base."
          : "Phenolphthalein is colourless in acid and neutral solutions."
        : `Universal indicator is ${name} near pH ${ph}.`,
    },
  ];

  return {
    a,
    b,
    amountA: 1,
    amountB: 1,
    products: "No new chemical product. The indicator changes colour.",
    headline: `The indicator turns ${name}`,
    summary: `${other.name} gives a pH near ${ph.toFixed(1)}. The indicator colour shows how acidic or basic it is.`,
    observations,
    color,
    ph,
    temperature: "little change",
    safety: [...(other.hazard ? [other.hazard] : []), "Indicator solutions are dilute but not for drinking."],
    explanation:
      "Indicators are weak acids or bases whose colour depends on the amount of H⁺ around them. They do not neutralise the solution in a useful amount.",
    values: {
      pH: Number(ph.toFixed(2)),
      indicator: indicator.name,
      color: name,
      reacted: false,
    },
  };
}

function genericNeutralisation(a: Chemical, b: Chemical): Reaction | undefined {
  if (a.role === "acid" && b.role === "base") {
    return genericReaction(a, b);
  }
  if (b.role === "acid" && a.role === "base") {
    return genericReaction(b, a);
  }
  return undefined;
}

function genericReaction(acid: Chemical, base: Chemical): Reaction {
  const weakAcid = acid.strength === "weak";
  const weakBase = base.strength === "weak";
  const phAtEquivalence = weakAcid ? (weakBase ? 7 : 8.7) : weakBase ? 5.3 : 7;
  return {
    id: `${acid.id}-${base.id}`,
    name: "Acid and base neutralise",
    a: acid.id,
    b: base.id,
    ratio: [1, Math.max(1, base.hydroxides ?? 1)],
    equation: "H⁺ + OH⁻ → H₂O",
    products: "A salt and water",
    type: "neutralisation",
    energy: "exothermic",
    summary: "The acid and the base cancel each other and form a salt plus water.",
    observations: [
      {kind: "heat", label: "Warms up", detail: "Neutralisation releases heat."},
      {kind: "value", label: "pH moves toward neutral", detail: "The final pH depends on which reactant is in excess."},
    ],
    phAtEquivalence,
    safety: [acid.hazard, base.hazard].filter(Boolean) as string[],
  };
}

export function mixChemicals(input: MixInput): MixResult {
  const a = findChemical(input.chemicalA);
  if (!a) {
    throw new A2SError("UNKNOWN_CHEMICAL", `Unknown chemical: ${input.chemicalA}`, [
      `Known chemicals: ${CHEMICALS.map((chemical) => chemical.name).join(", ")}.`,
    ]);
  }
  const b = findChemical(input.chemicalB);
  if (!b) {
    throw new A2SError("UNKNOWN_CHEMICAL", `Unknown chemical: ${input.chemicalB}`, [
      `Known chemicals: ${CHEMICALS.map((chemical) => chemical.name).join(", ")}.`,
    ]);
  }

  const indicator = indicatorResult(a, b);
  if (indicator) return indicator;

  const found = reactionFor(a, b) ?? genericNeutralisation(a, b);
  let reaction: Reaction | undefined = found;
  let ratioA = 1;
  let ratioB = 1;

  if (found) {
    if (found.a === a.id) {
      [ratioA, ratioB] = found.ratio;
    } else {
      [ratioA, ratioB] = [found.ratio[1], found.ratio[0]];
    }
  }

  if (a.id === b.id) {
    reaction = undefined;
  }

  const amountA = input.amountA ?? ratioA;
  const amountB = input.amountB ?? ratioB;
  if (amountA <= 0 || amountB <= 0) {
    throw new Error("Both amounts must be greater than zero.");
  }

  let limiting: MixResult["limiting"];
  let excess: MixResult["excess"];
  if (reaction && !reaction.catalyst) {
    const extentA = amountA / ratioA;
    const extentB = amountB / ratioB;
    const extent = Math.min(extentA, extentB);
    if (extentA <= extentB) {
      limiting = {chemical: a, moles: roundValue(amountA, 4)};
      const leftover = amountB - extent * ratioB;
      excess = leftover > 1e-9 ? {chemical: b, moles: roundValue(leftover, 4)} : undefined;
    } else {
      limiting = {chemical: b, moles: roundValue(amountB, 4)};
      const leftover = amountA - extent * ratioA;
      excess = leftover > 1e-9 ? {chemical: a, moles: roundValue(leftover, 4)} : undefined;
    }
  } else if (a.id !== b.id) {
    limiting = undefined;
  }

  const volume = input.volume && input.volume > 0 ? input.volume : undefined;

  let ph: number | undefined;
  if (reaction && volume && (a.role === "acid" || a.role === "base") && (b.role === "acid" || b.role === "base")) {
    const acid = a.role === "acid" ? a : b;
    const base = a.role === "base" ? a : b;
    const acidMoles = (acid === a ? amountA : amountB) * (acid.protons ?? 1);
    const baseMoles = (base === a ? amountA : amountB) * (base.hydroxides ?? 1);
    const delta = baseMoles - acidMoles;
    const concentration = Math.abs(delta) / volume;
    if (Math.abs(delta) < 1e-9) {
      ph = reaction.phAtEquivalence ?? 7;
    } else if (delta > 0) {
      ph = 14 + Math.log10(concentration);
    } else {
      ph = -Math.log10(concentration);
    }
    ph = Math.max(0, Math.min(14, ph));
  }

  const temperature: MixResult["temperature"] = !reaction
    ? "little change"
    : reaction.energy === "exothermic"
      ? "warmer"
      : reaction.energy === "endothermic"
        ? "cooler"
        : "little change";

  const observations: Observation[] = [...(reaction?.observations ?? [])];
  if (limiting && excess) {
    observations.push({
      kind: "value",
      label: `${limiting.chemical.name} limits the reaction`,
      detail: `Only ${formatMoles(limiting.moles)} mol of ${limiting.chemical.name} is available relative to the other reactant.`,
    });
    observations.push({
      kind: "value",
      label: `${excess.chemical.name} is left over`,
      detail: `${formatMoles(excess.moles)} mol remains after the limiting reactant is used up.`,
    });
  } else if (reaction && !reaction.catalyst) {
    observations.push({
      kind: "value",
      label: "Exact ratio",
      detail: "The reactants are in the ratio of the balanced equation, so both are used up.",
    });
  }
  if (ph !== undefined) {
    observations.push({
      kind: "value",
      label: `pH ≈ ${ph.toFixed(2)}`,
      detail:
        Math.abs(ph - 7) < 0.2
          ? "The final solution is close to neutral."
          : ph < 7
            ? "The final solution is acidic."
            : "The final solution is basic.",
    });
  }
  if (!reaction) {
    observations.push({
      kind: "none",
      label: "No reaction in the model",
      detail: "No gas, precipitate or neutralisation is predicted for this pair. The solutions simply mix.",
    });
  }

  const baseColor = reaction?.color ?? (a.role === "neutral" && b.role === "neutral" ? blendColors(a.color, b.color) : "#F0F7FA");
  const headline = reaction
    ? reaction.name
    : a.id === b.id
      ? `More ${a.name} is added`
      : "No reaction in the model";

  const catalyst = reaction?.catalyst ? getChemical(reaction.catalyst) : undefined;
  const summary = reaction
    ? reaction.catalyst
      ? `${reaction.equation}. ${catalyst?.name ?? "The catalyst"} speeds the reaction and is not used up.`
      : `${reaction.equation}. ${excess ? `${limiting?.chemical.name ?? "One reactant"} is the limiting reagent.` : "The reactants are in the exact ratio."} ${excess ? `${excess.chemical.name} remains in excess.` : "Both reactants are used up."}`
    : `A2S does not predict a reaction between ${a.name} and ${b.name}. The mixture stays as it is.`;

  const safety = [...(reaction?.safety ?? []), a.hazard, b.hazard].filter(Boolean) as string[];
  const uniqueSafety = [...new Set(safety)];

  return {
    a,
    b,
    reaction,
    amountA: roundValue(amountA, 4),
    amountB: roundValue(amountB, 4),
    volume,
    limiting,
    excess,
    products: reaction?.products ?? "No new product",
    equation: reaction?.equation,
    headline,
    summary,
    observations,
    color: baseColor,
    ph,
    temperature,
    gas: reaction?.gas,
    precipitate: reaction?.precipitate,
    safety: uniqueSafety,
    explanation: reaction
      ? `${reaction.summary} The amount of product is set by the limiting reagent, not by the reagent in excess.`
      : "A2S checks its reaction table. When a pair is not listed, it does not invent products. Change one chemical or ask about a known reaction.",
    values: {
      reacted: Boolean(reaction),
      reaction: reaction?.name ?? "none",
      type: reaction?.type ?? "none",
      equation: reaction?.equation ?? "none",
      products: reaction?.products ?? "none",
      limitingReagent: reaction
        ? reaction.catalyst
          ? "none (catalyst)"
          : excess
            ? (limiting?.chemical.name ?? "none")
            : "none (exact ratio)"
        : "none",
      excessReagent: reaction?.catalyst ? "none" : (excess?.chemical.name ?? "none"),
      amountA: roundValue(amountA, 4),
      amountB: roundValue(amountB, 4),
      pH: ph === undefined ? "not calculated" : roundValue(ph, 2),
      temperature: temperature,
      gas: reaction?.gas ?? "none",
      precipitate: reaction?.precipitate ?? "none",
    },
  };
}

function roundValue(value: number, digits: number): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

function formatMoles(value: number): string {
  if (value >= 0.01) return `${roundValue(value, 2)}`;
  return value.toExponential(1);
}
