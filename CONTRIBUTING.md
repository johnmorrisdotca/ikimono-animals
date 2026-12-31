# Contributing

Thank you for helping. Bug reports, ideas and pull requests are welcome in the [issues](https://github.com/johnmorrisdotca/ikimono-animals/issues).

## The rules

- **Pictures and scans are CC0 or CC BY 4.0.** Each has its maker, licence and page in `data/credits.json`. If a picture shows a close relative because no free one of the animal exists, its `note` says so.
- **Facts name their page.** A length, depth, temperature or Red List status goes in `data/facts.json` with the address it was read on, and a length with what it measures. A Japanese name needs a page too. Leave out what you cannot source.
- **An id is permanent.** Scenes and pages name animals by id.
- **The same seed gives the same swimming.** No clock and no `Math.random` in an animal; a test holds it.
- **The core needs nothing.** The root entry imports neither three.js nor the DOM. The animals are in `/three`.
- **Movement runs in steps of a sixtieth of a second,** so it looks the same on a slow and a fast screen.
- **People read English and Japanese.** Groups, statuses and every word of the demo have both.
- **Ports.** This package uses 8500 to 8524: the demo on 8500, the tests on 8501. Stop a server by its process id, never by name.
- **Needs Node 22.18 or later** to work on it. The TypeScript uses only syntax that can be erased, `import type` for types and `.ts` on relative imports.

## Add an animal

1. Make a file in `src/animals/`, or add to the one its relatives are in, and call `registerSpecies([{ id, name, latin, group, cm, … }])`. `cm` is the length it is drawn at. The fields are described in `src/engine/species.ts`.
2. Give it a body. A photo cut-out is `assets/fish/<id>.webp`, facing right with a clear background, and `shape: 'side'` or `'plan'` (seen from above). A sculpted one has `shape: 'body'` or its own `model()`.
3. Import a new file in `src/animals/index.ts`.
4. If its picture cannot be added yet, name it in `data/pending-pictures.json`. Add its credit, facts and Japanese name in `data/`, then run `pnpm catalogue`.
5. Look at it alive: `pnpm dev`, then `http://127.0.0.1:8500/?animal=<id>`.

`pnpm check` then loads it, swims it for five seconds and checks its picture, credit, facts and size.

## Commands

```sh
pnpm dev            # the demo on http://127.0.0.1:8500/
pnpm check          # lint, strict types, build, the packed package, tests with coverage
pnpm test:demo      # the demo in a real browser: use, accessibility, and that it never freezes a machine
pnpm verify         # both
pnpm catalogue      # write src/catalogue.data.ts and CREDITS.md again
```

`CHROMIUM=/path/to/chromium pnpm test:demo` uses a browser that is already installed. Coverage floors are in `vitest.config.ts` and only rise.

## Commits and pull requests

[Conventional Commits](https://www.conventionalcommits.org/), subjects up to 50 characters. One change per pull request, with a line in `CHANGELOG.md` under **Unreleased**.
