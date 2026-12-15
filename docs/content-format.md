# Content format

Every subject is a plain JavaScript file in `subjects/` that registers itself with
`ATLAS.subject({...})`. Large subjects are split across files: the first file
registers the subject, later files append chapters with
`ATLAS.subj("<id>").chapters.push({...}, {...})`. Every file must also be listed,
in order, in `index.html`. There is no build step.

Use `const R = String.raw;` for code strings so backslashes survive, and
`const D = window.D;` for diagram helpers (`D.flow`, `D.stack`, `D.cycle`,
`D.cells`, `D.net`, `D.raw`). Inside `R\`...\`` a backtick must be avoided and
`${` must not appear (write `$ {` or use string concatenation instead).

## Subject

```js
ATLAS.subject({
  id: "java-core",                  // unique, used in URLs: #/learn/java-core
  title: "Core Java",
  icon: "Jv",                       // 2–3 characters shown in tiles
  group: "Java & Spring",           // one of the groups in js/learn.js
  blurb: "One paragraph (HTML allowed).",
  whyLearn: "Why an engineer needs it (HTML).",
  outcomes: ["By the end you can …", "…"],
  chapters: [ /* see below */ ],
  cheats: [["Topic", "one-line summary"], …],          // cheat sheet table
  projects: [["Project name", "What to build"], …],
  resources: [["Title", "https://…", "optional note"], …],
});
```

## Chapter

```js
{
  id: "collections",                // unique inside the subject
  title: "The collections framework",
  lead: "One-sentence promise of what the chapter teaches.",
  body: "<p>Optional intro HTML.</p>",
  sections: [ /* concepts, see below */ ],
  scenario: "<p>A realistic industry scenario that uses the chapter.</p>",
  pitfalls: ["Common mistake", …],
  why: [["Why question?", "Answer"], …],          // also become flashcards
  recall: [["Recall question?", "Answer"], …],    // also become flashcards
  quiz: [                                         // multiple choice, any language
    { q: "What does this print?", code: R`...`, lang: "java",
      choices: ["A", "B", "C", "D"], answer: 1,   // index into choices
      explain: "Why B is right and the others are not." },
  ],
  exercises: [                                    // Python only: run and auto-checked in the browser
    { t: "Short title",
      prompt: "<p>What to write.</p>",
      starter: R`def slugify(s):\n    ...`,
      tests: R`assert slugify("Hi There") == "hi-there"`,  // runs after the learner's code
      hint: "Optional nudge.",
      solution: R`def slugify(s): ...` },
  ],
  next: ["milestone-id"],                         // optional links into the timeline
}
```

### How a chapter becomes steps

The site never shows a chapter as one long page. `js/learn.js` turns each chapter
into short steps, each with a stable id that appears in the address
(`#/learn/<subject>/<chapter>/<step>`):

| Step id | Made from | Notes |
|---|---|---|
| `start` | `lead`, a short `body` | The overview, with the list of steps. |
| `intro1`… | `body` | A chapter with no `sections` and a long `body` is split at paragraph boundaries into up to three screens of about 900 characters. A paragraph that opens with a short bold phrase gives its screen a title. With `sections`, a `body` over about 450 characters becomes one "Introduction" step. |
| `picture` | `diagrams` | Only when there is no introduction step to show them on. |
| `k1`… | each entry of `sections` | One concept per step. A long concept (about 1,300 characters or more) is split into parts: The idea, Example, Why it works, Under the hood, When it breaks and The fix. |
| `code1`… | `code` | Chapter-level code blocks. |
| `apply` | `scenario`, `pitfalls` | "Put it to work". |
| `quiz` | `quiz` | One question at a time. |
| `ex1`… | `exercises` | One exercise per step. |
| `review` | `why`, `recall` | "Explain it back". |
| `finish` | | Checklist, links to `next` milestones, notes and "Mark chapter done". |

Keep step ids stable: they are stored in the learner's browser as their place in
the chapter. Adding a concept at the end of `sections` is safe; inserting one in
the middle shifts the `k` numbers after it, so a learner may resume one step off.
To keep each screen short, prefer several focused concepts over one very long one.

## Concept (one entry in `sections`) — the lesson template

Every concept in new content follows the same shape so a learner always sees
**what it is → an example → why it works → what happens underneath → when it
breaks and how to fix it**.

```js
{
  t: "HashMap: how get() finds a value",
  body: "<p>Plain explanation of the idea.</p>",
  syntax: R`map.put(key, value);`,   lang: "java",   // optional syntax card
  diagram: D.flow([...]), caption: "…",               // optional
  code: { title: "Example", java: R`...` },           // or a plain string for Python
  output: R`exact output of the example`,
  works: "<p>Why it works: the rule that makes the example behave as it does.</p>",
  steps: [                                            // the micro logic, in order
    "<code>put</code> calls <code>key.hashCode()</code> …",
    "The hash is spread (<code>h ^ (h >>> 16)</code>) and masked to a bucket index …",
  ],
  breaks: {                                           // the contrasting case
    t: "Mutating a key after inserting it",
    code: R`...`, lang: "java",
    error: R`null   (or the exception / traceback text)`,
    why: "<p>Why it fails, in terms of the steps above.</p>",
    fix: R`corrected code`,                            // code (or HTML if fixHtml: true)
  },
  tip: "Remember callout (HTML).",
  warn: "Watch-out callout (HTML).",
  fact: "Did you know? callout: a true, interesting fact related to the concept.",
}
```

`code` objects accept `py`, `java`, `rs`, `sh`, `xml`, `yml`, `props`, `sql`, `http`
and `json` keys; each becomes a tab. Python examples get a **Run** button that
executes them in the browser with Pyodide (Python 3.13). Avoid threads,
`multiprocessing` and `subprocess` in runnable examples (the browser can't start
threads); `asyncio.run(main())` is fine because the runner turns it into
`await main()`.

## Facts outside chapters

`content/facts.js` can add a "Did you know?" note to any chapter without
editing it: `ATLAS.fact("subject-id/chapter-id", "HTML")`. The facts of a
chapter are spread evenly across its reading steps.
