# AI Engineer Atlas

An interactive, timeline-based learning portal for becoming an AI engineer, from the McCulloch–Pitts neuron (1943) to the frontier models of December 2026, with Python and Rust as the base languages.

## What's inside

- **Timeline**: 30 milestones across 6 eras (Foundations, Learning machines, Deep learning, Transformers, Chat era, Agents and reasoning). Each milestone has tabs for Learn, Papers (with links and core ideas), Architecture diagrams, Python and Rust code, a worked scenario, "Why?" questions and side topics.
- **Roadmap**: phases 0–9 tied to the timeline, with tasks, portfolio projects, skills and progress tracking that is saved in your browser.
- **Tools**: lineages and comparisons for frameworks, agent frameworks, serving engines, vector DBs, fine-tuning, MLOps and coding tools.
- **Frontier 2026**: today's leading models, pricing and the themes shaping the field.
- **China**: how DeepSeek, Qwen, Kimi, GLM and MiniMax evolved.
- **Side topics** and a **Glossary**.

## Run locally

It's a static site with no build step:

```sh
python3 -m http.server 8000
# open http://localhost:8000
```

## Adding content

Each era lives in `content/eraN-*.js`. Add a milestone with `ATLAS.add({...})`; it appears in the timeline, sidebar, search and navigation automatically.

## Deploy

Pushing to `main` runs `.github/workflows/pages.yml`, which publishes the site to GitHub Pages. In the repo settings, Pages → Source must be set to **GitHub Actions**.
