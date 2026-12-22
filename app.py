"""
Minimal Flask example demonstrating two reusable features extracted from the
Staff Calendar app:

1. Version banner — logs the deployed commit + branch to the browser console
   with a color-coded environment chip (dev / staging / prod), and shows a thin
   "version bar" on non-prod environments.

2. Auto-reload switching — the browser polls /api/version; when it detects a
   newer deployed commit than the one it loaded with, it prompts the user to
   reload (or reloads silently if the tab is hidden).

Run:
    pip install flask
    python app.py
    open http://localhost:5000

How version is determined:
- On a real deploy (e.g. Azure App Service), a CI step writes version.txt in the
  format "abc1234 (branch_name)". This file is read first.
- Locally, it falls back to reading the short commit hash + current branch
  straight from git.
- To simulate a "new deploy" while the page is open, edit version.txt and save,
  then wait up to 60s (or refresh) — the open page will offer to reload.
"""

import subprocess
from pathlib import Path

from flask import Flask, jsonify, render_template

app = Flask(__name__)

APP_ROOT = Path(__file__).parent
# First chip of the console banner: the repo name, exactly as the repo is named.
APP_NAME = "version-banner-example"


def get_version_info():
    """Return (commit_hash, branch). Reads version.txt first (CI-written on
    deploy), then falls back to live git. Returns (None, None) if unavailable."""
    version_file = APP_ROOT / "version.txt"
    commit = None
    branch = None

    # 1. version.txt — written by CI on deploy. Format: "abc1234 (branch_name)"
    if version_file.exists():
        try:
            content = version_file.read_text().strip().splitlines()[0]
            if " (" in content and content.endswith(")"):
                commit = content.split(" (")[0]
                branch = content.split(" (")[1].rstrip(")")
            else:
                commit = content
        except Exception:
            pass

    # 2. Fall back to live git (local development)
    if not commit:
        try:
            commit = (
                subprocess.check_output(
                    ["git", "rev-parse", "--short", "HEAD"],
                    cwd=str(APP_ROOT),
                    stderr=subprocess.DEVNULL,
                )
                .decode()
                .strip()
            )
        except Exception:
            pass
    if not branch:
        try:
            branch = (
                subprocess.check_output(
                    ["git", "branch", "--show-current"],
                    cwd=str(APP_ROOT),
                    stderr=subprocess.DEVNULL,
                )
                .decode()
                .strip()
            )
        except Exception:
            pass

    return commit, branch


def get_important_note():
    """Return the note of an important deploy, or None. CI marks a deploy important
    by writing a second line "important: <note>" into version.txt."""
    try:
        for line in (APP_ROOT / "version.txt").read_text().splitlines()[1:]:
            if line.lower().startswith("important:"):
                return line.split(":", 1)[1].strip()
    except OSError:
        pass
    return None


# Read ONCE at startup, never per request. The value must describe the code this
# process is actually running: a deploy updates version.txt before the restart
# finishes, and a per-request read would announce the new build while the old
# process is still serving, so the reload lands on the old page.
VERSION_COMMIT, VERSION_BRANCH = get_version_info()
IMPORTANT_NOTE = get_important_note()


@app.context_processor
def inject_version():
    """Make app_name / version_commit / version_branch available to every template."""
    return {"app_name": APP_NAME, "version_commit": VERSION_COMMIT, "version_branch": VERSION_BRANCH}


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/api/version")
def api_version():
    """Client polls this to detect a new deployment."""
    # "important" is the deploy's note (a string, possibly empty) or null: the open
    # page shows a dialog on top of the reload bar for an important deploy.
    return jsonify({"version": VERSION_COMMIT, "important": IMPORTANT_NOTE})


if __name__ == "__main__":
    # extra_files: restart the dev server when version.txt changes, standing in
    # for the restart a real deploy does.
    app.run(host="0.0.0.0", port=5001, debug=True, threaded=True,
            extra_files=[str(APP_ROOT / "version.txt")])
