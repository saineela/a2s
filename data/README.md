# A2S 2.0 library dataset

`a2s-v2-library.json` is the public dataset behind the A2S 2.0 library. It is
data only. It holds 66 packs and 726 hand-written rows. The engine expands the
rows to 2,800 checked examples at run time.

## Shape

```json
{
  "schema": "a2s/v2-library",
  "version": "2.0",
  "generatedAt": "2026-12-13T00:00:00.000Z",
  "counts": {"packs": 66, "rows": 726, "expanded": 2800, "subjects": {}},
  "packs": [
    {
      "id": "membranes",
      "subject": "biology",
      "title": "Cell membranes and transport",
      "description": "Diffusion, osmosis and carrier transport.",
      "concepts": ["membrane", "osmosis"],
      "assumptions": ["Membranes are thin barriers."],
      "limitations": ["Real membranes have pumps."],
      "provenance": [{"source": "OpenStax Biology 2e", "url": "https://openstax.org/"}],
      "rows": [
        ["fick-flux", "Fick's law flux", "How fast does solute cross?", "J = DAΔC/Δx", "diffusivity=1e-9;area=1e-8;difference=0.1;thickness=1e-8", "flux=diffusivity*area*difference/thickness|Flux|mol/s|5", "line|difference;diffusivity*area*difference/thickness;0.001;1;60;difference;flux", 3, "Fick law|diffusion"]
      ]
    }
  ]
}
```

Each row has these fields:

1. id inside the pack
2. title
3. question
4. equation
5. inputs, as `key=value;key=value`
6. outputs, as `key=expression|Label|unit|digits;...`
7. optional visualization, as `line|x;expression;from;to;points;x label;y label`
8. optional difficulty, as `1`, `2`, `3`, `intro`, `core` or `advanced`
9. optional tags, separated by `|`

Every pack must have exactly 11 rows. The dataset must have 66 packs. The
engine checks the schema, the counts and every row before it accepts the file.
It compiles each row into a spec and a model. The v2 audit checks units,
expressions and outputs. A row cannot add code, a solver or a stored answer.

## Host it on GitHub

The file is already public at
`https://raw.githubusercontent.com/saineela/AppScripts/refs/heads/main/a2s-v2-library.json`.
`.env.local` sets `A2S_DATASET_URL` to that URL, so the app downloads the data
on the first A2S request. To host your own copy:

1. Put this folder, or the single JSON file, in a public repository.
2. Open the file on GitHub and press **Raw**.
3. Copy the URL. It looks like:
   `https://raw.githubusercontent.com/<owner>/<repo>/main/a2s-v2-library.json`
4. Put the URL in `A2S_DATASET_URL` in `.env.local`.
5. Restart the app.

The server downloads the file on the first A2S request in each server worker.
The download has a 4 s limit. If it fails, or the file is not valid, the app
logs a warning and uses the copy inside the package. A remote copy must keep the same
schema, 66 packs and 11 rows per pack. It cannot add code or a new solver.

The file is public data. Do not put a model key or a secret in it.

## Change it

1. Edit the JSON. Keep 11 rows in each pack.
2. Keep every expression in the A2S expression language.
3. Run:

```bash
npx tsx scripts/a2s-v2-smoke.ts
npx tsx packages/a2s/tests/a2s-v2.test.ts
```

The smoke test prints the pack count and runs the full audit. The audit fails if
a row has missing metadata, a bad unit, a non-finite output or a duplicate
signature.
