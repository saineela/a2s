<p align="center">   <img src="[https://res.cloudinary.com/dh5uxc6ql/image/upload/v1797173663/logo_unfcl4.png](https://res.cloudinary.com/dh5uxc6ql/image/upload/v1797173663/logo_unfcl4.png)" alt="A2S logo" width="180" /> </p>

<h1 align="center">A2S</h1>

<p align="center">   <strong>Agent-to-Simulation</strong> </p>

<p align="center">   <em>Give intelligence a way to simulate the world.</em> </p>

<p align="center">   An open-source framework, declarative protocol, and simulation library that turn questions into structured, deterministic, and visualizable simulations. </p>

<p align="center">   <a href="[https://github.com/saineela/a2s](https://github.com/saineela/a2s)">     <img src="[https://img.shields.io/github/stars/saineela/a2s?style=for-the-badge&color=8B5CF6&label=stars](https://img.shields.io/github/stars/saineela/a2s?style=for-the-badge&color=8B5CF6&label=stars)" alt="GitHub stars">   </a>   <a href="[https://github.com/saineela/a2s/blob/main/LICENSE](https://github.com/saineela/a2s/blob/main/LICENSE)">     <img src="[https://img.shields.io/badge/license-MIT-22C55E?style=for-the-badge](https://img.shields.io/badge/license-MIT-22C55E?style=for-the-badge)" alt="MIT License">   </a>   <a href="[https://github.com/saineela/a2s/blob/main/package.json](https://github.com/saineela/a2s/blob/main/package.json)">     <img src="[https://img.shields.io/badge/version-0.1.0-6366F1?style=for-the-badge](https://img.shields.io/badge/version-0.1.0-6366F1?style=for-the-badge)" alt="Version">   </a>   <img src="[https://img.shields.io/badge/TypeScript-Ready-3178C6?style=for-the-badge&logo=typescript&logoColor=white](https://img.shields.io/badge/TypeScript-Ready-3178C6?style=for-the-badge&logo=typescript&logoColor=white)" alt="TypeScript"> </p>

<p align="center">   <a href="#introduction">Introduction</a> ·   <a href="#how-it-works">How it works</a> ·   <a href="#features">Features</a> ·   <a href="#getting-started">Getting started</a> ·   <a href="#architecture">Architecture</a> ·   <a href="#roadmap">Roadmap</a> </p>

---

## Introduction

**What if an AI agent could do more than explain how something works? What if it could actually simulate it?**

Large language models are remarkably good at understanding questions, reasoning about concepts, and generating structured information. But when it comes to scientific and mathematical systems, a convincing explanation is not the same as a reliable simulation.

A2S (Agent-to-Simulation) bridges that gap.

A2S is an open-source simulation framework designed to give agents, applications, and educational platforms a common language for describing and executing simulations.

Instead of asking an AI to invent equations, write arbitrary code, and hope the result is correct, A2S provides a structured vocabulary of simulation models, parameters, constraints, equations, solvers, and visualizations.

An agent can interpret a question, select an appropriate model, configure its parameters, and request a simulation. A2S handles the structured execution and returns a result that applications can inspect, explain, and visualize.

**The goal is simple: make simulations as composable and accessible as user interfaces.**

## A2UI, but for simulations

