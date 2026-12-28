/**
 * Compose script. Runs inside the compose editor document.
 *
 * Receives `{type: "fill-recipient", name}` from the background script and
 * writes the name into the first "수신 :" paragraph of the mail template.
 * Paragraphs inside quoted text (`blockquote`) are ignored.
 *
 * If the user typed a different name into the line, the script does not
 * overwrite it.
 */

const RECIPIENT_LINE_PATTERN = /^\s*수신\s*:/;

let lastAutoName = "";

/**
 * Finds the "수신 :" paragraph of the template.
 *
 * @returns {HTMLParagraphElement|null} The paragraph, or null if the template is not in the body.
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
 * Returns the name that the "수신 :" paragraph shows now.
 *
 * @param {HTMLParagraphElement} recipientLine - The "수신 :" paragraph.
 * @returns {string} The trimmed name, or "" if the line is empty.
 */
function currentNameOf(recipientLine) {
  return recipientLine.textContent
    .replace(RECIPIENT_LINE_PATTERN, "")
    .replace(/ /g, " ")
    .trim();
}

browser.runtime.onMessage.addListener((message) => {
  if (message?.type !== "fill-recipient") {
    return undefined;
  }

  const recipientLine = findRecipientLine();

  if (!recipientLine) {
    return Promise.resolve(false);
  }

  const currentName = currentNameOf(recipientLine);
  const isEditedByUser = currentName !== "" && currentName !== lastAutoName;

  if (isEditedByUser) {
    return Promise.resolve(true);
  }

  const boldText = document.createElement("b");

  boldText.textContent = `수신 : ${message.name}`;
  recipientLine.replaceChildren(boldText);
  lastAutoName = message.name.trim();

  return Promise.resolve(true);
});
