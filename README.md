# Version Banner + Auto-Reload Example

A minimal, self-contained Flask app demonstrating two reusable features pulled
out of the Staff Calendar project.

## Run

```bash
pip install flask
python app.py
# open http://localhost:5000
```

## What it shows

### 1. Version banner (commit id in console)
- Open the browser console (F12). You'll see a color-coded chip:
  `App | <commit> | <branch>`
- The environment color switches by branch: **dev = orange**, **staging = blue**,
  **prod/main = purple**.
- On any non-`main` branch, a thin grey "version bar" also shows at the top of
  the page so testers know which build they're on.

### 2. Auto-reload switching
- The page records the commit it loaded with, then polls `/api/version` every
  60s (first check 2s after load).
- When the server reports a **different** commit (i.e. a new deploy happened),
  the page either reloads silently (if the tab is hidden) or shows a blue
  "A new version is available — Reload" banner.

## Try the "new deploy" flow
1. Load the page.
2. Edit `version.txt` → change `abc1234 (dev)` to e.g. `def5678 (dev)`, save.
3. Within ~60s (or refresh once to reset the timer), the open page shows the
   reload prompt.

## How version is resolved (`get_version_info` in `app.py`)
1. Reads `version.txt` if present. Format: `<short-sha> (<branch>)`. In real
   deploys a CI step writes this (e.g. GitHub Actions on Azure App Service).
2. Falls back to live `git` (`git rev-parse --short HEAD` + `git branch
   --show-current`) for local development.

## Wiring summary (where each piece lives)
| Piece | File |
|---|---|
| `get_version_info()` + `inject_version` context processor | `app.py` |
| `/api/version` endpoint | `app.py` |
| Console banner + version-bar + body dataset | `templates/index.html` |
| Poll + reload-prompt logic | `static/version-check.js` |
| Bar styling | `static/style.css` |
| Example CI-written version file | `version.txt` |

## CI step that writes version.txt (reference)
In the real project, a GitHub Actions step writes the file before deploying:

```yaml
- name: Write version info
  run: |
    SHORT_SHA=$(echo "${{ github.sha }}" | cut -c1-7)
    echo "$SHORT_SHA (${{ github.ref_name }})" > version.txt
```
