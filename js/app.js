
    

    
    
async function initApp() 
{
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

 
function populatePriceSelects()
{
  const options = [];
  for (let p = 50; p <= 400; p += 10)
  {
    options.push(`<option value="${p}">R$ ${p}</option>`);
  }
  document.getElementById('info-rate').innerHTML = options.join('');
  document.getElementById('set-default-rate').innerHTML = options.join('');
} 

function setupNavigation() 
{
  document.querySelectorAll(".nav-item").forEach((btn) => 
  {
    btn.addEventListener("click", () => 
    {
      document
        .querySelectorAll(".nav-item")
        .forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const target = btn.dataset.target;
      showView(target);
      if (target === "view-fechamento") 
      {
        requestAnimationFrame(() => 
        {
          syncFechamentoDefaults();
          renderFechamento();
        });
      }
    });
  });
}

function setupAgendaControls()
{
  document.getElementById('btn-toggle-calendar').addEventListener('click', () =>
  {
    state.isCalendarCollapsed = !state.isCalendarCollapsed;
    document.getElementById('calendar-wrapper').classList.toggle('collapsed', state.isCalendarCollapsed);
    const maskEl = document.getElementById('cal-toggle-mask');
    if (maskEl)
    {
      maskEl.classList.toggle('icon-cal', state.isCalendarCollapsed);
      maskEl.classList.toggle('icon-day', !state.isCalendarCollapsed);
    }
    updateAgendaHeader();
  });

  document.getElementById('btn-prev-month').addEventListener('click', () =>
  {
    state.viewMonth--;
    if (state.viewMonth < 0) { state.viewMonth = 11; state.viewYear--; }
    renderCalendar();
  });

  document.getElementById('btn-next-month').addEventListener('click', () =>
  {
    state.viewMonth++;
    if (state.viewMonth > 11) { state.viewMonth = 0; state.viewYear++; }
    renderCalendar();
  });

  document.getElementById('btn-today').addEventListener('click', () =>
  {
    const now = new Date();
    state.selectedDate = now;
    state.viewYear = now.getFullYear();
    state.viewMonth = now.getMonth();
    renderCalendar();
    renderAgendaTimeline();
    updateAgendaHeader();
  });
}

function setupAvulsaControls()
{
  const nameInput = document.getElementById("avulsa-name-input");
  const clientSelect = document.getElementById("avulsa-client-select");
  const timeCol = document.getElementById("avulsa-time-col");
  const priceCol = document.getElementById("avulsa-price-col");
  buildWheel(timeCol, WHEEL_TIMES);
  buildWheel(priceCol, WHEEL_PRICES, (v) => `R$ ${v}`);

  document.getElementById("btn-open-avulsa").addEventListener("click", () =>
  {
    state.selectedAvulsaClientId = null;
    const d = state.selectedDate;
    const dd = String(d.getDate()).padStart(2, "0");
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const yy = String(d.getFullYear()).slice(-2);
    document.getElementById("avulsa-title").textContent = `Aula Avulsa - ${dd}/${mm}/${yy}`;

    // Populate dropdown with existing clients
    const sel = document.getElementById("avulsa-client-select");
    sel.innerHTML = `<option value=""></option>` + state.clients.map((c) => `<option value="${c.id}">${c.name}</option>`).join("");

    document.getElementById("avulsa-name-input").value = "";
    showView("view-avulsa");
    setWheelValue(timeCol, WHEEL_TIMES, "12:00");
    setWheelValue(priceCol, WHEEL_PRICES, 150);
  });

  clientSelect.addEventListener("change", (e) =>
  {
    const client = state.clients.find((c) => c.id === e.target.value);
    if (client)
    {
      state.selectedAvulsaClientId = client.id;
      nameInput.value = client.name;
      setWheelValue(priceCol, WHEEL_PRICES, 150);
    }
    clientSelect.value = ""; // Keeps the native select empty so it never displays duplicate text
  });

  // Typing manually unlinks any previously selected client ID
  nameInput.addEventListener("input", () =>
  {
    if (state.selectedAvulsaClientId) {
      state.selectedAvulsaClientId = null;
      const defaultAvulsaPrice = Number(state.settings.default_price) || 150;
      setWheelValue(priceCol, WHEEL_PRICES, defaultAvulsaPrice);
    }
  });

  document.getElementById("btn-cancel-avulsa").addEventListener("click", () => showView("view-agenda"));

  document.getElementById("btn-save-avulsa").addEventListener("click", async () =>
  {
    const guestName = document.getElementById("avulsa-name-input").value.trim();
    
    if (!guestName) return alert("Digite ou selecione um nome.");

    const selectedClientId = state.selectedAvulsaClientId || null;
    const chosenTime = getWheelValue(timeCol, WHEEL_TIMES);
    const chosenPrice = getWheelValue(priceCol, WHEEL_PRICES);
    const tempId = `temp_${crypto.randomUUID()}`;
    const newRecord =
    {
      client_id: selectedClientId,
      guest_name: guestName,
      session_date: formatDateISO(state.selectedDate),
      session_time: chosenTime,
      price: chosenPrice,
      status: "🟣",
    };

    state.singleClasses.push({ id: tempId, ...newRecord });
    showView("view-agenda");
    renderAgendaTimeline();

    const { data, error } = await sb
      .from("single_classes")
      .insert(newRecord)
      .select()
      .single();
    if (error)
    {
      state.singleClasses = state.singleClasses.filter((sc) => sc.id !== tempId,);
      renderAgendaTimeline();
      alert("Erro ao salvar aula avulsa. Verifique sua conexão.");
    } else if (data)
    {
      const idx = state.singleClasses.findIndex((sc) => sc.id === tempId);
      if (idx >= 0) state.singleClasses[idx] = data;
    }
  });
}

function setupAvulsaDeleteModal()
{
  const modal = document.getElementById("avulsa-delete-modal");

  document
    .getElementById("btn-cancel-del-avulsa")
    .addEventListener("click", () =>
  {
    state.pendingDeleteSingleId = null;
    modal.classList.add("hidden");
  });

  document
    .getElementById("btn-confirm-del-avulsa")
    .addEventListener("click", async () =>
  {
    const id = state.pendingDeleteSingleId;
    state.pendingDeleteSingleId = null;
    modal.classList.add("hidden");
    if (!id) return;

    const previousSingles = [...state.singleClasses];
    state.singleClasses = state.singleClasses.filter((sc) => sc.id !== id);
    renderAgendaTimeline();
    renderFechamento();

    const { error } = await sb.from("single_classes").delete().eq("id", id);
    if (error)
    {
      state.singleClasses = previousSingles;
      renderAgendaTimeline();
      renderFechamento();
      alert("Erro ao remover aula avulsa. Verifique sua conexão.");
    }
  });
}

function setupClientInfoControls()
{
  document.getElementById("btn-add-client").addEventListener("click", () => openInfoScreen(null));

  const foto = document.getElementById("info-foto");
  const colorInput = document.getElementById("info-color-input");
  const colorBtn = document.getElementById("info-color-btn");
  colorInput.addEventListener("input", (e) =>
  {
    state.selectedColor = e.target.value;
    colorBtn.style.background = state.selectedColor;
    foto.style.background = state.selectedColor;
  });

  const phoneInput = document.getElementById("info-phone");
  const flagBtn = document.getElementById("info-flag-btn");
  const countryDropdown = document.getElementById("country-dropdown");

  phoneInput.addEventListener("input", () =>
  {
    phoneInput.value = applyPhoneMask(phoneInput.value, state.selectedCountry.mask,);
  });

  flagBtn.addEventListener("click", (e) =>
  {
    e.stopPropagation();
    renderCountryDropdown();
    countryDropdown.classList.toggle("hidden");
  });

  document.addEventListener("click", (e) =>
  {
    if (!e.target.closest(".phone-row-wrap"))
    {
      countryDropdown.classList.add("hidden");
    }
  });

  // POP-UP TIME PICKER
  const timeModal = document.getElementById("time-wheel-modal");
  const sharedWheelCol = document.getElementById("shared-day-wheel-col");
  buildWheel(sharedWheelCol, WHEEL_TIMES);

  // Update the active row's time live as the wheel rolls
  sharedWheelCol.addEventListener("scroll", () =>
  {
    if (!state.activeScheduleRow) return;
    const picked = getWheelValue(sharedWheelCol, WHEEL_TIMES, 36);
    state.activeScheduleRow.dataset.time = picked;

    const badge = state.activeScheduleRow.querySelector(".day-time-badge");
    if (badge) badge.textContent = picked;

    highlightCenterWheelItem(sharedWheelCol, picked);
  });

  // Tapping outside closes the modal and resets the badge color back to var(--text)
  timeModal.addEventListener("click", (e) =>
  {
    if (e.target === timeModal)
    {
      if (state.activeScheduleRow)
      {
        const badge = state.activeScheduleRow.querySelector(".day-time-badge");
        if (badge) badge.classList.remove("editing");
      }
      timeModal.classList.add("hidden");
      state.activeScheduleRow = null;
    }
  });

  // Auto-save when '<' is tapped if name is present; discard all changes if name is empty
  document.getElementById("btn-back-info").addEventListener("click", async () =>
  {
    const name = document.getElementById("info-name").value.trim();

    if (!name)
    {
      // Clear inputs and return without saving or modifying existing client
      document.getElementById("info-name").value = "";
      document.getElementById("info-phone").value = "";
      state.editingClientId = null;
      showView("view-clientes");
      return;
    }

    const weekly_schedule = {};
    document.querySelectorAll(".schedule-day-row").forEach((row) =>
    {
      const btn = row.querySelector(".day-pill-btn");
      if (btn.classList.contains("active"))
      {
        weekly_schedule[row.dataset.day] = row.dataset.time || "12:00";
      }
    });

    const payload =
    {
      name,
      country_code: state.selectedCountry.code,
      phone: document.getElementById("info-phone").value.trim(),
      hourly_rate: Number(document.getElementById("info-rate").value),
      card_color: state.selectedColor,
      weekly_schedule,
    };

    // === NEW OPTIMISTIC SAVE CODE STARTS HERE ===
    const editingId = state.editingClientId;
    const previousClients = structuredClone(state.clients);
    const tempId = `temp_${crypto.randomUUID()}`;

    // 1. Update local state & navigate back immediately (0ms lag)
    if (editingId)
    {
      const idx = state.clients.findIndex((c) => c.id === editingId);
      if (idx >= 0)
        state.clients[idx] = { ...state.clients[idx], ...payload };
    } else {
      state.clients.push({ id: tempId, ...payload });
    }

    state.editingClientId = null;
    showView("view-clientes");
    renderAll();

    // 2. Sync with Supabase in the background (and rollback on error)
    if (editingId)
    {
      const { error } = await sb
        .from("clients")
        .update(payload)
        .eq("id", editingId);
      if (error)
      {
        state.clients = previousClients;
        renderAll();
        alert("Erro ao atualizar aluno. Verifique sua conexão.");
      }
    }
    else
    {
      const { data, error } = await sb
        .from("clients")
        .insert(payload)
        .select()
        .single();
      if (error)
      {
        state.clients = previousClients;
        renderAll();
        alert("Erro ao salvar novo aluno. Verifique sua conexão.");
      } else if (data)
      {
        const idx = state.clients.findIndex((c) => c.id === tempId);
        if (idx >= 0) state.clients[idx] = data;
        renderAll();
      }
    }
  });
}

function setupFechamentoControls()
{
  const monthCol = document.getElementById('fechamento-month-col');
  const yearCol = document.getElementById('fechamento-year-col');
  const years = Array.from({ length: 7 }, (_, i) => 2024 + i);

  buildWheel(monthCol, MONTH_SHORT);
  buildWheel(yearCol, years);

  let monthSettleTimer = null;
  function syncFechamentoMonthWheel()
  {
    const val = getWheelValue(monthCol, MONTH_SHORT);
    const idx = MONTH_SHORT.indexOf(val);
    if (idx >= 0 && idx !== state.fechamentoMonth)
    {
      state.fechamentoMonth = idx;
      renderFechamento();
    }
  }

  monthCol.addEventListener('scroll', () =>
  {
    syncFechamentoMonthWheel();
    clearTimeout(monthSettleTimer);
    monthSettleTimer = setTimeout(syncFechamentoMonthWheel, 90);
  });

  monthCol.addEventListener('scrollend', syncFechamentoMonthWheel);

  yearCol.addEventListener('scroll', () =>
  {
    state.fechamentoYear = getWheelValue(yearCol, years);
    renderFechamento();
  });

  document.querySelectorAll('.seg-btn').forEach(btn =>
  {
    btn.addEventListener('click', () =>
    {
      document.querySelectorAll('.seg-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.fechamentoMode = btn.dataset.mode;
      document.querySelectorAll('.filter-panel').forEach(p => p.classList.remove('active'));
      document.getElementById(`filter-${state.fechamentoMode}`).classList.add('active');

      syncFechamentoDefaults();
      requestAnimationFrame(() =>
      {
        setWheelValue(monthCol, MONTH_SHORT, MONTH_SHORT[state.fechamentoMonth]);
        setWheelValue(yearCol, years, state.fechamentoYear);
        renderFechamento();
      });
    });
  });

  document.getElementById('fechamento-start-date').addEventListener('change', renderFechamento);
  document.getElementById('fechamento-end-date').addEventListener('change', renderFechamento);
}

/* setupAjustesControls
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


async function loadAllData()
{
  try {
    const [setRes, cliRes, logRes, sinRes, payRes] = await Promise.all([
      sb.from("trainer_settings").select("*").eq("id", 1).single(),
      sb.from("clients").select("*").order("created_at", { ascending: true }),
      sb.from("attendance_logs").select("*"),
      sb.from("single_classes").select("*"),
      sb.from("payments").select("*"),
    ]);

    if (setRes.data) state.settings = { ...state.settings, ...setRes.data };
    if (cliRes.data) state.clients = cliRes.data;
    if (logRes.data) state.attendanceLogs = logRes.data;
    if (sinRes.data) state.singleClasses = sinRes.data;
    if (payRes.data) state.payments = payRes.data;
  } catch (err) {
    console.warn("Supabase sync note (verify URL/Keys):", err.message);
  }
}
 
function renderAll() {
  syncAjustesUI();
  renderCalendar();
  renderAgendaTimeline();
  renderClientesList();
  renderFechamento();
}






    
/*    
//==========================
SELECT id, content 
FROM notes 
ORDER BY 
created_at 
DESC LIMIT 20               
//-------------------------
await db
.from("notes")
.select("id, content")
.order("created_at", 
{ ascending: false })
 .limit(20)   
//==========================
INSERT INTO 
notes (content) 
VALUES ('hi') 
RETURNING *
//-------------------------
await db
.from("notes")
.insert({ content: "hi" })
.select()
//==========================
UPDATE notes 
SET content = 'edited' 
WHERE id = 42
//-------------------------
await db
.from("notes")
.update({ content: "edited" })
.eq("id", 42)
//==========================
DELETE 
FROM notes 
WHERE id = 42
//-------------------------
await db
.from("notes")
.delete()
.eq("id", 42)
*/















