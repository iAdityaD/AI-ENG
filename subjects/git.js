/* Subject: Git and GitHub */
(function () {
const R = String.raw;
ATLAS.subject({
  id: "git", title: "Git & GitHub", icon: "Git", group: "Computing & infrastructure",
  blurb: "Version control from first commit to team workflows: how Git stores history, branching and merging, rebasing, undoing mistakes, remotes, pull requests, code review, GitHub Actions, Pages, and handling large files and model weights.",
  whyLearn: "Every piece of AI work, from a training script to a prompt to a dataset card, lives in Git. Employers look at your GitHub. Coding agents open pull requests that you must review. And your own learning site deploys from GitHub Actions to GitHub Pages.",
  outcomes: ["Explain Git's model: snapshots, commits, branches as pointers, the three areas", "Commit, branch, merge, rebase and resolve conflicts confidently", "Undo mistakes safely with restore, revert, reset and reflog", "Collaborate through remotes, pull requests and code review", "Automate tests and deployments with GitHub Actions", "Handle secrets, large files and model weights correctly"],
  chapters: [
  {
    id: "model", title: "How Git thinks: snapshots, commits and the three areas",
    lead: "Git is a database of snapshots. Once you see the model, every command makes sense.",
    body: `<p>A <b>commit</b> is a snapshot of your whole project plus metadata (author, date, message) and a pointer to its <b>parent</b> commit(s). Each commit is identified by a SHA hash of its content, so history cannot be changed silently. Unchanged files are stored once and shared between snapshots.</p>
<p><b>Three areas:</b> the <b>working directory</b> (files you edit) → the <b>staging area / index</b> (what will go in the next commit, chosen with <code>git add</code>) → the <b>repository</b> (committed history in <code>.git</code>). Staging lets you commit part of your changes with a focused message.</p>
<p>A <b>branch</b> is just a movable name pointing at a commit. <b>HEAD</b> points at the branch you are on. Creating a branch is instant because it only writes a 41-byte file.</p>
<p><b>Good commits:</b> one logical change each; a short imperative subject ('Add cosine top-k search'), a blank line, then why the change was made. Small commits make review, bisecting and reverting easy.</p>
<p><b>.gitignore</b> lists what never to commit: <code>.venv/</code>, <code>__pycache__/</code>, <code>.env</code>, datasets, checkpoints, <code>target/</code> (Rust), notebook outputs if large.</p>`,
    code: { title: "Your first repository", sh: R`
git config --global user.name "Your Name"
git config --global user.email "you@example.com"
git config --global init.defaultBranch main

mkdir rag-demo && cd rag-demo && git init
printf ".venv/\n__pycache__/\n.env\ndata/\n*.pt\n" > .gitignore
echo "# RAG demo" > README.md
git status                     # untracked files
git add README.md .gitignore   # stage
git commit -m "Initial commit: README and ignore rules"
git log --oneline --graph      # history
git diff                       # unstaged changes; git diff --staged for staged
git show HEAD                  # what the last commit changed
` },
    recall: [["What is a commit?", "A snapshot of the project plus metadata and parent pointer(s), identified by a hash."], ["The three areas?", "Working directory, staging area (index), repository."], ["What is a branch?", "A movable pointer to a commit."]],
  },
  {
    id: "branching", title: "Branching, merging and resolving conflicts",
    lead: "Work on features in isolation, then bring them back together.",
    body: `<p><code>git switch -c feature/rerank</code> creates a branch and moves to it. Commit there freely; main is untouched.</p>
<p><b>Merging</b> brings a branch's commits into another. If main has not moved, Git simply moves the pointer (<b>fast-forward</b>). If both moved, Git creates a <b>merge commit</b> with two parents, combining changes automatically when they touch different lines.</p>
<p><b>Conflicts</b> happen when both sides changed the same lines. Git marks them in the file between <code>&lt;&lt;&lt;&lt;&lt;&lt;&lt;</code>, <code>=======</code> and <code>&gt;&gt;&gt;&gt;&gt;&gt;&gt;</code>. Edit to the correct final version, remove the markers, <code>git add</code>, and finish the merge. Run the tests before committing the resolution.</p>
<p><b>Branch naming:</b> <code>feature/...</code>, <code>fix/...</code>, <code>exp/...</code> for experiments. Keep branches short-lived to avoid painful conflicts.</p>`,
    code: { title: "A feature branch with a conflict", sh: R`
git switch -c feature/prompt-v2
# edit prompts/system.txt, then
git commit -am "Make the system prompt require citations"
git switch main
# meanwhile someone changed the same line on main
git commit -am "Shorten the system prompt"
git merge feature/prompt-v2          # CONFLICT (content): prompts/system.txt
git status                           # shows 'both modified'
# open the file, keep the right text, delete the markers
git add prompts/system.txt
git commit                           # completes the merge
git branch -d feature/prompt-v2      # delete merged branch
` },
    recall: [["Fast-forward merge?", "Moving the branch pointer forward when there is no divergent history; no merge commit."], ["How do you finish a conflicted merge?", "Edit files to the final version, remove markers, git add, git commit."], ["Command to create and switch to a branch?", "git switch -c name (or git checkout -b name)."]],
  },
  {
    id: "rebase", title: "Rebase, cherry-pick and clean history",
    lead: "Rebase replays your commits on top of another branch to keep history linear. Powerful, with one golden rule.",
    body: `<p><code>git rebase main</code> (while on your feature branch) takes your commits, and re-applies them one by one on top of the latest main. Result: a straight line, as if you had started from today's main. Conflicts are resolved per commit, then <code>git rebase --continue</code>.</p>
<p><b>Interactive rebase</b> (<code>git rebase -i HEAD~5</code>) lets you squash 'fix typo' commits into the real ones, reorder and reword before opening a pull request.</p>
<p><b>Golden rule:</b> never rebase commits that others have already pulled (shared branches like main). Rebasing rewrites hashes; others' history would no longer match. Rebase your own unpublished or personal branches only; if you must update a pushed personal branch, use <code>git push --force-with-lease</code>, which refuses if someone else pushed meanwhile.</p>
<p><b>Merge vs rebase:</b> merge preserves exactly what happened; rebase gives a cleaner story. Many teams rebase feature branches and use 'squash and merge' for pull requests.</p>
<p><b>Cherry-pick</b> copies one commit onto another branch (e.g., a hotfix to a release branch).</p>`,
    code: { title: "Update a feature branch with the latest main", sh: R`
git switch feature/rerank
git fetch origin
git rebase origin/main                 # replay my commits on top of the latest main
# resolve conflicts if any: edit, git add file, git rebase --continue   (or --abort)
git rebase -i origin/main              # squash fixups, reword messages
git push --force-with-lease            # safe force-push of MY branch only
git cherry-pick 3f2a9c1                # copy a single commit to the current branch
` },
    recall: [["Golden rule of rebasing?", "Do not rebase commits others have already pulled (shared history)."], ["Safer alternative to --force?", "--force-with-lease."], ["What does interactive rebase let you do?", "Squash, reorder, edit, reword and drop commits."]],
  },
  {
    id: "undo", title: "Undoing things safely",
    lead: "Almost nothing in Git is truly lost. Know which undo to use.",
    body: `<table class="mini-table"><thead><tr><th>Situation</th><th>Command</th></tr></thead><tbody>
<tr><td>Discard unstaged edits to a file</td><td><code>git restore file</code></td></tr>
<tr><td>Unstage a file (keep edits)</td><td><code>git restore --staged file</code></td></tr>
<tr><td>Fix the last commit's message or add a forgotten file (not pushed)</td><td><code>git commit --amend</code></td></tr>
<tr><td>Undo a pushed commit</td><td><code>git revert &lt;sha&gt;</code> (new commit that inverts it; safe for shared history)</td></tr>
<tr><td>Move the branch back, keep changes as unstaged</td><td><code>git reset &lt;sha&gt;</code> (mixed)</td></tr>
<tr><td>Move back and throw changes away</td><td><code>git reset --hard &lt;sha&gt;</code> (destructive)</td></tr>
<tr><td>Park work in progress</td><td><code>git stash</code> / <code>git stash pop</code></td></tr>
<tr><td>Find a 'lost' commit after a bad reset or rebase</td><td><code>git reflog</code> then <code>git switch -c rescue &lt;sha&gt;</code></td></tr>
<tr><td>Find which commit introduced a bug</td><td><code>git bisect start / bad / good</code></td></tr></tbody></table>
<p><b>Committed a secret?</b> Rotate the key immediately (assume it is compromised), then remove it from history with <code>git filter-repo</code> or GitHub's guidance. Deleting it in a new commit is not enough: it is still in history.</p>`,
    code: { title: "git bisect finds the commit that broke accuracy", sh: R`
git bisect start
git bisect bad HEAD                  # current version is broken
git bisect good v1.2.0               # this tag was fine
# Git checks out the midpoint; run the test and mark it:
git bisect run uv run pytest tests/test_accuracy.py -q    # automatic: exits 0 = good
git bisect reset                     # back to where you were
` },
    recall: [["Undo a commit that is already pushed?", "git revert <sha>."], ["Recover a commit after reset --hard?", "Find it in git reflog, then branch from it."], ["First action after committing an API key?", "Revoke/rotate the key; then purge it from history."]],
  },
  {
    id: "remotes", title: "Remotes, GitHub and pull requests",
    lead: "Share work through a remote, and propose changes through pull requests.",
    body: `<p>A <b>remote</b> (usually <code>origin</code>) is another copy of the repository, typically on GitHub. <code>git fetch</code> downloads new commits without changing your files; <code>git pull</code> = fetch + merge (or rebase with <code>--rebase</code>); <code>git push</code> uploads your branch.</p>
<p><b>Authentication:</b> SSH keys or HTTPS with a personal access token / the GitHub CLI (<code>gh auth login</code>). Never paste passwords into remotes.</p>
<p><b>Pull request (PR) workflow:</b> branch → commits → push → open PR with a description of what and why, screenshots, and how it was tested → CI runs → reviewers comment → you push fixes → approve → merge (merge commit, squash, or rebase) → delete the branch. <b>Forks</b> let you contribute to repositories you cannot push to.</p>
<p><b>Reviewing well</b> (including code from AI agents): check correctness, tests, naming, edge cases, security (secrets, injection), and whether the change does what the PR says, nothing more. Comment on the code, not the person.</p>
<p><b>Protect main:</b> branch protection or rulesets requiring PRs, passing checks and reviews; CODEOWNERS for areas; signed commits optional.</p>`,
    code: { title: "From local repo to a merged PR with the GitHub CLI", sh: R`
gh repo create my-ai-notes --private --source=. --push    # creates the remote and pushes main
git switch -c feature/add-rag-notes
git add notes/rag.md && git commit -m "Add RAG notes with chunking guidance"
git push -u origin feature/add-rag-notes
gh pr create --title "Add RAG notes" --body "What: chunking + reranking notes. Why: interview prep. Tested: rendered locally."
gh pr checks                     # CI status
gh pr merge --squash --delete-branch
git switch main && git pull
` },
    recall: [["fetch vs pull?", "fetch downloads without changing your branch; pull = fetch + merge/rebase."], ["What is a fork?", "Your own copy of someone else's repository, used to propose changes via PR."], ["Three merge options on GitHub?", "Merge commit, squash and merge, rebase and merge."]],
  },
  {
    id: "actions", title: "GitHub Actions, Pages and the wider platform",
    lead: "Automate tests, evals and deployments on every push.",
    body: `<p><b>GitHub Actions</b> runs <b>workflows</b> (YAML files in <code>.github/workflows/</code>) on events such as push, pull_request, schedule or manual dispatch. A workflow has <b>jobs</b> (run on runners: Ubuntu, Windows, macOS, or your own GPU machines) made of <b>steps</b> (shell commands or reusable <b>actions</b> like <code>actions/checkout</code>). Secrets are stored in repository settings and injected as environment variables. Matrix builds test several Python versions at once.</p>
<p><b>GitHub Pages</b> hosts static sites (like this atlas) from a branch or an Actions workflow. Only one deployment workflow should target Pages; two workflows deploying the same site race each other.</p>
<p><b>Rest of the platform:</b> Issues and Projects (planning), Discussions, Releases (tagged versions with binaries), Packages/Container Registry (ghcr.io), Codespaces (cloud dev environments), Dependabot (dependency updates and security alerts), secret scanning and code scanning, Copilot and agent integrations, and the <code>gh</code> CLI / REST API.</p>
<p><b>Portfolio tip:</b> pin 4–6 repositories with clear READMEs (what it does, a screenshot or demo link, how to run, results with numbers), tests and CI badges.</p>`,
    code: { title: "CI for a Python + Rust project", sh: R`
# .github/workflows/ci.yml
name: ci
on:
  push: { branches: [main] }
  pull_request:
jobs:
  python:
    runs-on: ubuntu-latest
    strategy: { matrix: { python: ["3.11", "3.12", "3.13"] } }
    steps:
      - uses: actions/checkout@v4
      - uses: astral-sh/setup-uv@v6
        with: { python-version: "${'$'}{{ matrix.python }}" }
      - run: uv sync --frozen && uv run ruff check . && uv run pytest -q
  rust:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: dtolnay/rust-toolchain@stable
      - run: cargo fmt --check && cargo clippy -- -D warnings && cargo test
` },
    recall: [["Where do workflow files live?", ".github/workflows/*.yml."], ["How are secrets provided to workflows?", "Repository/organisation secrets injected via the secrets context as env vars."], ["Why only one Pages deployment workflow?", "Multiple workflows deploying the same site duplicate work and race."]],
  },
  {
    id: "large-files", title: "Large files, data and model weights",
    lead: "Git is built for text. Models and datasets need different tools.",
    body: `<p>Committing a 2 GB checkpoint bloats every clone forever. Options:</p>
<ul><li><b>Git LFS</b> stores large files outside the repository and keeps small pointer files in Git. Works with GitHub (with storage quotas) and Hugging Face.</li>
<li><b>Hugging Face Hub</b> repositories (Git + LFS/Xet underneath) are the standard home for model weights and datasets, with model cards and versioned revisions.</li>
<li><b>DVC</b> versions data and models in cloud storage (S3, GCS, Azure) while Git tracks small metadata files; pipelines describe how data becomes models.</li>
<li><b>Object storage + manifest:</b> store artefacts in S3/GCS and commit a manifest with paths and checksums.</li></ul>
<p><b>Notebooks:</b> clear large outputs before committing, or use <code>nbstripout</code>; tools like Jupytext pair notebooks with plain <code>.py</code> files for readable diffs.</p>`,
    code: { title: "Git LFS and the Hugging Face Hub", sh: R`
git lfs install
git lfs track "*.safetensors" "*.gguf"
git add .gitattributes model.safetensors && git commit -m "Add model weights via LFS"

# push a fine-tuned adapter to the Hugging Face Hub
uv add huggingface_hub
hf auth login
hf upload your-username/support-lora ./out/adapter .     # creates or updates the model repo
` },
    recall: [["What does Git LFS commit instead of the large file?", "A small pointer file; the content lives in LFS storage."], ["Standard home for open model weights?", "Hugging Face Hub."], ["What does DVC add?", "Versioning of data/models in external storage plus reproducible pipelines, tracked by small Git files."]],
  },
  ],
  cheats: [
    ["Start", "git init · clone · status · add · commit -m · log --oneline --graph"],
    ["Inspect", "diff · diff --staged · show · blame · log -p file"],
    ["Branch", "switch -c · merge · branch -d · rebase main · rebase -i"],
    ["Remote", "fetch · pull --rebase · push -u origin branch · --force-with-lease"],
    ["Undo", "restore · restore --staged · commit --amend · revert · reset · stash · reflog · bisect"],
    ["Rule", "never rebase shared history; rotate leaked secrets first"],
    ["GitHub", "PRs · reviews · branch protection · Actions · Pages · Releases · ghcr · Dependabot"],
    ["Big files", "Git LFS · HF Hub · DVC · .gitignore data and checkpoints"],
  ],
  projects: [["Clean history", "Make 6 messy commits on a branch, then use interactive rebase to turn them into 2 clear ones and open a PR."], ["Contribute", "Fix a documentation issue in an open-source AI library via fork → branch → PR."], ["CI + Pages", "Add tests, a CI workflow and a Pages deployment to one of your projects."]],
  resources: [["Pro Git book (free)", "https://git-scm.com/book/en/v2"], ["Learn Git Branching (interactive)", "https://learngitbranching.js.org/"], ["GitHub Skills", "https://skills.github.com/"], ["Oh Shit, Git!?!", "https://ohshitgit.com/"], ["GitHub Actions docs", "https://docs.github.com/en/actions"]],
});
})();
