// FEATURE 2: Auto-reload switching.
// Detects when a new deployment has happened and prompts the user to reload.
// The page records the commit it loaded with (from <body> dataset, set by the
// template), then polls /api/version. When the server reports a different
// commit, the page either reloads silently (if the tab is hidden) or shows a
// "Reload" banner. An important deploy (/api/version "important" is not null)
// also opens a dialog with its note on top of the banner.
(function () {
    let loadedVersion = null;
    let bannerShown = false;

    function init() {
        loadedVersion = document.body.dataset.versionCommit;
        if (!loadedVersion) return; // version unknown — nothing to compare against

        setInterval(checkVersion, 60000); // every 60s
        setTimeout(checkVersion, 2000);    // first check shortly after load
    }

    function checkVersion() {
        if (bannerShown) return;
        fetch('/api/version', { cache: 'no-store' })
            .then(r => r.json())
            .then(data => {
                if (data.version && data.version !== loadedVersion && !bannerShown) {
                    bannerShown = true;
                    console.warn(
                        `[Version Check] New version detected: ${data.version} ` +
                        `(loaded: ${loadedVersion})`
                    );
                    // If the user isn't looking, just reload — they won't lose anything.
                    if (document.hidden) {
                        location.reload();
                        return;
                    }
                    showUpdateBanner();
                    if (data.important !== null && data.important !== undefined) {
                        showImportantDialog(data.important);
                    }
                }
            })
            .catch(() => { /* network blip — try again next interval */ });
    }

    function showUpdateBanner() {
        if (document.getElementById('version-update-banner')) return;
        const banner = document.createElement('div');
        banner.id = 'version-update-banner';
        banner.className = 'version-update-bar';
        banner.innerHTML =
            '<span>A new version of the site is available.</span>' +
            '<button onclick="location.reload()">Reload</button>';
        // Always directly under the top nav, in page flow. Never prepend to a
        // content container: which one exists differs per site.
        const anchor = document.querySelector('[data-version-anchor]') ||
            document.querySelector('nav, header') ||
            document.querySelector('.version-bar');
        if (anchor) {
            anchor.insertAdjacentElement('afterend', banner);
        } else {
            document.body.prepend(banner);
        }
    }

    // Centered dialog for an important deploy. Later closes it and leaves the bar.
    function showImportantDialog(note) {
        const overlay = document.createElement('div');
        overlay.className = 'version-dialog-overlay';
        overlay.innerHTML =
            '<div class="version-dialog" role="dialog" aria-modal="true" aria-labelledby="version-dialog-title">' +
            '<h2 id="version-dialog-title">A new version of the site is available.</h2>' +
            '<p></p>' +
            '<div class="version-dialog-buttons">' +
            '<button type="button" class="version-dialog-later">Later</button>' +
            '<button type="button" class="version-dialog-reload">Reload</button>' +
            '</div></div>';
        const p = overlay.querySelector('p');
        if (note) p.textContent = note;
        else p.remove();

        const returnFocus = document.activeElement;
        const bodyOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        function close() {
            document.removeEventListener('keydown', onKey, true);
            overlay.classList.remove('shown');
            setTimeout(() => {
                overlay.remove();
                document.body.style.overflow = bodyOverflow;
            }, 300);
            if (returnFocus && returnFocus.focus) returnFocus.focus();
        }
        function onKey(e) {
            if (e.key === 'Escape') {
                e.stopPropagation();
                close();
            }
        }
        overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });
        overlay.querySelector('.version-dialog-later').addEventListener('click', close);
        overlay.querySelector('.version-dialog-reload').addEventListener('click', () => location.reload());
        document.addEventListener('keydown', onKey, true);

        document.body.appendChild(overlay);
        overlay.offsetWidth; // start the fade from the hidden state
        overlay.classList.add('shown');
        overlay.querySelector('.version-dialog-reload').focus();
    }

    document.addEventListener('DOMContentLoaded', init);
})();
