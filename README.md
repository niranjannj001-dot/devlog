# devlog

A minimal terminal journal for developers. Log what you worked on, tag entries, search your history, and export to markdown.

---

## Install

```bash
git clone <this-repo>
cd devlog
npm install
npm link          # makes `devlog` available globally
```

Or run without installing:

```bash
node src/index.js <command>
```

---

## Commands

### `devlog add`

Add a new entry. Opens your `$EDITOR` by default.

```bash
devlog add
devlog add -m "Fixed the login bug"
devlog add -m "Refactored auth module" -t "fix,auth,refactor"
```

Options:
| Flag | Description |
|---|---|
| `-m, --message <text>` | Inline message (skip editor) |
| `-t, --tags <tags>` | Comma-separated tags |

---

### `devlog list` / `devlog ls`

List recent entries. Newest first.

```bash
devlog list
devlog list -n 20
devlog list --tag fix
devlog list --date today
devlog list --date 2026-05-01
devlog list --search "latency"
devlog list --full        # show full body instead of preview
```

Options:
| Flag | Description |
|---|---|
| `-n, --limit <n>` | How many entries to show (default: 10) |
| `-t, --tag <tag>` | Filter by tag |
| `-d, --date <date>` | Filter by date: `today` or `YYYY-MM-DD` |
| `-s, --search <query>` | Full-text search across body and tags |
| `--full` | Show complete entry bodies |

---

### `devlog show <id>`

Show a single entry by its short ID.

```bash
devlog show ba4937
```

IDs are shown in `list` output as `#ba4937` — you only need the first few characters.

---

### `devlog delete <id>` / `devlog rm <id>`

Delete an entry. Prompts for confirmation unless `--yes` is passed.

```bash
devlog rm ba4937
devlog rm ba4937 --yes
```

---

### `devlog tags`

List all tags sorted by usage count with a bar chart.

```bash
devlog tags
```

---

### `devlog export`

Export entries to a markdown file.

```bash
devlog export
devlog export -o weekly-summary.md
devlog export --tag perf --title "Performance work"
devlog export --days 7 -o this-week.md
```

Options:
| Flag | Description |
|---|---|
| `-o, --output <file>` | Output path (default: `devlog-YYYY-MM-DD.md`) |
| `-t, --tag <tag>` | Export only entries with this tag |
| `-d, --days <n>` | Only entries from the last N days |
| `--title <title>` | Title heading in the markdown |

---

### `devlog stats`

Show journal statistics: entry counts, streaks, averages.

```bash
devlog stats
```

---

## Data storage

All entries are stored locally in `~/.devlog/entries.json`. No accounts, no cloud, no telemetry.

To back up your journal:
```bash
cp ~/.devlog/entries.json ~/Dropbox/devlog-backup.json
```

---

## Tips

**Quick entry from a git commit message:**
```bash
git log -1 --pretty=%s | xargs -I{} devlog add -m "{}" -t "commit"
```

**Export this week's work for your standup:**
```bash
devlog export --days 7 -o standup.md
```

**Search across everything:**
```bash
devlog list --search "auth" --full
```
