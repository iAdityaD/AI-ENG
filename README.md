# AI Engineer Atlas

An interactive learning playground and coach for becoming an AI engineer, from the McCulloch–Pitts neuron (1943) to the frontier models of December 2026. Python is the main language, with tracks for Rust, Java and Spring Boot. It is a static site with no build step: plain HTML, CSS and JavaScript, deployed to GitHub Pages. All your progress stays in your own browser.

## What's inside

### Your coach

- **Dashboard** (`#/`): a "Continue where you left off" card that opens the exact step you stopped at, your level and XP, today's XP against a daily goal, your streak, chapters done, quiz accuracy and exercises solved. "Today's plan" picks three to five concrete actions from your own data: continue the chapter you were reading, the next chapter in your programme, spaced review of chapters you finished 1, 3, 7, 21 or 60 days ago, your weakest subject by quiz accuracy, an unsolved exercise and the latest news. It also has a 25-minute focus timer and shortcuts; the heatmap and activity feed are on the Progress page. A new learner sees a short start screen that points to choosing a curriculum.
- **Curriculum** (`#/curriculum`): four programmes defined in `content/curriculum.js`: AI Engineer (the main programme), Python Engineer, Java and Spring Boot Backend Engineer, and Computing foundations. Each programme is split into terms with weeks, subjects, goals, a capstone project and an assessment rule (every chapter done, a quiz average of at least 80 percent, every exercise solved). Hours are estimated at 1.5 per chapter. Terms are shown as tabs, one term at a time, opening on the first term you have not completed. Enrol with "Start this programme" to see progress per term and per subject and the next chapter to study.
- **Playground** (`#/play`): a Python scratchpad with starter snippets (saved in your browser), every practice exercise in the atlas grouped by subject with its solved status, and a note on running Java locally.
- **Progress** (`#/progress`): four tabs (Overview, By subject, Activity and notes, Settings and data) with overall stats, XP for the last 30 days, the heatmap, a per-subject table (chapters, quiz accuracy, exercises, flashcards known), your activity feed, all your notes, the daily goal setting, and Export, Import and Reset of your data.
- **News** (`#/news`): recent news for AI engineers, built from public feeds every six hours (see below), with tag filters, search, read markers and a list of sources.

### Learning one chapter at a time

Nothing is one long page. The path is **programme › term › subject › chapter › step**, and you move through it one short screen at a time:

- **Subject page** (`#/learn/<subject>`): the list of chapters with their status (not started, in progress, done), steps done and quiz score, a Continue button, and tabs for About, Cheat sheet, Projects and Resources.
- **Chapter overview** (`#/learn/<subject>/<chapter>`): what the chapter covers, how many steps it has and a Start (or Continue) button.
- **Steps** (`#/learn/<subject>/<chapter>/<step>`): an introduction (long introductions are split over several screens), one concept per step, a code walkthrough, "Put it to work" (the scenario and common mistakes), the quiz with one question at a time, one practice exercise per step, "Explain it back" (the why and recall questions) and a wrap-up with your notes and "Mark chapter done".
- **Concepts in parts**: a long concept is split into parts you step through with Next: the idea, an example, why it works, under the hood, when it breaks and the fix. Short concepts stay on one screen.
- **Next and Back** buttons stay at the bottom of the screen; the arrow keys do the same. A progress bar at the top shows every step and which ones you have done, and the sidebar turns into the course outline for the subject you are in.
- **Progress and resume**: each step you read is remembered, along with the step you stopped at in every chapter and the chapter you were on in every subject, so the dashboard, the subject page and the chapter overview can all take you straight back.

### Lessons

