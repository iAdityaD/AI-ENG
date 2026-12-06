/* Git and Linux, deeper concept chapters (Milestone 5). Command outputs were captured from real sessions. */
(function () {
const R = String.raw;
const D = window.D;
const mk = (subjId) => {
  const s = ATLAS.subj(subjId);
  return (afterId, ch) => {
    const i = afterId ? s.chapters.findIndex((c) => c.id === afterId) + 1 : 0;
    s.chapters.splice(i, 0, ch);
  };
};
const insertG = mk("git");
const insertL = mk("linux");
const sh = (code, title) => ({ title: title || "Terminal", sh: code });

insertG(null, {
  id: "git-start", title: "Start here: your first repository, step by step",
  lead: "Install and configure Git, create a repository, and make your first commits while watching what each command does.",
  sections: [
    { t: "What Git is for", body: `<p><b>Git</b> is a version control system: it records snapshots of a project over time so you can see what changed, when and why, go back to any earlier state, work on several ideas in parallel (branches) and combine work from many people. <b>GitHub</b> is a hosting service for Git repositories that adds pull requests, code review, issues, Actions (CI/CD) and Pages. Every AI project, from a notebook experiment to a production service, should live in a Git repository.</p>` },
    { t: "One-time setup", body: `<p>Tell Git who you are (this goes into every commit), choose the default branch name and an editor. Then authenticate to GitHub with the <code>gh</code> CLI or an SSH key.</p>`, code: sh(R`
git --version
git config --global user.name "Your Name"
git config --global user.email "you@example.com"
git config --global init.defaultBranch main
git config --global core.editor "code --wait"     # or nano, vim
git config --list --show-origin                   # see where each setting comes from

gh auth login                                     # GitHub login (HTTPS or SSH)
ssh-keygen -t ed25519 -C "you@example.com"        # or create an SSH key and add the .pub to GitHub`) },
    { t: "Create a repository and check its status", body: `<p><code>git init</code> creates a hidden <code>.git</code> folder that stores all history. <code>git status</code> is the command you will run most: it tells you which files are new (untracked <code>??</code>), staged (<code>A</code>, <code>M</code> in the first column) or modified but unstaged (<code>M</code> in the second column).</p>`, code: sh(R`
$ git init -b main rag-demo && cd rag-demo
$ echo "# RAG demo" > README.md
$ git status --short
?? README.md
$ git add README.md
$ git status --short
A  README.md
$ git commit -m "Add README"
$ git log --oneline
4a8206c Add README`) },
    { t: "The everyday loop: edit, diff, add, commit", body: `<p>Change files, review the change with <code>git diff</code>, stage exactly what belongs together with <code>git add</code>, and commit with a message that explains <i>why</i>. Small, focused commits make history readable and make mistakes easy to undo. A <code>.gitignore</code> file lists files Git must never track: secrets (<code>.env</code>), caches, virtual environments, large data and model files.</p>`,
      diagram: D.cycle(["edit files", "git diff", "git add", "git commit"], "loop", { label: "commit loop" }), caption: "The loop you repeat dozens of times a day.", code: sh(R`
$ echo "print('hello')" > app.py
$ printf ".env\n__pycache__/\n" > .gitignore
$ echo "OPENAI_KEY=secret" > .env            # ignored: never shows up
$ git status --short
?? .gitignore
?? app.py
$ git add . && git commit -m "Add app and gitignore"
$ echo "print('hello, world')" > app.py
$ git diff
diff --git a/app.py b/app.py
index b376c99..b2204a3 100644
--- a/app.py
+++ b/app.py
@@ -1 +1 @@
-print('hello')
+print('hello, world')
$ git commit -am "Greet the world"
$ git log --oneline
d9f3e11 Greet the world
548ae34 Add app and gitignore
4a8206c Add README`), tip: "Write commit messages in the imperative, as if completing 'This commit will…': 'Add retry to embedding client', not 'added stuff'." },
    { t: "Connect to GitHub and push", code: sh(R`
gh repo create rag-demo --private --source=. --remote=origin --push
# or, with an empty repo already created on github.com:
git remote add origin git@github.com:you/rag-demo.git
git push -u origin main          # -u: remember origin/main as the upstream
git pull                         # later: fetch + integrate others' commits`) },
  ],
  recall: [["Command you run most often?", "git status."], ["What does ?? mean in git status --short?", "Untracked file."], ["What goes in .gitignore?", "Secrets, caches, venvs, large data and model files."], ["Flag that stages tracked modified files while committing?", "git commit -a (-am with a message)."]],
});

insertG("model", {
  id: "git-internals", title: "Git internals: objects, trees, refs and HEAD",
  lead: "Look inside .git to see that a commit is just a small text object pointing at a tree of file snapshots, and a branch is just a file holding a commit id.",
  sections: [
    { t: "Four object types, addressed by hash", body: `<p>Git is a <b>content-addressed store</b>: every object is saved under the SHA-1 (or SHA-256) hash of its contents. <b>Blobs</b> hold file contents, <b>trees</b> list file names, modes and the blobs or sub-trees they point to, <b>commits</b> point to one tree (the full snapshot) plus parent commits, author, date and message, and <b>tags</b> name a commit. Identical files are stored once; changing one file creates one new blob and new trees on the path to it, and everything else is shared.</p>`,
      diagram: D.flow([{ t: "commit d9f3e11", s: "message, author, parent", c: "acc" }, { t: "tree 32df5ed", s: "file list", c: "vio" }, { t: "blobs", s: ".gitignore, README.md, app.py", c: "alt" }]), caption: "A commit points to a tree; the tree points to blobs (file contents).", code: sh(R`
$ git cat-file -p HEAD
tree 32df5edc0573f23b3ef90f80207f250850454f1b
parent 548ae346493918f18fd55eef18ac4d3b8774de62
author Ada <ada@example.com> 1796119200 +0000
committer Ada <ada@example.com> 1796119200 +0000

Greet the world
$ git cat-file -p 'HEAD^{tree}'
100644 blob d50a09fc9169b4517adb37c586c510db9cd4cf8b	.gitignore
100644 blob e40e4651cf9a6c516258eaed34e40ebecebc8c63	README.md
100644 blob b2204a3d4efe86db540fb6e0d6a9c08d2dc42190	app.py
$ git cat-file -p HEAD:app.py
print('hello, world')`) },
    { t: "Refs, branches and HEAD", body: `<p>A <b>branch</b> is a file under <code>.git/refs/heads/</code> containing a commit id; committing moves it forward. <b>HEAD</b> says which branch you are on (<code>ref: refs/heads/main</code>), or holds a commit id directly in "detached HEAD" state. Remote-tracking branches (<code>origin/main</code>) record where the remote's branches were at your last fetch. Because branches are tiny files, creating one is instant.</p>`, code: sh(R`
$ cat .git/HEAD
ref: refs/heads/main
$ cat .git/refs/heads/main
d9f3e115baf0f62d6c7c79d6cec1d92c431b866b
$ ls .git
COMMIT_EDITMSG  HEAD  branches  config  description  hooks  index  info  logs  objects  refs`) },
    { t: "The index and the reflog", body: `<p>The <b>index</b> (<code>.git/index</code>) is the staging area: the tree that your next commit will record. The <b>reflog</b> records every position HEAD and each branch have pointed to, locally, for about 90 days. It is your safety net: after a bad reset or rebase, <code>git reflog</code> shows the commit you lost and <code>git reset --hard HEAD@{2}</code> (or a new branch at that id) brings it back.</p>`, code: sh(R`
git reflog                       # every move of HEAD, newest first
git branch rescue HEAD@{3}       # recover a lost commit onto a new branch
git fsck --lost-found            # find dangling commits as a last resort`) },
  ],
  recall: [["Four Git object types?", "Blob, tree, commit, tag."], ["What is a branch physically?", "A file holding a commit id."], ["What does a commit point to?", "One tree (the snapshot) and its parent commit(s)."], ["Tool to recover 'lost' commits?", "git reflog."]],
});

insertG("branching", {
  id: "git-conflicts", title: "Merges and conflicts, worked through",
  lead: "What a merge commit is, why conflicts happen, and how to resolve one calmly, with the exact output Git shows.",
  sections: [
    { t: "A merge with two lines of history", body: `<p>When main and a feature branch have both moved on, <code>git merge feature</code> creates a <b>merge commit</b> with two parents that combines both snapshots. If only the feature branch moved, Git simply moves main forward (<b>fast-forward</b>).</p>`, code: sh(R`
$ git switch -c feature/chunking
$ echo "def chunk(t): return [t]" > chunk.py && git add chunk.py && git commit -m "Add chunker"
$ git switch main
$ echo "# RAG demo (v2)" > README.md && git commit -am "Update README"
$ git merge feature/chunking
$ git log --oneline --graph --all
*   73bbdad Merge branch 'feature/chunking'
|\
| * a7dd5a7 Add chunker
* | edef1a9 Update README
|/
* d9f3e11 Greet the world
* 548ae34 Add app and gitignore
* 4a8206c Add README`) },
    { t: "A conflict and how to resolve it", body: `<p>A <b>conflict</b> happens when both sides changed the same lines. Git stops, writes both versions into the file between markers, and waits. Resolve by editing the file to the correct final content (keep one side, the other, or combine), remove the markers, <code>git add</code> the file and <code>git commit</code>. <code>git merge --abort</code> returns to the state before the merge. Editors (VS Code's merge editor) show the three versions side by side.</p>`,
      diagram: D.flow([{ t: "git merge", s: "CONFLICT", c: "hi" }, { t: "edit file", s: "remove markers", c: "acc" }, { t: "git add file", c: "vio" }, { t: "git commit", s: "merge done", c: "alt" }]), caption: "Resolve, stage, commit.", code: sh(R`
$ git merge conflict
Auto-merging app.py
CONFLICT (content): Merge conflict in app.py
Automatic merge failed; fix conflicts and then commit the result.
$ git status --short
UU app.py
$ cat app.py
<<<<<<< HEAD
print('hi from main')
=======
print('hi from branch')
>>>>>>> conflict
$ echo "print('hi from main and branch')" > app.py    # the resolved content
$ git add app.py && git commit --no-edit`) },
    { t: "Avoiding painful conflicts", body: `<ul><li>Keep branches short-lived and merge or rebase on main often.</li><li>Make small, focused pull requests.</li><li>Agree on formatting (ruff, prettier) so whitespace changes do not collide.</li><li>Do not commit generated files (notebook outputs, lockfile churn from different tools); use <code>nbstripout</code> for notebooks.</li></ul>` },
  ],
  recall: [["When does Git fast-forward?", "When the target branch has no new commits of its own."], ["Markers in a conflicted file?", "<<<<<<< HEAD, =======, >>>>>>> branch."], ["Steps to finish a conflicted merge?", "Edit, git add, git commit."], ["Cancel a merge in progress?", "git merge --abort."]],
});

insertG("undo", {
  id: "git-power", title: "Power tools: stash, bisect, tags, hooks and worktrees",
  lead: "The commands that save hours: park work, find the commit that broke something, mark releases, run checks automatically and work on two branches at once.",
  sections: [
    { t: "stash: park unfinished work", code: sh(R`
git stash push -m "wip: new prompt"      # save and clean the working tree
git switch hotfix && ...                 # do something else
git switch - && git stash pop            # come back and restore
git stash list`) },
    { t: "bisect: binary-search for the breaking commit", body: `<p>When something worked last week and fails now, <code>git bisect</code> checks out the midpoint commit; you mark it good or bad; it halves the range each time. 1,000 commits take about 10 steps. With a test script it runs automatically.</p>`, code: sh(R`
git bisect start
git bisect bad HEAD
git bisect good v1.4.0
git bisect run pytest tests/test_eval.py -q     # exit code decides good/bad
git bisect reset`) },
    { t: "Tags and releases", code: sh(R`
git tag -a v1.0.0 -m "First release"     # annotated tag on HEAD
git push origin v1.0.0
gh release create v1.0.0 --generate-notes
git describe --tags                      # e.g. v1.0.0-3-g1a2b3c4 (3 commits after the tag)`) },
    { t: "Hooks and pre-commit", body: `<p>Git runs scripts in <code>.git/hooks</code> at events such as pre-commit and pre-push. The <b>pre-commit</b> framework manages them from a versioned <code>.pre-commit-config.yaml</code>: format with ruff, block large files, scan for secrets, strip notebook outputs, before a commit is created.</p>`, code: sh(R`
# .pre-commit-config.yaml
repos:
  - repo: https://github.com/astral-sh/ruff-pre-commit
    rev: v0.8.0
    hooks: [{id: ruff, args: [--fix]}, {id: ruff-format}]
  - repo: https://github.com/pre-commit/pre-commit-hooks
    rev: v5.0.0
    hooks: [{id: check-added-large-files, args: [--maxkb=1000]}, {id: detect-private-key}]

uv add --dev pre-commit && uv run pre-commit install`, "Config and setup") },
    { t: "worktrees: two branches checked out at once", body: `<p><code>git worktree</code> checks out another branch into a separate folder that shares the same repository, so you can run a long training job on one branch while editing another, or let several coding agents work in parallel without clobbering each other.</p>`, code: sh(R`
git worktree add ../rag-demo-eval feature/eval
git worktree list
git worktree remove ../rag-demo-eval`) },
  ],
  recall: [["Save uncommitted work temporarily?", "git stash."], ["Find the commit that introduced a bug?", "git bisect (optionally bisect run)."], ["Framework to manage Git hooks?", "pre-commit."], ["Two branches checked out at once?", "git worktree."]],
});

insertL(null, {
  id: "linux-start", title: "Start here: your first terminal session",
  lead: "What the shell is, how commands are structured, and the twenty commands that cover most daily work, with real output.",
  sections: [
    { t: "Terminal, shell and command structure", body: `<p>The <b>terminal</b> is the window; the <b>shell</b> (bash, zsh) is the program reading your commands. Servers, containers, GPUs in the cloud and CI runners are all controlled this way. A command line is <code>program options arguments</code>: <code>ls -l data/</code> runs <code>ls</code> with the option <code>-l</code> (long format) on the argument <code>data/</code>. Short options use one dash and can combine (<code>-la</code>); long options use two (<code>--all</code>). <code>man ls</code> or <code>ls --help</code> shows the manual; Tab completes names; ↑ recalls history; Ctrl-C stops a running command.</p>` },
    { t: "Moving around and looking at files", code: sh(R`
pwd                      # print working directory
ls -la                   # list all files, long format (permissions, size, date)
cd project/src           # change directory (relative path)
cd ..                    # up one level;  cd ~  home;  cd -  previous dir
mkdir -p data/raw        # make directories (with parents)
touch notes.md           # create an empty file
cp a.txt b.txt           # copy;  cp -r dir1 dir2  for directories
mv old.txt new.txt       # move or rename
rm file.txt              # delete (no recycle bin!);  rm -r dir  for directories
cat file.txt             # print a file;  less big.log  to scroll (q quits)
head -n 5 data.csv; tail -n 20 app.log; tail -f app.log   # start, end, follow live
wc -l data.csv           # count lines`) },
    { t: "Real session: exploring a project", code: sh(R`
$ find . -name "*.py"
./src/load.py
./src/main.py
$ grep -rn "TODO" src/
src/load.py:3:# TODO: add caching
src/main.py:2:# TODO: handle errors
$ ls -l src
-rw-r--r-- 41 load.py
-rw-r--r-- 51 main.py
$ chmod u+x src/main.py && ls -l src/main.py
-rwxr--r-- src/main.py`), warn: "rm -rf deletes recursively without asking. Double-check the path, never run it with a variable that might be empty (rm -rf $DIR/ can become rm -rf /), and prefer moving to a trash folder for important data." },
    { t: "Redirection and pipes in one minute", body: `<p><code>&gt;</code> writes a command's output to a file (overwriting), <code>&gt;&gt;</code> appends, <code>&lt;</code> reads input from a file, <code>2&gt;</code> redirects errors, and <code>|</code> pipes one command's output into the next. Small tools chained with pipes answer surprisingly complex questions about data and logs.</p>`, code: sh(R`
$ cut -d, -f2 data/train.csv | tail -n +2 | sort | uniq -c     # label counts in a CSV
      2 ham
      3 spam
$ grep ERROR logs/app.log | wc -l
2
$ python train.py > train.log 2>&1 &      # run in background, stdout+stderr to a file`) },
  ],
  recall: [["Show the current directory?", "pwd."], ["List all files with details?", "ls -la."], ["Follow a log file live?", "tail -f file."], ["Append output to a file?", ">>."], ["Send stdout and stderr to one file?", "> file 2>&1."]],
});

insertL("text", {
  id: "linux-data", title: "Command-line data wrangling: grep, awk, sed, find and archives",
  lead: "Answer questions about logs and datasets in seconds without writing a script, with real outputs.",
  sections: [
    { t: "grep: search text", body: `<p><code>grep PATTERN files</code> prints matching lines. Useful options: <code>-r</code> recursive, <code>-n</code> line numbers, <code>-i</code> ignore case, <code>-v</code> invert, <code>-c</code> count, <code>-E</code> extended regex, <code>-l</code> only file names, <code>-o</code> only the match. <b>ripgrep</b> (<code>rg</code>) is a much faster modern alternative that respects .gitignore.</p>`, code: sh(R`
grep -rn "api_key" --include="*.py" .      # find hard-coded keys (then remove them!)
grep -v "^#" config.ini                     # drop comment lines
grep -oE "[0-9]+ms" logs/app.log | sort -n | tail -1`) },
    { t: "awk: columns and quick statistics", body: `<p><code>awk</code> splits each line into fields <code>$1, $2, …</code> (<code>$NF</code> is the last) and runs a small program per line, with <code>BEGIN</code> and <code>END</code> blocks for setup and summaries. Use <code>-F,</code> for CSV.</p>`, code: sh(R`
$ awk '{print $3}' logs/app.log | sort | uniq -c | sort -rn     # count log levels
      2 INFO
      2 ERROR
      1 WARN
$ awk '{gsub("ms","",$NF); s+=$NF; n++} END {print s/n " ms average"}' logs/app.log
1423 ms average
$ awk -F, 'NR > 1 && $2 == "spam" {n++} END {print n}' data/train.csv
3`) },
    { t: "sed: stream editing", code: sh(R`
$ sed 's/ERROR/E!/' logs/app.log | head -2
2026-12-01 10:00:01 INFO request ok 120ms
2026-12-01 10:00:02 E! timeout 3000ms
sed -i 's/gpt-old/new-model/g' configs/*.yaml     # in-place replace across files (back up first)
sed -n '100,120p' big.log                          # print only lines 100-120`) },
    { t: "find, xargs, disk usage and archives", code: sh(R`
find . -name "*.ckpt" -size +1G -mtime +30         # big checkpoints older than 30 days
find . -name "__pycache__" -type d -prune -exec rm -rf {} +
find data -name "*.json" | xargs -P 8 -n 100 python validate.py   # 8 parallel workers
du -sh * | sort -h                                 # which folders are big?
df -h                                              # free space per disk
$ tar czf project.tgz data src && tar tzf project.tgz
data/
data/train.csv
src/
src/load.py
src/main.py
tar xzf project.tgz -C /tmp/restore                # extract
zip -r out.zip results/ && unzip -l out.zip`) },
    { t: "jq: JSON on the command line", body: `<p>APIs and JSONL datasets are JSON; <code>jq</code> filters and reshapes it.</p>`, code: sh(R`
curl -s https://api.github.com/repos/pytorch/pytorch | jq '{stars: .stargazers_count, lang: .language}'
jq -c 'select(.label == "spam") | {id, text}' data.jsonl | head
jq -s 'length' data.jsonl                          # count records`) },
  ],
  recall: [["Last field in awk?", "$NF."], ["Recursive search with line numbers?", "grep -rn PATTERN dir."], ["In-place replace in files?", "sed -i 's/old/new/g' files."], ["Folder sizes, sorted?", "du -sh * | sort -h."], ["Tool for JSON on the command line?", "jq."]],
});

insertL("processes", {
  id: "linux-services", title: "Services, logs and scheduling: systemd, journalctl and cron",
  lead: "Keep a model server running after you log out, read its logs, restart it on failure and run jobs on a schedule.",
  sections: [
    { t: "systemd services", body: `<p>On most Linux servers, <b>systemd</b> starts and supervises long-running programs (services). A small unit file says what to run, as which user, with which environment, and to restart on failure. Then <code>systemctl</code> controls it. Use this (or Docker/Kubernetes) instead of leaving a server running inside an SSH session.</p>`, code: sh(R`
# /etc/systemd/system/rag-api.service
[Unit]
Description=RAG API
After=network-online.target

[Service]
User=app
WorkingDirectory=/srv/rag-api
EnvironmentFile=/srv/rag-api/.env
ExecStart=/srv/rag-api/.venv/bin/uvicorn app:app --host 0.0.0.0 --port 8000 --workers 2
Restart=on-failure
RestartSec=5

[Install]
WantedBy=multi-user.target`, "Unit file") },
    { t: "Controlling services and reading logs", code: sh(R`
sudo systemctl daemon-reload              # after editing unit files
sudo systemctl enable --now rag-api       # start now and at every boot
systemctl status rag-api                  # running? recent log lines
sudo systemctl restart rag-api
journalctl -u rag-api -f                  # follow this service's logs
journalctl -u rag-api --since "1 hour ago" -p err   # only errors from the last hour`) },
    { t: "Scheduling with cron and systemd timers", body: `<p><b>cron</b> runs commands on a schedule written as five fields: minute, hour, day of month, month, day of week. Edit your schedule with <code>crontab -e</code>. Always use absolute paths and redirect output to a log, because cron runs with a minimal environment. systemd timers are the modern alternative with logging built in.</p>`,
      diagram: D.flow([{ t: "minute", s: "0-59" }, { t: "hour", s: "0-23" }, { t: "day of month", s: "1-31" }, { t: "month", s: "1-12" }, { t: "day of week", s: "0-6 (Sun=0)" }]), caption: "Cron's five fields, left to right.", code: sh(R`
# m  h  dom mon dow  command
30   2   *   *   *   /srv/rag-api/.venv/bin/python /srv/rag-api/reindex.py >> /var/log/reindex.log 2>&1   # 02:30 daily
*/15 *   *   *   *   /usr/local/bin/check_gpu.sh                                                         # every 15 min
0    9   *   *   1   /srv/reports/weekly_eval.sh                                                         # Mondays 09:00`, "crontab -e") },
  ],
  recall: [["Start a service now and at boot?", "systemctl enable --now NAME."], ["Follow a service's logs?", "journalctl -u NAME -f."], ["Cron field order?", "minute hour day-of-month month day-of-week."], ["Why absolute paths in cron?", "Cron runs with a minimal environment and PATH."]],
});
})();
