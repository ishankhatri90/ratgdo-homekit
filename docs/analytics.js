// Counters live on the first release listed; totals add up all of them.
const RELEASE_TAGS = ["v2.2.7-1mb", "v2.2.7-1mb-20261231", "v2.2.5-1mb"];
const RELEASE_DOWNLOAD = `https://github.com/ishankhatri90/ratgdo-homekit/releases/download/${RELEASE_TAGS[0]}/`;

document.addEventListener("click", (event) => {
  const trigger = event.composedPath().find(
    (node) => node instanceof HTMLElement && node.matches("[data-install-counter]"),
  );
  if (!trigger) return;

  const asset = trigger.dataset.installCounter;
  if (!/^[a-z0-9.-]+\.txt$/.test(asset)) return;

  // This request contains no site-assigned identifier, cookie, or page data.
  // GitHub increments the public release-asset download counter.
  fetch(`${RELEASE_DOWNLOAD}${asset}?attempt=${Date.now()}`, {
    mode: "no-cors",
    cache: "no-store",
    keepalive: true,
  }).catch(() => {});
}, { capture: true });

const analyticsRoot = document.querySelector("[data-analytics-dashboard]");

if (analyticsRoot) {
  const number = new Intl.NumberFormat();
  const tracked = {
    "homekit-secplus2": {
      attempt: ["install-homekit-2.2.7-1mb.txt", "install-homekit-2.2.5-1mb.txt", "install-mini-homekit.txt"],
      download: ["ratgdo-homekit-2.2.7-1mb.bin", "ratgdo-homekit-2.2.7-esp8266-1mb.bin", "ratgdo-homekit-2.2.7-mini-1mb.bin", "ratgdo-homekit-2.2.5-esp8266-1mb.bin"],
    },
    "homekit-secplus1": {
      attempt: ["install-homekit-secplus1-1mb.txt"],
      download: ["ratgdo-homekit-2.2.7-1mb-secplus1.bin", "ratgdo-homekit-2.2.7-esp8266-1mb-secplus1.bin", "ratgdo-homekit-2.2.5-esp8266-1mb-secplus1.bin"],
    },
    "homekit-drycontact-enc": {
      attempt: ["install-homekit-drycontact-enc-1mb.txt"],
      download: ["ratgdo-homekit-2.2.7-1mb-drycontact-enc.bin"],
    },
    "homekit-drycontact-limits": {
      attempt: ["install-homekit-drycontact-limits-1mb.txt"],
      download: ["ratgdo-homekit-2.2.7-1mb-drycontact-limits.bin"],
    },
    "esphome-secplus2": {
      attempt: ["install-esphome-secplus2-1mb.txt", "install-mini-esphome-secplusv2.txt"],
      download: ["esphome-ratgdo-v3570-1mb-secplusv2.factory.bin", "esphome-ratgdo-v3570-1mb-secplusv2.ota.bin", "esphome-ratgdo-1mb-secplusv2.factory.bin", "esphome-ratgdo-1mb-secplusv2.ota.bin", "esphome-ratgdo-mini-1mb-secplusv2.factory.bin", "esphome-ratgdo-mini-1mb-secplusv2.ota.bin", "esphome-ratgdo-v25-1mb-secplus2-captive.bin", "esphome-ratgdo-v25-1mb-secplus2.bin"],
    },
    "esphome-secplus1": {
      attempt: ["install-esphome-secplus1-1mb.txt", "install-mini-esphome-secplusv1.txt"],
      download: ["esphome-ratgdo-v3570-1mb-secplusv1.factory.bin", "esphome-ratgdo-v3570-1mb-secplusv1.ota.bin", "esphome-ratgdo-1mb-secplusv1.factory.bin", "esphome-ratgdo-1mb-secplusv1.ota.bin", "esphome-ratgdo-mini-1mb-secplusv1.factory.bin", "esphome-ratgdo-mini-1mb-secplusv1.ota.bin", "esphome-ratgdo-v25-1mb-secplus1-captive.bin", "esphome-ratgdo-v25-1mb-secplus1.bin"],
    },
    "esphome-drycontact-enc": {
      attempt: ["install-esphome-drycontact-enc-1mb.txt", "install-mini-esphome-drycontact-enc.txt"],
      download: ["esphome-ratgdo-v3570-1mb-drycontact_enc.factory.bin", "esphome-ratgdo-v3570-1mb-drycontact_enc.ota.bin", "esphome-ratgdo-1mb-drycontact_enc.factory.bin", "esphome-ratgdo-1mb-drycontact_enc.ota.bin", "esphome-ratgdo-mini-1mb-drycontact_enc.factory.bin", "esphome-ratgdo-mini-1mb-drycontact_enc.ota.bin"],
    },
    "esphome-drycontact-limits": {
      attempt: ["install-esphome-drycontact-limits-1mb.txt", "install-mini-esphome-drycontact-limits.txt"],
      download: ["esphome-ratgdo-v3570-1mb-drycontact_limits.factory.bin", "esphome-ratgdo-v3570-1mb-drycontact_limits.ota.bin", "esphome-ratgdo-1mb-drycontact_limits.factory.bin", "esphome-ratgdo-1mb-drycontact_limits.ota.bin", "esphome-ratgdo-mini-1mb-drycontact_limits.factory.bin", "esphome-ratgdo-mini-1mb-drycontact_limits.ota.bin"],
    },
  };

  Promise.all(RELEASE_TAGS.map((tag) =>
    fetch(`https://api.github.com/repos/ishankhatri90/ratgdo-homekit/releases/tags/${tag}`, { headers: { Accept: "application/vnd.github+json" } })
      .then((response) => {
        if (!response.ok) throw new Error(`GitHub API returned ${response.status}`);
        return response.json();
      })))
    .then((releases) => {
      const counts = new Map();
      for (const asset of releases.flatMap((release) => release.assets)) {
        counts.set(asset.name, (counts.get(asset.name) ?? 0) + asset.download_count);
      }
      let attemptTotal = 0;
      let downloadTotal = 0;

      for (const [key, assets] of Object.entries(tracked)) {
        const attempts = [].concat(assets.attempt).reduce((sum, name) => sum + (counts.get(name) ?? 0), 0);
        const downloads = [].concat(assets.download).reduce((sum, name) => sum + (counts.get(name) ?? 0), 0);
        attemptTotal += attempts;
        downloadTotal += downloads;
        document.querySelector(`[data-count="${key}-attempts"]`).textContent = number.format(attempts);
        document.querySelector(`[data-count="${key}-downloads"]`).textContent = number.format(downloads);
      }

      document.querySelector('[data-count="total-attempts"]').textContent = number.format(attemptTotal);
      document.querySelector('[data-count="total-downloads"]').textContent = number.format(downloadTotal);
      document.querySelector("[data-analytics-updated]").textContent = `Live GitHub totals · refreshed ${new Date().toLocaleString()}`;
      analyticsRoot.dataset.state = "ready";
    })
    .catch((error) => {
      document.querySelector("[data-analytics-updated]").textContent = `Counts unavailable: ${error.message}`;
      analyticsRoot.dataset.state = "error";
    });
}
