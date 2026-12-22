# Version Banner + Auto-Reload Example

Tiny Flask demo of two reusable features:

1. **Console version banner** - logs `<repo name> | <commit> | <branch>` to the
   browser console with an env-color chip (dev = orange, staging = blue,
   prod = purple). A thin version bar also shows on non-`main` builds.
2. **Auto-reload** - the page polls `/api/version`; when a newer commit is
   deployed, a reload bar appears directly under the top nav (or the page
   reloads silently if the tab is hidden).

**Console banner**, colored by branch (dev, staging, main):

<img src="images/console_banner_branches.png" alt="Console banner on dev, staging and main" width="600">

**Version bar** (non-`main` builds only):

![Version bar](images/version_bar.png)

**After a new deploy:**

![Reload bar](images/reload_bar.png)

**After an important deploy**, a dialog with its note also opens on top of the bar:

![Important deploy dialog](images/important_dialog.png)

For ESP32 boards, the same idea lives in
[esp32-ota-template](https://github.com/VisTechProjectsOrg/esp32-ota-template):
a "new firmware" bar on the device's own pages.

## Run

```bash
pip install flask
python app.py    # http://localhost:5001
```

## Try the "new deploy" flow

Edit `version.txt` (e.g. `abc1234 (dev)` → `def5678 (dev)`), save, and within
~60s the open page offers to reload. Add a second line
`important: Invoices now go out at 9 AM.` to see the dialog as well.

## How version is resolved

`get_version_info()` reads `version.txt` (`<short-sha> (<branch>)`, written by CI
on deploy), falling back to live `git` locally.

## Marking a deploy important

Start a line of the deploy's commit message with `important:` and have CI copy it
into `version.txt` after the version line:

```bash
echo "$(git rev-parse --short HEAD) (main)" > version.txt
git log -1 --format=%B | grep -i -m1 '^important:' >> version.txt || true
```

`/api/version` then returns the note as `important` (null for a normal deploy).
