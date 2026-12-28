/**
 * Options page. Loads and saves the template settings.
 */

const enabledInput = document.getElementById("is-template-enabled");
const templateInput = document.getElementById("template");
const statusText = document.getElementById("status");

/**
 * Shows a short status message next to the buttons.
 *
 * @param {string} text - The message.
 */
function showStatus(text) {
  statusText.textContent = text;

  setTimeout(() => {
    statusText.textContent = "";
  }, 2000);
}

/**
 * Writes the settings into the form.
 *
 * @param {{isTemplateEnabled: boolean, template: string}} settings - The settings.
 */
function renderSettings(settings) {
  enabledInput.checked = settings.isTemplateEnabled;
  templateInput.value = settings.template;
}

document.getElementById("save").addEventListener("click", async () => {
  await messenger.storage.local.set({
    isTemplateEnabled: enabledInput.checked,
    template: templateInput.value,
  });

  showStatus("저장했습니다.");
});

document.getElementById("reset").addEventListener("click", () => {
  renderSettings(DEFAULT_SETTINGS);
  showStatus("기본 양식을 불러왔습니다. 저장을 누르면 적용됩니다.");
});

loadTemplateSettings().then(renderSettings);
