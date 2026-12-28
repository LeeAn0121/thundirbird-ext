/**
 * Background entry point.
 *
 * - Answers the compose script with the rendered template for new mails and replies.
 * - Polls every open compose tab and sends the "To" recipient names to the
 *   compose script. Thunderbird has no "recipients changed" event, so polling is used.
 */

const POLL_INTERVAL_MS = 1000;
const NAME_SEPARATOR = ", ";
const TEMPLATE_COMPOSE_TYPES = ["new", "reply"];

/** Compose tab id -> last name text that the compose script accepted. */
const deliveredNames = new Map();

let isSyncRunning = false;

/**
 * Escapes text for use inside HTML.
 *
 * @param {string} text - Plain text.
 * @returns {string} The HTML-escaped text.
 */
function escapeHtml(text) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Builds the template HTML for one compose tab.
 *
 * @param {number} tabId - The compose tab id.
 * @returns {Promise<string|null>} The rendered HTML, or null if no template applies.
 *
 * Returns null if the template is turned off, the mail is plain text, or the
 * compose type is not "new" or "reply". `{{수신}}` becomes an empty
 * `span.recipient-fill-name`, which the polling fills later.
 */
async function renderTemplateFor(tabId) {
  const settings = await loadTemplateSettings();

  if (!settings.isTemplateEnabled || !settings.template.trim()) {
    return null;
  }

  const details = await messenger.compose.getComposeDetails(tabId);

  if (details.isPlainText || !TEMPLATE_COMPOSE_TYPES.includes(details.type)) {
    return null;
  }

  const identity = details.identityId
    ? await messenger.identities.get(details.identityId)
    : null;

  const values = {
    발신: identity?.name ?? "",
    회사: identity?.organization ?? "",
    이메일: identity?.email ?? "",
  };

  return settings.template
    .replace(/\{\{\s*수신\s*\}\}/g, '<span class="recipient-fill-name"></span>')
    .replace(/\{\{\s*(발신|회사|이메일)\s*\}\}/g, (_, key) => escapeHtml(values[key]));
}

/**
 * Sends the current recipient names of one compose tab to its compose script.
 *
 * @param {number} tabId - The compose tab id.
 * @returns {Promise<void>}
 *
 * The send is skipped if the compose script already accepted the same text.
 * If the compose script is not ready or has no target yet, the next poll retries.
 */
async function syncComposeTab(tabId) {
  const details = await messenger.compose.getComposeDetails(tabId);
  const names = await Promise.all(details.to.map(resolveRecipientName));
  const nameText = names.filter(Boolean).join(NAME_SEPARATOR);

  if (deliveredNames.get(tabId) === nameText) {
    return;
  }

  const isAccepted = await messenger.tabs.sendMessage(tabId, {
    type: "fill-recipient",
    name: nameText,
  });

  if (isAccepted) {
    deliveredNames.set(tabId, nameText);
  }
}

/**
 * Syncs all open compose tabs. Skips the run if the previous run is active.
 *
 * @returns {Promise<void>}
 */
async function syncAllComposeTabs() {
  if (isSyncRunning) {
    return;
  }

  isSyncRunning = true;

  try {
    const composeTabs = await messenger.tabs.query({ type: "messageCompose" });

    for (const tab of composeTabs) {
      await syncComposeTab(tab.id).catch(() => {});
    }
  } finally {
    isSyncRunning = false;
  }
}

// Registration

messenger.composeScripts.register({
  js: [{ file: "compose/fill-recipient.js" }],
});

messenger.runtime.onMessage.addListener((message, sender) => {
  if (message?.type !== "request-template" || !sender.tab) {
    return undefined;
  }

  return renderTemplateFor(sender.tab.id);
});

messenger.tabs.onRemoved.addListener((tabId) => deliveredNames.delete(tabId));

messenger.compose.onBeforeSend.addListener(async (tab) => {
  deliveredNames.delete(tab.id);

  await syncComposeTab(tab.id).catch(() => {});
});

setInterval(syncAllComposeTabs, POLL_INTERVAL_MS);
