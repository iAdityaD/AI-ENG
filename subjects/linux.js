/* Subject: Linux and the command line */
(function () {
const R = String.raw;
ATLAS.subject({
  id: "linux", title: "Linux & the command line", icon: "$_", group: "Computing & infrastructure",
  blurb: "The environment every GPU server, container and cloud machine runs: the shell, files and permissions, processes, text tools, SSH, package management, environment variables, scripting and tmux.",
  whyLearn: "Training jobs run on remote Linux GPU machines. Containers are Linux. Debugging a stuck job means reading logs, checking processes and GPU memory over SSH. Fluency here turns hours of confusion into minutes.",
  outcomes: ["Navigate and manipulate files from the shell", "Understand users, permissions and ownership", "Inspect and control processes, memory, disk and GPUs", "Search and transform text with grep, sed, awk, jq and pipes", "Work on remote machines with SSH, scp/rsync and tmux", "Write safe bash scripts and manage environment variables"],
  chapters: [
  {
    id: "shell", title: "The shell, the filesystem and paths",
    lead: "A shell reads commands, runs programs and connects them. The filesystem is one tree starting at /.",
    body: `<p><b>Shell</b> (bash, zsh) is the program that interprets what you type. A <b>terminal</b> is the window it runs in. Commands are programs with arguments and options: <code>ls -la /var/log</code>.</p>
<p><b>Filesystem tree:</b> <code>/</code> root; <code>/home/you</code> (<code>~</code>) your files; <code>/etc</code> configuration; <code>/var/log</code> logs; <code>/tmp</code> temporary; <code>/usr/bin</code> programs; <code>/dev</code> devices (GPUs appear as <code>/dev/nvidia*</code>); <code>/proc</code> live kernel and process information; <code>/mnt</code> and <code>/data</code> often hold attached disks.</p>
<p><b>Paths:</b> absolute (<code>/home/you/data</code>) or relative to the current directory (<code>./data</code>, <code>../models</code>). <b>Globs</b> expand patterns: <code>*.jsonl</code>, <code>ckpt-?.pt</code>.</p>
<p>Everything is a file, including devices and process information, which is why the same text tools work on logs, configs and system state.</p>`,
    code: { title: "Daily navigation and file commands", sh: R`
pwd                          # where am I?
ls -lah                      # long listing, hidden files, human sizes
cd ~/projects/rag && cd -    # go there, then back
mkdir -p data/raw data/clean # create nested directories
cp -r configs configs.bak    # copy a directory
mv old.txt notes/new.txt     # move / rename
rm -i *.tmp                  # remove with confirmation (no recycle bin!)
find . -name "*.py" -mtime -1          # Python files changed in the last day
du -sh * | sort -h           # what uses disk space here
df -h                        # free space on each disk
head -n 5 train.jsonl; tail -f train.log   # first lines; follow a growing log
less big.log                 # page through (q to quit, / to search)
` },
    recall: [["Where are system logs usually?", "/var/log (and journalctl for systemd services)."], ["Absolute vs relative path?", "Absolute starts at /; relative is from the current directory."], ["Command to follow a growing log?", "tail -f file."]],
  },
  {
    id: "permissions", title: "Users, permissions and sudo",
    lead: "Linux is multi-user. Permissions decide who can read, write or run each file.",
    body: `<p><code>ls -l</code> shows <code>-rwxr-x---</code>: type, then read/write/execute for <b>owner</b>, <b>group</b> and <b>others</b>. Numeric form: r=4, w=2, x=1, so 750 = rwx for owner, r-x for group, nothing for others.</p>
<p><code>chmod</code> changes permissions (<code>chmod +x train.sh</code> to make a script executable, <code>chmod 600 ~/.ssh/id_ed25519</code> for private keys). <code>chown</code> changes owner. <code>sudo</code> runs a command as root (administrator); use it only when needed.</p>
<p><b>Why it matters for AI:</b> shared GPU servers with many users; containers that run as root by default (bad practice); mounted datasets that your process cannot read; SSH refusing keys with loose permissions.</p>`,
    code: { title: "Permissions in practice", sh: R`
ls -l run.sh                 # -rw-r--r--  not executable yet
chmod +x run.sh && ./run.sh  # now it runs
chmod 600 ~/.ssh/id_ed25519  # private key: owner read/write only (SSH insists)
chmod -R g+rw /data/shared   # let your group edit shared data
sudo chown -R $USER:$USER /mnt/scratch
id                           # your user, group ids
groups                       # e.g. docker, video (GPU access on some systems)
` },
    recall: [["What does chmod 640 mean?", "Owner rw, group r, others nothing."], ["Why does SSH reject a private key with 644?", "Private keys must not be readable by others; use 600."], ["What does sudo do?", "Runs a command with root (admin) privileges."]],
  },
  {
    id: "processes", title: "Processes, resources and GPUs",
    lead: "Every running program is a process with an id, memory and CPU usage. Know how to find and control them.",
    body: `<p><code>ps aux</code> lists processes; <code>top</code> / <code>htop</code> show live CPU and memory; <code>free -h</code> shows RAM; <code>nvidia-smi</code> shows GPU utilisation, memory and which processes use each GPU (<code>nvtop</code> is a friendlier live view; <code>rocm-smi</code> for AMD).</p>
<p><b>Signals:</b> <code>kill PID</code> sends SIGTERM (polite stop; good programs save state); <code>kill -9</code> sends SIGKILL (immediate, no cleanup); Ctrl-C sends SIGINT. Training scripts should handle SIGTERM to checkpoint before a spot instance is reclaimed.</p>
<p><b>Background and long jobs:</b> append <code>&amp;</code> to run in the background; <code>nohup</code> keeps running after logout; better, run inside <b>tmux</b> (next chapters) or as a systemd service / job scheduler (Slurm on clusters).</p>
<p><b>Out of memory:</b> the kernel's OOM killer terminates processes when RAM runs out (<code>dmesg | grep -i oom</code>); CUDA OOM is a different error inside your program when GPU memory is full.</p>
<p><b>Selecting GPUs:</b> <code>CUDA_VISIBLE_DEVICES=0,1 python train.py</code> restricts which GPUs a process sees.</p>`,
    code: { title: "Debugging a stuck training job", sh: R`
nvidia-smi                                # is the GPU busy? memory full? which PID?
watch -n 1 nvidia-smi                     # refresh every second
ps aux | grep train.py | grep -v grep     # find the process
top -p 12345                              # its CPU / memory live
py-spy dump --pid 12345                   # Python stack trace of a running process (pip install py-spy)
kill 12345                                # ask it to stop (SIGTERM)
kill -9 12345                             # force (last resort)
dmesg -T | grep -i -E "oom|killed"        # did the kernel kill it for RAM?
CUDA_VISIBLE_DEVICES=1 nohup python train.py > train.log 2>&1 &
` },
    recall: [["SIGTERM vs SIGKILL?", "SIGTERM asks to stop (can be handled); SIGKILL stops immediately."], ["Restrict a process to GPU 2?", "CUDA_VISIBLE_DEVICES=2 command."], ["Tool to see a running Python process's stack?", "py-spy dump --pid PID."]],
  },
  {
    id: "text", title: "Pipes and text processing",
    lead: "Small tools connected by pipes can answer surprisingly big questions about logs and data.",
    body: `<p><b>Streams:</b> every process has stdin (0), stdout (1) and stderr (2). <code>|</code> pipes stdout into the next command's stdin; <code>&gt;</code> writes to a file, <code>&gt;&gt;</code> appends, <code>2&gt;&amp;1</code> merges errors into output.</p>
<table class="mini-table"><tbody><tr><td><code>grep</code></td><td>filter lines by pattern (<code>-i</code> ignore case, <code>-r</code> recursive, <code>-c</code> count, <code>-E</code> regex)</td></tr>
<tr><td><code>sort | uniq -c</code></td><td>count occurrences</td></tr><tr><td><code>cut</code>, <code>awk</code></td><td>select and compute on columns</td></tr>
<tr><td><code>sed</code></td><td>find and replace in streams</td></tr><tr><td><code>wc -l</code></td><td>count lines</td></tr>
<tr><td><code>jq</code></td><td>query and transform JSON / JSONL</td></tr><tr><td><code>xargs</code></td><td>turn lines into arguments (parallel with <code>-P</code>)</td></tr>
<tr><td><code>ripgrep (rg)</code>, <code>fd</code></td><td>fast modern grep and find (Rust)</td></tr></tbody></table>`,
    code: { title: "Answer questions about logs and datasets in one line", sh: R`
wc -l train.jsonl                                           # how many examples?
grep -c '"label": "spam"' train.jsonl                       # how many spam?
jq -r '.label' train.jsonl | sort | uniq -c | sort -nr      # label distribution
jq -c 'select(.text | length > 2000)' train.jsonl > long.jsonl   # extract long examples
grep -E "ERROR|Traceback" app.log | tail -20                # recent errors
awk '{print $9}' access.log | sort | uniq -c | sort -nr     # HTTP status code counts
grep "latency_ms" app.log | sed -E 's/.*latency_ms=([0-9]+).*/\1/' | sort -n | awk '{a[NR]=$1} END {print "p50", a[int(NR*0.5)], "p95", a[int(NR*0.95)]}'
rg -n "TODO|FIXME" src/                                     # search code fast
` },
    recall: [["What does 2>&1 do?", "Redirects stderr to wherever stdout goes."], ["Count distinct values in a column?", "sort | uniq -c | sort -nr."], ["Tool for JSON on the command line?", "jq."]],
  },
  {
    id: "remote", title: "SSH, file transfer and tmux",
    lead: "Most GPU work happens on remote machines. Make the connection secure, fast and resilient.",
    body: `<p><b>SSH</b> gives an encrypted shell on another machine. Use <b>key pairs</b> (ed25519): the private key stays on your laptop, the public key goes into the server's <code>~/.ssh/authorized_keys</code>. A <code>~/.ssh/config</code> file saves host aliases, users, keys and jump hosts.</p>
<p><b>Port forwarding</b> lets you open a remote Jupyter, TensorBoard or vLLM server in your local browser: <code>ssh -L 8888:localhost:8888 gpu</code>.</p>
<p><b>Copying:</b> <code>scp</code> for single files, <code>rsync -avP</code> for directories (resumable, only sends changes). For big datasets use object storage (S3/GCS) or Hugging Face downloads directly on the server.</p>
<p><b>tmux</b> keeps sessions alive when your connection drops: start a session, run training, detach (Ctrl-b d), log out, reattach later (<code>tmux attach</code>). Windows and panes let you watch <code>nvidia-smi</code> and logs side by side.</p>
<p>Editors: VS Code / Cursor Remote-SSH work directly on the remote files.</p>`,
    code: { title: "A comfortable remote GPU setup", sh: R`
ssh-keygen -t ed25519 -C "laptop"            # once, on your laptop
ssh-copy-id ubuntu@203.0.113.10              # install the public key on the server

# ~/.ssh/config
# Host gpu
#     HostName 203.0.113.10
#     User ubuntu
#     IdentityFile ~/.ssh/id_ed25519
#     LocalForward 8888 localhost:8888       # Jupyter
#     LocalForward 6006 localhost:6006       # TensorBoard

ssh gpu
tmux new -s train                            # start a named session
python train.py --config configs/base.yaml   # run; detach with Ctrl-b d
tmux attach -t train                         # come back later
rsync -avP ./project/ gpu:~/project/         # sync code
rsync -avP gpu:~/project/out/ ./out/         # fetch results
` },
    recall: [["Which SSH key stays secret?", "The private key, on your own machine."], ["Open a remote port 8888 locally?", "ssh -L 8888:localhost:8888 host."], ["Why run training inside tmux?", "The job and session survive SSH disconnects."]],
  },
  {
    id: "env-scripts", title: "Environment variables, packages and bash scripts",
    lead: "Configure programs through the environment, install software, and automate repetitive work.",
    body: `<p><b>Environment variables</b> are key-value settings inherited by child processes: <code>PATH</code> (where to find programs), <code>HOME</code>, <code>CUDA_VISIBLE_DEVICES</code>, <code>HF_HOME</code> (Hugging Face cache location), API keys like <code>OPENAI_API_KEY</code>. Set for one command (<code>VAR=x cmd</code>), for the session (<code>export VAR=x</code>), or permanently in <code>~/.bashrc</code>. Load secrets from a <code>.env</code> file that is never committed.</p>
<p><b>Packages:</b> <code>apt</code> (Ubuntu/Debian), <code>dnf</code> (Fedora/RHEL), Homebrew (macOS). Language tools install per project (uv for Python, cargo for Rust).</p>
<p><b>Bash scripts</b> automate runs. Start with <code>set -euo pipefail</code> (stop on errors, undefined variables and failures inside pipes), quote variables (<code>"$file"</code>), and use functions. Scripts longer than ~50 lines are usually better in Python.</p>
<p><b>Scheduling:</b> <code>cron</code> for periodic jobs; <b>systemd</b> services for long-running processes that restart on failure.</p>`,
    code: { title: "A safe script that runs a sweep", sh: R`
#!/usr/bin/env bash
set -euo pipefail                      # fail fast
cd "$(dirname "$0")"
source .env                            # API keys etc. (not in git)
export HF_HOME=/data/hf-cache          # big model downloads go to the data disk

LRS=(1e-4 3e-4 1e-3)
for lr in "${'$'}{LRS[@]}"; do
  out="runs/lr_$lr"
  mkdir -p "$out"
  echo "starting lr=$lr"
  uv run python train.py --lr "$lr" --out "$out" > "$out/log.txt" 2>&1 || echo "lr=$lr failed"
done
` },
    recall: [["What does set -euo pipefail do?", "Exit on error, error on unset variables, and fail if any command in a pipe fails."], ["Set a variable for one command only?", "VAR=value command."], ["Where to put a permanent PATH change?", "~/.bashrc (or ~/.zshrc)."]],
  },
  ],
  cheats: [
    ["Navigate", "pwd · ls -lah · cd · find · du -sh · df -h"],
    ["Files", "cp -r · mv · rm -i · mkdir -p · head/tail -f · less"],
    ["Permissions", "rwx = 4/2/1 · chmod 600 key · chmod +x · chown · sudo"],
    ["Processes", "ps aux · htop · kill / kill -9 · nohup · & · dmesg (OOM)"],
    ["GPU", "nvidia-smi · nvtop · CUDA_VISIBLE_DEVICES"],
    ["Text", "| · > · >> · 2>&1 · grep · sort | uniq -c · awk · sed · jq · rg"],
    ["Remote", "ssh keys · ~/.ssh/config · ssh -L · rsync -avP · tmux"],
    ["Scripts", "#!/usr/bin/env bash · set -euo pipefail · quote vars · cron · systemd"],
  ],
  projects: [["Log detective", "Given a web server log, compute status code counts, top endpoints and p95 latency using only shell tools."], ["Remote training rig", "Rent a cloud GPU for an hour: SSH config, tmux, rsync code, run a training script, forward TensorBoard, fetch results."]],
  resources: [["The Missing Semester of Your CS Education (MIT)", "https://missing.csail.mit.edu/"], ["Linux Journey", "https://linuxjourney.com/"], ["The Linux Command Line (free book)", "https://linuxcommand.org/tlcl.php"], ["tmux cheat sheet", "https://tmuxcheatsheet.com/"]],
});
})();