[A2UI (Agent-to-User Interface)](https://github.com/google/A2UI) introduces a powerful idea: agents should describe interfaces through structured data rather than generating arbitrary executable UI code.

A2S applies a similar architectural philosophy to a different problem.

| A2UI                            | A2S                                    |
| ------------------------------- | -------------------------------------- |
| Agent-to-User Interface         | Agent-to-Simulation                    |
| Describes interfaces            | Describes simulations                  |
| UI components and catalogs      | Scientific models and catalogs         |
| UI properties and data bindings | Variables, parameters, and constraints |
| Native UI renderers             | Simulation execution and visualization |
| Render an interface             | Execute a simulation                   |

The distinction matters.

An interface describes how something should be presented. A simulation describes how a system behaves under specified conditions.

A2S aims to make that second capability structured, reusable, portable, and accessible to intelligent agents.

## Why A2S?

Traditionally, building an interactive scientific simulation requires several disconnected pieces:

- Understanding the underlying scientific concept.
- Identifying the correct mathematical model.
- Implementing equations and numerical methods.
- Handling units, parameters, and constraints.
- Designing an interface to manipulate the system.
- Producing meaningful outputs and visualizations.

This creates unnecessary barriers between scientific knowledge and interactive exploration.

A2S introduces a shared simulation layer that separates **what is being simulated** from **how it is executed and presented**.

A model can be described once and reused across different agents, applications, learning environments, and interfaces.

## How it works

At a high level, A2S connects natural-language intent to structured simulation execution.

```mermaid
flowchart TD
    A["User question"] --> B["Agent / Application"]
    B --> C["Model discovery"]
    C --> D["Simulation specification"]
    D --> E["Validation & compilation"]
    E --> F["Deterministic solver"]
    F --> G["Structured result"]
    G --> H["Visualization / Renderer"]
    G --> I["Explanation / Analysis"]
```

### 1. Understand

An agent or application receives a question such as:

> What happens when vinegar and baking soda are mixed?

### 2. Select

The system identifies a suitable scientific model from the available simulation library.

### 3. Configure

The model receives structured inputs, parameters, and applicable constraints.

### 4. Execute

A2S compiles the specification and executes the corresponding trusted simulation logic.

### 5. Return

The simulation produces structured results that can be consumed by applications, visualizers, or agents.

The result is not simply generated text. It is the output of an explicit computational model.

## Features

| Capability                            | Description                                                                                                |
| ------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Declarative simulation specifications | Represent simulations through structured data rather than arbitrary generated code.                        |
| Model registry                        | Discover and reuse registered scientific models.                                                           |
| Deterministic execution               | Execute trusted computational models with reproducible inputs and execution controls.                      |
| Scientific solvers                    | Provide reusable mathematical and domain-specific solving logic.                                           |
| Simulation library                    | Includes a structured dataset with 66 packs and 726 authored rows, expanded into a 2,800-scenario library. |
| Dynamic composition                   | Build simulation specifications from registered models and scalar inputs.                                  |
| Natural-language interface            | Match questions to existing scenarios or compose a new specification using a suitable registered model.    |
| Visualization specifications          | Describe how simulation results can be presented.                                                          |
| Dataset validation                    | Validate library structure and report audit errors, warnings, and duplicates.                              |
| Remote library support                | Load an external library while retaining the bundled dataset as a fallback.                                |
| Typed SDK                             | Expose simulation functionality through TypeScript interfaces.                                             |

## The simulation model

A2S separates the definition of a simulation from its execution.

A simulation is built around several concepts:

| Component     | Responsibility                                       |
| ------------- | ---------------------------------------------------- |
| Model         | Defines the scientific or mathematical system.       |
| Specification | Describes a particular simulation configuration.     |
| Parameters    | Define the variables and conditions of the system.   |
| Constraints   | Define valid execution boundaries.                   |
| Solver        | Performs the underlying computation.                 |
| Visualization | Describes how the resulting system can be presented. |
| Result        | Contains the structured output of execution.         |

This separation allows a single model to support multiple scenarios without duplicating its underlying implementation.

## The simulation library

A2S includes a structured simulation dataset designed to provide reusable scientific scenarios.

The current V2 library contains:

| Dataset property     | Count |
| -------------------- | ----: |
| Curated data packs   |    66 |
| Authored source rows |   726 |
| Rows per pack        |    11 |
| Expanded scenarios   | 2,800 |

The source dataset stores compact simulation descriptions rather than executable code or precomputed answers. The compiler expands these descriptions into simulation specifications and trusted models at runtime.

This makes the library extensible without requiring every scenario to carry its own independent implementation.

## Getting started

### Requirements

- Node.js 20 or later
- npm
- TypeScript-compatible development environment

### Clone the repository

```bash
git clone https://github.com/saineela/a2s.git
cd a2s
npm install
```

### Build

```bash
npm run build
```

### Run the example

```bash
npm run example
```

### Run tests

```bash
npm test
```

### Type-check

```bash
npm run typecheck
```

## A quick example

A2S can answer a scientific question using its existing simulation knowledge.

```typescript
import { answerQuestion } from "@saineela/a2s";

const answer = answerQuestion(
  "What happens when I mix vinegar and baking soda?"
);

console.log(answer.result.headline);
console.log(answer.result.summary);
console.log(`Equation: ${answer.result.equation}`);
console.log(`pH: ${answer.result.values.pH}`);

for (const observation of answer.result.observations) {
  console.log(
    `[${observation.kind}] ${observation.label}: ${observation.detail}`
  );
}
```

The example demonstrates the original question-to-result API. A2S also exposes a separate V2 API and SDK for the newer simulation protocol.

## A2S V2

A2S V2 expands the framework around a more explicit simulation specification and execution architecture.

It introduces:

- Structured simulation specifications and results.
- Expression and unit handling.
- Model registration and solver selection.
- Simulation compilation.
- Runtime execution and expansion.
- Curated and remote simulation libraries.
- Scenario corpora and domain-specific models.
- A typed client for the A2S 2.0 HTTP API.

### V2 SDK

For applications connected to an A2S V2 HTTP API:

```typescript
import { createA2S2Client } from "@saineela/a2s/v2";

const a2s = createA2S2Client("https://your-a2s-api.example");

const library = await a2s.listScenarios();

console.log(`Scenarios: ${library.total}`);

const scenario = await a2s.getScenario(
  library.scenarios[0].id
);

console.log(scenario.spec);
console.log(scenario.result);
```

The V2 client also provides methods for running scenarios with input overrides, discovering registered models, composing simulations, matching natural-language prompts, and auditing the library.

See the source and type definitions for the full API contract.

## Architecture

A2S is organized into layers that separate the simulation protocol, scientific knowledge, execution, and application integration.

```mermaid
flowchart TB
    subgraph INPUT["Intent Layer"]
        A["User / Agent / Application"]
    end

    subgraph CORE["A2S Core"]
        B["Protocol & Types"]
        C["Catalog & Dataset"]
        D["Model Registry"]
        E["Compiler & Expressions"]
    end

    subgraph EXECUTION["Execution Layer"]
        F["Trusted Solvers"]
        G["Simulation Runtime"]
        H["Structured Results"]
    end

    subgraph OUTPUT["Integration Layer"]
        I["SDK / HTTP Client"]
        J["Visualization"]
        K["Agent / Application"]
    end

    A --> B
    B --> C
    C --> D
    D --> E
    E --> F
    F --> G
    G --> H
    H --> I
    H --> J
    I --> K
    J --> K
```

### Design principles

**1. Structured, not arbitrary**

Simulation descriptions should be represented as validated data. Models should execute through trusted implementations rather than arbitrary generated source code.

**2. Deterministic where possible**

Given the same model, inputs, and execution conditions, the system should produce reproducible computational results.

**3. Model-driven**

The model defines the behavior. Applications and agents configure and consume it without needing to reimplement its scientific logic.

**4. Reusable by design**

A simulation should be usable across different applications and interfaces rather than being locked to a single educational platform.

**5. Extensible knowledge**

New models, datasets, and domain-specific simulation packs should be addable without rebuilding the entire framework.

## When to use A2S

A2S is intended for applications that need to turn scientific or mathematical questions into structured computational experiences.

Potential applications include:

- **Education:** Interactive science and mathematics learning environments.
- **AI agents:** Agents that can request actual simulations rather than relying exclusively on generated explanations.
- **Scientific exploration:** Experimenting with variables and observing their effects.
- **Simulation platforms:** Building reusable libraries of computational models.
- **Visual learning:** Connecting simulation outputs to interactive diagrams and visualizations.
- **Developer tools:** Integrating trusted simulation capabilities into existing applications.

## Repository structure

```text
a2s/
├── data/
│   └── a2s-v2-library.json
├── examples/
│   └── mix.ts
├── scripts/
├── src/
│   ├── protocol/
│   ├── catalog/
│   ├── chemistry/
│   ├── knowledge/
│   ├── agent/
│   ├── solve/
│   ├── presets/
│   └── v2/
│       ├── types.ts
│       ├── expression.ts
│       ├── units.ts
│       ├── solvers.ts
│       ├── modelRegistry.ts
│       ├── compile.ts
│       ├── dataset.ts
│       ├── runtime.ts
│       ├── corpus.ts
│       └── sdk.ts
├── tests/
├── package.json
└── tsconfig.json
```

## Development

Install dependencies:

```bash
npm install
```

Build the package:

```bash
npm run build
```

Run the test suites:

```bash
npm test
```

Run the V2 smoke test:

```bash
npm run test:smoke
```

Check types:

```bash
npm run typecheck
```

The package also runs its type checks, tests, and build before publication through `prepublishOnly`.

## Roadmap

A2S is being developed toward a reusable, interoperable simulation ecosystem.

| Area                 | Direction                                                                           |
| -------------------- | ----------------------------------------------------------------------------------- |
| Protocol             | Continue refining the declarative simulation specification.                         |
| Simulation catalog   | Expand scientific and mathematical model coverage.                                  |
| Dataset              | Improve scenario coverage, provenance, validation, and quality.                     |
| Execution            | Strengthen solver accuracy, constraints, and reproducibility.                       |
| Visualization        | Expand the ways applications can represent simulation results.                      |
| Agent integration    | Improve the connection between agent reasoning and structured simulation execution. |
| Developer experience | Improve SDKs, documentation, examples, and integration workflows.                   |
| Evaluation           | Strengthen automated checks for simulation correctness and dataset quality.         |

## Contributing

Contributions are welcome.

Whether you are interested in scientific computing, mathematical modeling, AI agents, visualization, or educational technology, there is room to help build A2S.

1. Fork the repository.
2. Create a feature branch.
3. Make your changes.
4. Run the test suite and type checks.
5. Open a pull request describing the change.

```bash
git checkout -b feature/your-feature
npm install
npm run typecheck
npm test
npm run build
```

## Credits and inspiration

A2S is an independent open-source project.

Its architectural direction is inspired in part by [A2UI](https://github.com/google/A2UI), an open-source framework exploring structured, agent-driven user interfaces.

A2S explores a related idea in a different domain: rather than giving agents a vocabulary for composing interfaces, it gives them a vocabulary for describing and executing simulations.

A2UI and A2S are separate projects. A2S is not affiliated with or endorsed by the A2UI maintainers.

## License

A2S is released under the [MIT License](LICENSE).

Copyright © 2026 Sai Neela.

---

\<p align="center">   \<strong>From questions to models. From models to simulations.\</strong> \</p>

\<p align="center">   \<a href="[https://github.com/saineela/a2s](https://github.com/saineela/a2s)">Explore A2S on GitHub\</a> \</p>
