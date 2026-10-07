# Version Banner + Auto-Reload Example

Tiny Flask demo of two reusable features:

1. **Console version banner** - logs `<repo name> | <commit> | <branch>` to the
   browser console with an env-color chip (dev = orange, staging = blue,
   prod = purple). A thin version bar also shows on non-`main` builds.
2. **Auto-reload** - the page polls `/api/version`; when a newer commit is
   deployed, a reload bar appears directly under the top nav (or the page
   reloads silently if the tab is hidden).

## Run

```bash
pip install flask
python app.py    # http://localhost:5001
```

## Try the "new deploy" flow

Edit `version.txt` (e.g. `abc1234 (dev)` → `def5678 (dev)`), save, and within
~60s the open page offers to reload.

## How version is resolved

`get_version_info()` reads `version.txt` (`<short-sha> (<branch>)`, written by CI
on deploy), falling back to live `git` locally.
