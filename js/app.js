// ============================================================================
// AJUSTES, THEME COLORS & NAVIGATION
// ============================================================================

function showView(viewId) {
  document
    .querySelectorAll(".view")
    .forEach((v) => v.classList.remove("active"));
  document.getElementById(viewId).classList.add("active");

  const isModal = document
    .getElementById(viewId)
    .classList.contains("modal-view");
  document.getElementById("bottom-nav").style.display = isModal
    ? "none"
    : "flex";
}

function setupNavigation() {
  document.querySelectorAll(".nav-item").forEach((btn) => {
    btn.addEventListener("click", () => {
      document
        .querySelectorAll(".nav-item")
        .forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const target = btn.dataset.target;
      showView(target);
      if (target === "view-fechamento") {
        requestAnimationFrame(() => {
          syncFechamentoDefaults();
          renderFechamento();
        });
      }
    });
  });
}

function renderAll() {
  syncAjustesUI();
  renderCalendar();
  renderAgendaTimeline();
  renderClientesList();
  renderFechamento();
}

async function initApp() {
  populatePriceSelects();
  setupNavigation();
  setupAgendaControls();
  setupAvulsaControls();
  setupAvulsaDeleteModal();
  setupClientInfoControls();
  setupFechamentoControls();
  setupAjustesControls();
  await loadAllData();
  renderAll();
}

// Start App
initApp();
