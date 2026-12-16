function applyThemeColors() {
  const root = document.documentElement.style;
  const cor1 = state.settings.cor1 || DEFAULT_COLORS.cor1;
  const cor2 = state.settings.cor2 || DEFAULT_COLORS.cor2;
  const cor3 = state.settings.cor3 || DEFAULT_COLORS.cor3;

  root.setProperty("--cor1", cor1);
  root.setProperty("--cor1-text", getContrastColor(cor1));
  root.setProperty("--cor2", cor2);
  root.setProperty("--cor2-text", getContrastColor(cor2));
  root.setProperty("--cor3", cor3);

  const metaTheme = document.getElementById("meta-theme-color");
  if (metaTheme) metaTheme.setAttribute("content", cor1);
  const c1 = document.getElementById("set-cor1");
  const c2 = document.getElementById("set-cor2");
  const c3 = document.getElementById("set-cor3");
  if (c1) c1.value = cor1;
  if (c2) c2.value = cor2;
  if (c3) c3.value = cor3;
  
}

function setaCor(newColor) {
  // 1. Updates Safari browser chrome
  const metaThemeColor = document.querySelector('.theme-color');
  if (metaThemeColor) {
    metaThemeColor.setAttribute('content', newColor);
  }

  // 2. Updates PWA top status bar fill & bottom safe area
  document.documentElement.style.setProperty('--app-theme-color', newColor);
}

function syncAjustesUI()
{
  document.getElementById("set-default-rate").value = state.settings.default_price;
  document.getElementById("set-duration-btn").textContent = state.settings.class_duration;
  document.getElementById("set-weekends").checked = state.settings.show_weekends;
  document.getElementById("set-trainer-name").value = state.settings.trainer_name;
  applyThemeColors();
}

/*
function setupAjustesControls()
{
  ["cor1", "cor2", "cor3"].forEach((key) => 
    {
      const input = document.getElementById(`set-${key}`);
      if (!input) return;

      input.addEventListener("input", (e) => 
      {
        const val = e.target.value;
        state.settings[key] = val;
        applyThemeColors();
      });

      input.addEventListener("change", (e) => 
      {
        saveSettings({ [key]: e.target.value });
      });
  });
*/

function trocaCor()
{
  document.getElementById("cor-tema").setAttribute("content", "#FF0000");

}
  const input = document.getElementById("set-cor1");
  if (!input) return;

  input.addEventListener("input", (e) => 
  {
    const corN = e.target.value;
  });

  input.addEventListener("change", (e) => 
  {
    const meteCor = document.getElementById("cor-tema");
    if (meteCor) {
    meteCor.setAttribute('content', corN);
  }

  document.documentElement.style.setProperty('--corV', newColor);

  });
  
  document.getElementById("set-duration-btn").addEventListener("click", (e) => {
    const next = Number(state.settings.class_duration) === 60 ? 45 : 60;
    e.target.textContent = next;
    saveSettings({ class_duration: next });
    renderAgendaTimeline();
  });

  document.getElementById("set-weekends").addEventListener("change", (e) => {
    saveSettings({ show_weekends: e.target.checked });
    renderCalendar();
    renderClientesList();
  });

  document
    .getElementById("set-trainer-name")
    .addEventListener("change", (e) => {
      saveSettings({ trainer_name: e.target.value.trim() });
    });

  // Message Editors
  const modal = document.getElementById("msg-modal");
  const textarea = document.getElementById("msg-modal-textarea");

  document
    .getElementById("btn-edit-msg-fechamento")
    .addEventListener("click", () => {
      state.activeMsgKey = "fechamento_msg";
      document.getElementById("msg-modal-title").textContent =
        "Texto Fechamento";
      textarea.value = state.settings.fechamento_msg;
      modal.classList.remove("hidden");
    });

  document
    .getElementById("btn-edit-msg-aniversario")
    .addEventListener("click", () => {
      state.activeMsgKey = "birthday_msg";
      document.getElementById("msg-modal-title").textContent =
        "Texto Aniversários";
      textarea.value = state.settings.birthday_msg;
      modal.classList.remove("hidden");
    });

  document
    .getElementById("btn-close-msg-modal")
    .addEventListener("click", () => modal.classList.add("hidden"));

  document
    .getElementById("btn-save-msg-modal")
    .addEventListener("click", () => {
      if (state.activeMsgKey)
        saveSettings({ [state.activeMsgKey]: textarea.value });
      modal.classList.add("hidden");
    });

  const resetColorsBtn = document.getElementById("btn-reset-colors");
  if (resetColorsBtn)
  {
    resetColorsBtn.addEventListener("click", async () =>
    {
      const root = document.documentElement.style;
      ["--cor1", "--cor1-text", "--cor2", "--cor2-text", "--cor3"].forEach(
        (prop) => {
          root.removeProperty(prop);
        },
      );
      state.settings = { ...state.settings, ...DEFAULT_COLORS };
      applyThemeColors();
      await saveSettings(DEFAULT_COLORS);
    });
  }
}
