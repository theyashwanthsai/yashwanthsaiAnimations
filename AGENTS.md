# Working in this repo

Two things live here: ten Claude skills for making videos in code, and a sample film made with them.

## The skills

- Each skill is a folder in `skills/` with a `SKILL.md`. Before working on a film, read `skills/explainer-studio/SKILL.md` and the style skill the film uses: `flat-cosmos-explainer`, `editorial-explainer`, `story-short-3d`, `map-explainer`, `whiteboard-explainer`, `kinetic-type`, `math-explainer` or `stick-figure-explainer`.
- The pipeline tools are in `skills/explainer-studio/scripts/`. Run them from the repo root.
- `voiceover.py` is in two skills, `explainer-studio` and `voiceover`, so that each works alone. Change both copies together.
- Every skill must keep working on its own, wherever it's installed:
  - A SKILL.md may suggest a project layout (`docs/<film>/`, `src/data/`), but never depends on files in this repo.
  - Tools take their paths as arguments, relative to the folder they're run from.
  - A style skill never requires another skill.
- Each skill is also a plugin in `.claude-plugin/marketplace.json`. A new skill needs an entry there. Check with `claude plugin validate .`.
- `npm run lint` starts with `tools/check-skills.mjs`. It fails when a skill has no marketplace entry, bad frontmatter or no LICENSE, or when the copies of a shared file differ.

## The sample film

- The composition is `EarlyUniverse` in `src/`. Its brief, script, beats, score and QA log are in `docs/early-universe/`.
- `src/data/timeline.json` is the master clock. Change timing in `docs/early-universe/beats.mjs` or the script, then rebuild it. Never edit the JSON by hand.
- The style samples follow the same rules. Their compositions are in `src/samples/`, and their timelines in `src/data/samples/` are built from `docs/style-samples/beats-*.mjs` with `build-timeline.mjs` (the commands are in `docs/style-samples/BRIEF.md`). Never edit those JSON files by hand.
- Check with `npm run lint` (the skill check, ESLint, then tsc).
- Code style: single quotes, no bracket spacing, long lines. Don't run Prettier: `.prettierrc` doesn't match the code.
- Never commit `out/` or the audio stems (`music.wav`, `sfx.wav`, `mix_raw.wav`).
