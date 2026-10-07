// FEATURE 2: Auto-reload switching.
// Detects when a new deployment has happened and prompts the user to reload.
// The page records the commit it loaded with (from <body> dataset, set by the
// template), then polls /api/version. When the server reports a different
// commit, the page either reloads silently (if the tab is hidden) or shows a
// "Reload" banner.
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

    document.addEventListener('DOMContentLoaded', init);
})();
