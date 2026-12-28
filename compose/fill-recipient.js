/**
 * Compose script. Runs inside the compose editor document.
 *
 * - On load, asks the background script for the template and inserts it at the
 *   top of the body. Skips the insert if the body already has a fill target
 *   (for example, a signature file that contains a "수신 :" line).
 * - Receives `{type: "fill-recipient", name}` and writes the name into the
 *   fill targets. Targets inside quoted text (`blockquote`) are ignored.
 *
 * Fill targets, in priority order:
 * 1. `span.recipient-fill-name` elements from the template.
 * 2. The first "수신 :" paragraph (signature file from an older setup).
 *
 * If the user typed a different name into a target, the script does not
 * overwrite it.
 */

const RECIPIENT_LINE_PATTERN = /^\s*수신\s*:/;
const NAME_SPAN_SELECTOR = "span.recipient-fill-name";

/** Target element -> name that this script wrote last. */
const lastAutoNames = new WeakMap();

/**
 * Finds the "수신 :" paragraph outside of quoted text.
 *
 * @returns {HTMLParagraphElement|null} The paragraph, or null if there is none.
 */
function findRecipientLine() {
  for (const paragraph of document.body.querySelectorAll("p")) {
    if (paragraph.closest("blockquote")) {
      continue;
    }

    if (RECIPIENT_LINE_PATTERN.test(paragraph.textContent)) {
      return paragraph;
    }
  }

  return null;
}

/**
 * Finds the template name spans outside of quoted text.
 *
 * @returns {HTMLSpanElement[]} The spans. Empty if the template is not in the body.
 */
function findNameSpans() {
  return [...document.body.querySelectorAll(NAME_SPAN_SELECTOR)].filter(
    (span) => !span.closest("blockquote"),
  );
}

/**
 * Returns the trimmed text of an element, with non-breaking spaces as spaces.
 *
 * @param {string} text - Raw text content.
 * @returns {string} The normalized text.
 */
function normalizeText(text) {
  return text.replace(/ /g, " ").trim();
}

/**
 * Returns true if the user changed the text that this script wrote.
 *
 * @param {Element} target - A fill target.
 * @param {string} currentName - The name that the target shows now.
 * @returns {boolean} True if the current name is not empty and not the last auto name.
 */
function isEditedByUser(target, currentName) {
  return currentName !== "" && currentName !== (lastAutoNames.get(target) ?? "");
}

/**
 * Writes the name into the template spans.
 *
 * @param {HTMLSpanElement[]} spans - The template name spans.
 * @param {string} name - The recipient names.
 */
function fillNameSpans(spans, name) {
  for (const span of spans) {
    if (isEditedByUser(span, normalizeText(span.textContent))) {
      continue;
    }

    span.textContent = name;
    lastAutoNames.set(span, name.trim());
  }
}

/**
 * Writes the name into a "수신 :" paragraph.
 *
 * @param {HTMLParagraphElement} recipientLine - The "수신 :" paragraph.
 * @param {string} name - The recipient names.
 */
function fillRecipientLine(recipientLine, name) {
  const currentName = normalizeText(
    recipientLine.textContent.replace(RECIPIENT_LINE_PATTERN, ""),
  );

  if (isEditedByUser(recipientLine, currentName)) {
    return;
  }

  const boldText = document.createElement("b");

  boldText.textContent = `수신 : ${name}`;
  recipientLine.replaceChildren(boldText);
  lastAutoNames.set(recipientLine, name.trim());
}

/**
 * Returns true if the body has a target for the recipient names.
 *
 * @returns {boolean} True if a name span or a "수신 :" paragraph exists.
 */
function hasFillTarget() {
  return findNameSpans().length > 0 || findRecipientLine() !== null;
}

/**
 * Parses template HTML into safe nodes for the compose body.
 *
 * @param {string} html - The rendered template HTML.
 * @returns {Node[]} The body nodes of the parsed document, imported into this document.
 *
 * `DOMParser` creates an inert document, so nothing runs during parsing.
 * Script-like elements and `on*` event attributes are removed before import.
 */
function parseTemplateNodes(html) {
  const parsedDocument = new DOMParser().parseFromString(html, "text/html");

  for (const element of parsedDocument.body.querySelectorAll("script, iframe, object, embed")) {
    element.remove();
  }

  for (const element of parsedDocument.body.querySelectorAll("*")) {
    for (const attribute of [...element.attributes]) {
      if (attribute.name.toLowerCase().startsWith("on")) {
        element.removeAttribute(attribute.name);
      }
    }
  }

  return [...parsedDocument.body.childNodes].map((node) => document.importNode(node, true));
}

/**
 * Inserts the template at the top of the body, if the background returns one.
 *
 * @returns {Promise<void>}
 */
async function insertTemplate() {
  if (hasFillTarget()) {
    return;
  }

  const html = await browser.runtime.sendMessage({ type: "request-template" });

  if (!html || hasFillTarget()) {
    return;
  }

  document.body.prepend(...parseTemplateNodes(html));
}

browser.runtime.onMessage.addListener((message) => {
  if (message?.type !== "fill-recipient") {
    return undefined;
  }

  const nameSpans = findNameSpans();

  if (nameSpans.length > 0) {
    fillNameSpans(nameSpans, message.name);

    return Promise.resolve(true);
  }

  const recipientLine = findRecipientLine();

  if (recipientLine) {
    fillRecipientLine(recipientLine, message.name);

    return Promise.resolve(true);
  }

  return Promise.resolve(false);
});

insertTemplate();