- **Timeline**: 30 milestones across 6 eras (Foundations, Learning machines, Deep learning, Transformers, Chat era, Agents and reasoning). Each milestone has tabs for Learn, Papers, Architecture diagrams, Python and Rust code, a worked scenario, "Why?" questions and side topics.
- **Subjects**: 28 tracks in six groups: Foundations (Core Python, Advanced Python, Python AI and ML packages, Python for AI and the maths), Core machine learning, Building with AI, Engineering and systems, Computing and infrastructure, and the new **Java & Spring** group (Core Java, and Spring Boot with its popular starters). Advanced Python gained a third part.
- **The lesson template**: each concept in a chapter can show the explanation, the syntax, a diagram, runnable code and its output, a "Why it works" box, "Under the hood, step by step", "When it does not work" (the failing code, the exact error, why it happens and the fix), tips, warnings and "Did you know?" facts. Chapters end with a "Check your understanding" quiz, "Practice" exercises that are checked by tests, and your own "My notes", each on its own step.
- **Runnable Python**: every Python code block has Run, Edit and Reset buttons. Code runs in your browser with [Pyodide](https://pyodide.org/) in a Web Worker; the first run downloads about 10 MB. Runs stop after 15 seconds. Java blocks have a "How to run" button that explains running them with JDK 21 or later.
- **Recall**: flashcards for every subject (pick the subject from a list), with "known" cards saved in your browser so weak cards come first.
- **Explore the atlas** (`#/explore`, under More): the overview of everything in the site, the history in six eras and the big-picture charts. **Roadmap**, **Tools**, **Frontier 2026**, **Chinese models**, **Side topics** and a **Glossary**.

### XP and levels

| Activity | XP |
| --- | --- |
| Finish a chapter | 50 |
| Learn a milestone | 40 |
| Solve an exercise | 30 |
| Answer a quiz question correctly the first time | 10 |
| Review a flashcard | 2 |
| Run code | 1 |
| Focus timer | 1 per minute |
| Open a news item | 1 |

Reaching level L takes 50 × L × (L − 1) XP in total, so level 2 is at 100 XP, level 3 at 300, level 4 at 600 and level 5 at 1,000. Each level needs 100 XP more than the one before. Your streak counts the days in a row with any activity, ending today or yesterday. Everything is stored in `localStorage` under the `atlas:` prefix; use Progress, then Export, to keep a backup or move it to another browser.

## Run locally

```sh
python3 -m http.server 8000
# open http://localhost:8000
```

The news page needs a web server to read `data/news.json`, so opening `index.html` straight from disk shows its empty state.

## News pipeline

`scripts/fetch_news.py` uses only the Python 3 standard library. It reads these feeds (the `FEEDS` list): Hugging Face blog, OpenAI, Google DeepMind, Google Research, Simon Willison, Latent Space, GitHub blog (AI and ML), AWS Machine Learning blog, NVIDIA developer blog, Spring blog, InfoQ (AI, ML and data engineering), TechCrunch AI, The Verge AI, MIT Technology Review AI, arXiv cs.CL (6 items at most) and the Hacker News front page (only items about AI engineering are kept).

For each feed it waits at most 20 seconds and records failures without stopping. It parses RSS 2.0, Atom and RDF, strips HTML, shortens summaries to about 280 characters, drops items older than 30 days, tags items (Models, Agents, RAG and search, Inference and GPUs, Tools and frameworks, Research, Industry and jobs, Safety and policy, Java and Spring), scores them for relevance to the AI engineer role, removes duplicates, keeps at most 12 per source and 120 in total, and writes them newest first. If every feed fails, it leaves the existing file untouched and still exits successfully.

```sh
python3 scripts/fetch_news.py data/news.json             # refresh the feed locally
python3 -m unittest discover -s scripts -p "test_*.py"  # offline tests
```

The deploy workflow runs the script before publishing, on every push to `main` and every six hours (`cron: "17 */6 * * *"`). The step has `continue-on-error: true`, so a news problem never blocks a deploy. The fetched file only goes into the deployed site and is not committed, which is why the schedule rebuilds the site instead of pushing a commit (a push made with `GITHUB_TOKEN` would not start a new deploy anyway). The committed `data/news.json` is an empty seed, and the news page shows a friendly empty state until the first deploy.

## Adding content

See [docs/content-format.md](docs/content-format.md) for the full schema and the lesson template.

- Each subject lives in `subjects/<name>.js` and registers itself with `ATLAS.subject({...})`. Chapters appear in the sidebar, search, recall deck and curriculum automatically.
- Each era lives in `content/eraN-*.js`. Add a milestone with `ATLAS.add({...})`.
- Facts, quizzes and exercises can live in separate files that load after the subjects: `ATLAS.fact("subject/chapter", html)` adds a "Did you know?" fact to a chapter (facts are spread across its steps), and `ATLAS.extend("subject/chapter", { quiz: [...], exercises: [...] })` adds to a chapter (arrays are appended, other values replace).
- Programmes live in `content/curriculum.js` and register with `ATLAS.program({...})`. Subject ids that are not loaded are skipped.
- Every file must be listed in `index.html`, in order: core scripts, content, subjects, then facts, quizzes, exercises and curriculum, then `js/learn.js`, `js/coach.js` and `js/app.js`. A missing file never breaks the page.

## Tests

The tests need Node.js and are not part of the site.

```sh
# Browser smoke test: loads every script in jsdom and visits every page.
mkdir -p /tmp/jsd && (cd /tmp/jsd && npm init -y >/dev/null && npm install jsdom)
JSDOM_DIR=/tmp/jsd node tests/smoke.mjs

# The Python side of the in-browser runner, with real Pyodide in Node.
mkdir -p /tmp/pyo && (cd /tmp/pyo && npm install pyodide@0.29.5)
PYODIDE_DIR=/tmp/pyo node tests/runner-py.mjs

# The news script, offline.
python3 -m unittest discover -s scripts -p "test_*.py"
```

## Deploy

Pushing to `main` runs `.github/workflows/pages.yml`, which fetches the news and publishes the site to GitHub Pages. In the repo settings, Pages, Source must be set to **GitHub Actions**.
