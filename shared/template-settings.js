/**
 * Template settings shared by the background script and the options page.
 *
 * Placeholders:
 * - `{{수신}}`: The address book names of the "To" recipients. Updated live.
 * - `{{발신}}`: The name of the sending identity.
 * - `{{회사}}`: The organization of the sending identity.
 * - `{{이메일}}`: The email address of the sending identity.
 */

const DEFAULT_TEMPLATE = `<p><b>수신 : {{수신}}</b></p>
<p><b>발신 : {{회사}} {{발신}}</b></p>
<p><br></p>
<p>안녕하세요</p>
<p>{{회사}} {{발신}} 입니다</p>
<p><br></p>`;

const DEFAULT_SETTINGS = {
  isTemplateEnabled: true,
  template: DEFAULT_TEMPLATE,
};

/**
 * Reads the template settings from extension storage.
 *
 * @returns {Promise<{isTemplateEnabled: boolean, template: string}>} Stored values, with defaults for missing keys.
 */
async function loadTemplateSettings() {
  return messenger.storage.local.get(DEFAULT_SETTINGS);
}
