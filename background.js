/**
 * Background script.
 *
 * Polls every open compose tab, resolves the "To" recipients to address book
 * names, and sends the joined names to the compose script, which writes them
 * into the "수신 :" line of the mail template.
 *
 * Thunderbird has no "recipients changed" event, so polling is used.
 */

const POLL_INTERVAL_MS = 1000;
const NAME_SEPARATOR = ", ";

/** Email (lower case) -> contact name. Empty string means "no contact". */
const contactNameCache = new Map();

/** Compose tab id -> last name text that the compose script accepted. */
const deliveredNames = new Map();

let isSyncRunning = false;

/**
 * Returns the display name of an address book contact.
 *
 * @param {object} contactNode - A `ContactNode` from the contacts API.
 * @returns {string} The `DisplayName`, else the joined first and last name, else "".
 */
function contactDisplayName(contactNode) {
  const properties = contactNode?.properties ?? {};

  if (properties.DisplayName) {
    return properties.DisplayName.trim();
  }

  const firstName = (properties.FirstName ?? "").trim();
  const lastName = (properties.LastName ?? "").trim();

  if (/[가-힣]/.test(firstName + lastName)) {
    return `${lastName}${firstName}`;
  }

  return [firstName, lastName].filter(Boolean).join(" ");
}

/**
 * Splits a recipient string into a display name and an email address.
 *
 * @param {string} recipient - For example `홍길동 <hong@example.com>` or `hong@example.com`.
 * @returns {{displayName: string, email: string}} Empty strings for missing parts.
 */
function parseRecipient(recipient) {
  const match = recipient.match(/^\s*"?(.*?)"?\s*<([^>]+)>\s*$/);

  if (match) {
    return { displayName: match[1].trim(), email: match[2].trim() };
  }

  return { displayName: "", email: recipient.trim() };
}

/**
 * Finds the address book name for an email address.
 *
 * @param {string} email - The email address to search for.
 * @returns {Promise<string>} The contact name, or "" if no contact has this email.
 */
async function lookupContactName(email) {
  const key = email.toLowerCase();

  if (contactNameCache.has(key)) {
    return contactNameCache.get(key);
  }

  const contactNodes = await messenger.contacts.quickSearch(email);

  const matchingNode = contactNodes.find((node) => {
    const emails = [node.properties?.PrimaryEmail, node.properties?.SecondEmail];

    return emails.some((candidate) => candidate && candidate.toLowerCase() === key);
  });

  const name = matchingNode ? contactDisplayName(matchingNode) : "";

  contactNameCache.set(key, name);

  return name;
}

/**
 * Resolves one compose recipient to the name to show in the template.
 *
 * Priority: address book name, then the display name in the recipient string,
 * then the email address.
 *
 * @param {string|{id: string, type: string}} recipient - A `ComposeRecipient`.
 * @returns {Promise<string>} The name to show.
 */
async function resolveRecipientName(recipient) {
  if (typeof recipient === "object") {
    if (recipient.type === "contact") {
      return contactDisplayName(await messenger.contacts.get(recipient.id));
    }

    if (recipient.type === "mailingList") {
      return (await messenger.mailingLists.get(recipient.id)).name;
    }

    return "";
  }

  const { displayName, email } = parseRecipient(recipient);

  if (!email) {
    return displayName;
  }

  const contactName = await lookupContactName(email);

  return contactName || displayName || email;
}

/**
 * Sends the current recipient names of one compose tab to its compose script.
 *
 * @param {number} tabId - The compose tab id.
 * @returns {Promise<void>}
 *
 * The send is skipped if the compose script already accepted the same text.
 * If the compose script is not ready, `tabs.sendMessage` throws and the next
 * poll retries.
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

for (const contactEvent of [
  messenger.contacts.onCreated,
  messenger.contacts.onUpdated,
  messenger.contacts.onDeleted,
]) {
  contactEvent.addListener(() => contactNameCache.clear());
}

messenger.tabs.onRemoved.addListener((tabId) => deliveredNames.delete(tabId));

messenger.compose.onBeforeSend.addListener(async (tab) => {
  deliveredNames.delete(tab.id);

  await syncComposeTab(tab.id).catch(() => {});
});

setInterval(syncAllComposeTabs, POLL_INTERVAL_MS);
