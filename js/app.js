
    

    
    
async function initApp() 
{
  populatePriceSelects();
  setupNavigation();
  setupAgendaControls();
  setupAvulsaControls();
  setupAvulsaDeleteModal();
  //setupClientInfoControls();
   document.getElementById("btn-add-client").addEventListener("click", () => openInfoScreen(null));

  setupFechamentoControls();
  setupAjustesControls();
  await loadAllData();
  renderAll();
}
 
function populatePriceSelects()
{
  const options = [];
  for (let p = 50; p <= 400; p += 10)
  {
    options.push(`<option value="${p}">R$ ${p}</option>`);
  }
  document.getElementById('info-rate').innerHTML = options.join('');
  const p = document.getElementById('set-default-rate');
  setWheelValue(p, WHEEL_PRICES, Number(state.settings.default_price) || 150);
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

    const { data, error } = await XUPA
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

    const { error } = await XUPA.from("single_classes").delete().eq("id", id);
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

  //const foto = document.getElementById("info-foto");
  //const colorInput = document.getElementById("info-color-input");
  //const colorBtn = document.getElementById("info-color-btn");
  colorInput.addEventListener("input", (e) =>
  {
    state.cardColor = e.target.value;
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
      const { error } = await XUPA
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
      const { data, error } = await XUPA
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

function setupAjustesControls()
{
  for (const cor of CORES) 
  {
    const input = document.getElementById(`set-${cor}`);
    if (!input) return; 
    
    input.addEventListener("input", () => 
    {
      state.settings[cor] = input.value;
      document.documentElement.style.setProperty(`--${cor}`, input.value);
      document.documentElement.style.setProperty(`--${cor}`, state.settings[cor]);

    });

    input.addEventListener("change", (e) => 
    {
      saveSettings({ [cor]: e.target.value });
    });
  }
  
  document.getElementById("set-duration-btn").addEventListener("click", (e) => {
    const next = Number(state.settings.class_duration) === 60 ? 45 : 60;
    e.target.textContent = next;
    saveSettings({ class_duration: next });
    renderAgendaTimeline();
  });

  document.getElementById("set-weekends").addEventListener("change", (e) => {
    saveSettings({ show_weekends: e.target.checked });
    renderCalendar();
    renderClientList();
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





async function loadAllData()
{
  try {
    const [setRes, cliRes, logRes, sinRes, payRes] = await Promise.all([
      XUPA.from("trainer_settings").select("*").eq("id", 1).single(),
      XUPA.from("clients").select("*").order("created_at", { ascending: true }),
      XUPA.from("attendance_logs").select("*"),
      XUPA.from("single_classes").select("*"),
      XUPA.from("payments").select("*"),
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
  renderClientList();
  renderFechamento();
}

function syncAjustesUI()
{
  document.getElementById("set-default-rate").value = state.settings.default_price;
  document.getElementById("set-duration-btn").textContent = state.settings.class_duration;
  document.getElementById("set-weekends").checked = state.settings.show_weekends;
  document.getElementById("set-trainer-name").value = state.settings.trainer_name;
}

function renderCalendar()
{
  const showWknd = state.settings.show_weekends;
  const weekdaysEl = document.getElementById('calendar-weekdays');
  const gridEl = document.getElementById('calendar-grid');
  const cols = showWknd ? 7 : 5;

  weekdaysEl.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;
  gridEl.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;

  const headers = showWknd ? ['SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SAB', 'DOM'] : ['SEG', 'TER', 'QUA', 'QUI', 'SEX'];
  weekdaysEl.innerHTML = headers.map(h => `<span>${h}</span>`).join('');

  const monthName = new Date(state.viewYear, state.viewMonth).toLocaleString('pt-BR', { month: 'long' });
  document.getElementById('month-label').textContent = `${monthName} ${state.viewYear}`;

  gridEl.innerHTML = '';
  const firstDayOfMonth = new Date(state.viewYear, state.viewMonth, 1).getDay();
  const daysInMonth = new Date(state.viewYear, state.viewMonth + 1, 0).getDate();
  const todayStr = formatDateISO(new Date());
  const selectedStr = formatDateISO(state.selectedDate);

  const offset = showWknd ? firstDayOfMonth : (firstDayOfMonth === 0 ? 0 : (firstDayOfMonth === 6 ? 0 : firstDayOfMonth - 1));
  for (let i = 0; i < offset; i++)
  {
    gridEl.appendChild(document.createElement('div'));
  }

  for (let day = 1; day <= daysInMonth; day++)
  {
    const dateObj = new Date(state.viewYear, state.viewMonth, day);
    const dow = dateObj.getDay();
    if (!showWknd && (dow === 0 || dow === 6)) continue;

    const iso = formatDateISO(dateObj);
    const cell = document.createElement('div');
    cell.className = 'day-cell';
    if (iso === todayStr) cell.classList.add('today');
    if (iso === selectedStr) cell.classList.add('selected');
    cell.textContent = day;

    cell.addEventListener('click', () =>
    {
      state.selectedDate = dateObj;
      renderCalendar();
      renderAgendaTimeline();
      updateAgendaHeader();
    });
    gridEl.appendChild(cell);
  }
}

function renderAgendaTimeline()
{
  const timeline = document.getElementById('agenda-timeline');
  timeline.innerHTML = '';

  const isoDate = formatDateISO(state.selectedDate);
  const weekdayKey = DAY_KEYS[state.selectedDate.getDay()];
  const is45Min = Number(state.settings.class_duration) === 45;

  const sessions = [];

  state.clients.forEach(client =>
  {
    const schedTime = client.weekly_schedule?.[weekdayKey];
    if (schedTime)
    {
      const existingLog = state.attendanceLogs.find(l => l.client_id === client.id && l.session_date === isoDate);
      sessions.push(
      {
        type: 'recurring',
        clientId: client.id,
        name: client.name,
        color: client.card_color,
        time: schedTime,
        price: Number(client.hourly_rate),
        status: existingLog ? existingLog.status : '⚪️'
      });
    }
  });

  state.singleClasses
    .filter(sc => sc.session_date === isoDate)
    .forEach(sc =>
    {
      const matchedClient = state.clients.find(c => c.id === sc.client_id);
      sessions.push(
      {
        type: 'single',
        singleId: sc.id,
        name: sc.guest_name,
        color: matchedClient ? matchedClient.card_color : '#00B2E3',
        time: sc.session_time,
        price: Number(sc.price),
        status: sc.status || '🟣'
      });
    });

  for (let h = 6; h <= 22; h++)
  {
    const hourPrefix = String(h).padStart(2, '0');
    const hourLabel = `${hourPrefix}:00`;
    const slotSessions = sessions.filter(s => s.time.startsWith(hourPrefix + ':'));
    const row = document.createElement('div');
    row.className = 'hour-row';
    row.innerHTML = `<div class="hour-label">${hourLabel}</div><div class="hour-slot"></div>`;
    const slotEl = row.querySelector('.hour-slot');

    slotSessions.forEach((sess) =>
    {
      const item = document.createElement('div');
      item.className = 'session-item';

      const textColor = getContrastColor(sess.color);
      const pillStyle = is45Min
        ? `background:${sess.color}; color:${textColor}; height:36px; padding:4px 16px; display:flex; align-items:center;`
        : `background:${sess.color}; color:${textColor}; min-height:46px; display:flex; align-items:center;`;

      item.innerHTML = `
        <div class="session-pill" style="${pillStyle}">
          <span>${sess.name} ${sess.time.endsWith(':00') ? '' : `<small>(${sess.time})</small>`}</span>
        </div>
        <button type="button" class="status-dot-btn" title="Alterar status">${sess.status}</button>
      `;

      const dotBtn = item.querySelector('.status-dot-btn');
      let tapTimer = null;

      dotBtn.addEventListener('click', (e) =>
      {
        e.stopPropagation();
        if (sess.type === 'single') {
          if (tapTimer)
          {
            clearTimeout(tapTimer);
            tapTimer = null;
            promptRemoveSingleClass(sess);
          }
          else
          {
            tapTimer = setTimeout(() =>
            {
              tapTimer = null;
              toggleSessionStatus(sess, isoDate);
            }, 260);
          }
        } else {
          toggleSessionStatus(sess, isoDate);
        }
      });

      slotEl.appendChild(item);
    });
    timeline.appendChild(row);
  }
}

function renderClientList()
{
  const container = document.getElementById('clients-list');
  const days = state.settings.show_weekends ? ['SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SAB', 'DOM'] : ['SEG', 'TER', 'QUA', 'QUI', 'SEX'];

  container.innerHTML = state.clients.map(client =>
  {
    const colsHtml = days.map(d => `<div> ${d} <span>${client.weekly_schedule?.[d] || ''}</span> </div>`).join('');
    const textColor = getContrastColor(client.card_color);

    return `<div class="client-swipe-container" data-id="${client.id}">
      <button type="button" class="client-delete-action" data-id="${client.id}">Delete</button>
      <div class="client-card-wrap" data-id="${client.id}">
        <div class="client-card" style="background:${client.card_color}; color:${textColor};">
          <div class="card-top-badge" style="background:${client.card_color}"></div>
          <div class="card-main-row">
            <h3>${client.name}</h3>
            <div class="foto-cards" style="background:${textColor};" role="img" aria-label="Client icon"></div>
          </div>
          <div class="card-days-row">${colsHtml}</div>
        </div>
        <span class="card-outer-chevron">&gt;</span>
      </div>
    </div>`;
  }).join('');

  let openCard = null;

  container.querySelectorAll('.client-card-wrap').forEach(card =>
  {
    let startX = 0;
    let startY = 0;
    let currentOffset = 0;
    let isSwiping = false;

    card.addEventListener('touchstart', (e) =>
    {
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
      isSwiping = false;
      card.style.transition = 'none';

      if (openCard && openCard !== card)
      {
        openCard.style.transition = 'transform 0.22s ease';
        openCard.style.transform = 'translateX(0px)';
        openCard.dataset.open = 'false';
        openCard = null;
      }
    }, { passive: true });

    card.addEventListener('touchmove', (e) =>
    {
      const dx = e.touches[0].clientX - startX;
      const dy = e.touches[0].clientY - startY;

      if (!isSwiping && Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy))
      {
        isSwiping = true;
      }
      if (!isSwiping) return;

      const base = card.dataset.open === 'true' ? -88 : 0;
      currentOffset = Math.max(-96, Math.min(0, base + dx));
      card.style.transform = `translateX(${currentOffset}px)`;
    }, { passive: true });

    card.addEventListener('touchend', () =>
    {
      card.style.transition = 'transform 0.22s ease';
      if (isSwiping)
      {
        if (currentOffset < -44)
        {
          card.style.transform = 'translateX(-88px)';
          card.dataset.open = 'true';
          openCard = card;
        } else {
          card.style.transform = 'translateX(0px)';
          card.dataset.open = 'false';
          if (openCard === card) openCard = null;
        }
      }
    });

    card.addEventListener('click', () =>
    {
      if (isSwiping) {
        isSwiping = false;
        return;
      }
      if (card.dataset.open === 'true') {
        card.style.transform = 'translateX(0px)';
        card.dataset.open = 'false';
        openCard = null;
        return;
      }
      openInfoScreen(card.dataset.id);
    });
  });

  container.querySelectorAll('.client-delete-action').forEach(delBtn =>
  {
    delBtn.addEventListener('click', async (e) => {
      e.stopPropagation();
      const id = delBtn.dataset.id;
      const previousClients = [...state.clients];

      state.clients = state.clients.filter(c => c.id !== id);
      renderAll();

      const { error } = await XUPA.from('clients').delete().eq('id', id);
      if (error) {
        state.clients = previousClients;
        renderAll();
        alert('Erro ao excluir aluno. Verifique sua conexão.');
      }
    });
  });
}

function renderFechamento()
{
  const listEl = document.getElementById('fechamento-list');
  const grouped = {};

  // 1. Collect recurring logs (exclude '⚪️')
  state.attendanceLogs
    .filter(l => l.status !== '⚪️' && matchesFilterDate(l.session_date))
    .forEach(l =>
    {
      const client = state.clients.find(c => c.id === l.client_id);
      if (!client) return;
      const key = String(client.id);
      if (!grouped[ key ])
      {
        grouped[key] = { key, name: client.name, countryCode: client.country_code || '+55', phone: client.phone, color: client.card_color, total: 0, items: [], monthTotals: {} };
      }
      
      const amt = (l.status === '🟢' || l.status === '🔴') ? Number(l.price) : 0;
      const ym = l.session_date.slice(0, 7); // 'YYYY-MM'
      grouped[key].total += amt;
      grouped[key].monthTotals[ym] = (grouped[key].monthTotals[ym] || 0) + amt;
      grouped[key].items.push({ date: l.session_date, status: l.status, amount: amt });
    });

  // 2. Collect single / avulsa classes
  state.singleClasses
    .filter(sc => matchesFilterDate(sc.session_date))
    .forEach(sc =>
    {
      const key = sc.client_id ? String(sc.client_id) : `guest_${sc.guest_name}`;
      const client = state.clients.find(c => c.id === sc.client_id);
      if (!grouped[ key ])
      {
        grouped[ key ] =
        {
          key,
          name: client ? client.name : sc.guest_name,
          countryCode: client?.country_code || '+55',
          phone: client?.phone || '',
          color: client ? client.card_color : '#00B2E3',
          total: 0,
          items: [],
          monthTotals: {}
        };
      }

      const scStatus = sc.status || '🟣';
      const amt = scStatus === '🔵' ? 0 : Number(sc.price);
      const ym = sc.session_date.slice(0, 7); // 'YYYY-MM'
      grouped[key].total += amt;
      grouped[key].monthTotals[ym] = (grouped[key].monthTotals[ym] || 0) + amt;
      grouped[key].items.push({ date: sc.session_date, status: scStatus, amount: amt });
    });

  const groups = Object.values(grouped);
  if (!groups.length)
  {
    listEl.innerHTML = `<p style="text-align:center;color:#888;margin-top:24px;">Nenhuma aula registrada neste período.</p>`;
    return;
  }

  let totalRecebido = 0;
  let totalAReceber = 0;

  groups.forEach(g =>
  {
    const monthsInGroup = Object.keys(g.monthTotals);
    let clientPaid = 0;
    let clientUnpaid = 0;

    monthsInGroup.forEach(ym =>
    {
      const payRec = state.payments.find(p => p.client_key === g.key && p.period_key === ym);
      const isMonthPaid = payRec ? Boolean(payRec.paid) : false;
      if (isMonthPaid)
      {
        clientPaid += g.monthTotals[ym];
      } else
      {
        clientUnpaid += g.monthTotals[ym];
      }
    });

    // Paid only if every active month in the filtered view is marked paid
    g.isPaid = monthsInGroup.length > 0 && monthsInGroup.every(ym =>
    {
      const payRec = state.payments.find(p => p.client_key === g.key && p.period_key === ym);
      return payRec ? Boolean(payRec.paid) : false;
    });

    totalRecebido += clientPaid;
    totalAReceber += clientUnpaid;
  });

  const summaryHtml = `
    <div class="fechamento-summary">
      <div class="summary-card received">
        <span class="summary-label">RECEBIDO</span>
        <span class="summary-val">R$ ${totalRecebido}</span>
      </div>
      <div class="summary-card pending">
        <span class="summary-label">A RECEBER</span>
        <span class="summary-val">R$ ${totalAReceber}</span>
      </div>
    </div>
  `;

  const groupsHtml = groups.map((g, idx) =>
  {
    g.items.sort((a, b) => a.date.localeCompare(b.date));
    const linesHtml = g.items.map(it => `
      <div class="fechamento-line">
        <div class="line-left">
          <span class="mini-dot dot-${it.status}"></span>
          <span>${formatDateBR(it.date)}</span>
        </div>
        <span>${it.amount > 0 ? `R$ ${it.amount}` : '0'}</span>
      </div>`).join('');

    // Find the most recent paid_at date across ALL recorded payments for this client
    let paidAtLabel = '';
    const clientPaidDates = state.payments
      .filter(p => p.client_key === g.key && p.paid && p.paid_at)
      .map(p => p.paid_at)
      .sort((a, b) => new Date(a) - new Date(b));

    const latestPaidAt = clientPaidDates[clientPaidDates.length - 1];
    if (latestPaidAt)
    {
      const dt = new Date(latestPaidAt);
      const dd = String(dt.getDate()).padStart(2, '0');
      const mm = String(dt.getMonth() + 1).padStart(2, '0');
      const yy = String(dt.getFullYear()).slice(-2);
      paidAtLabel = `último pgto: ${dd}/${mm}/${yy}`; // Or keep `pago em ${dd}/${mm}/${yy}`
    }

    const badgeClass = g.isPaid ? 'pay-badge paid' : 'pay-badge unpaid';
    const badgeLabel = g.isPaid ? '✅' : '🟥';
    const textColor = getContrastColor(g.color);
    const isExpanded = state.expandedFechamentoKeys.has(g.key);

    return `<div class="fechamento-row">
      <div class="fechamento-group ${g.isPaid ? 'is-paid' : ''} ${isExpanded ? 'is-open' : ''}">
        <div class="fechamento-bar" style="background:${g.color}; color:${textColor};" data-idx="${idx}">
          <span class="bar-main-text">R$ ${g.total} &nbsp;&nbsp; ${g.name}</span>
          <div class="bar-right-actions">
            <span class="bar-chevron">&gt;</span>
          </div>
        </div>
        <div class="fechamento-details ${isExpanded ? 'open' : ''}" id="f-det-${idx}">
          <div class="details-top-row">
            <button type="button" class="share-whatsapp-btn" data-idx="${idx}" title="Enviar resumo no WhatsApp">📤</button>
            ${paidAtLabel ? `<span class="paid-date-label">${paidAtLabel}</span>` : ''}
          </div>
          ${linesHtml}
        </div>
      </div>
      <button type="button" class="${badgeClass}" data-idx="${idx}" title="Marcar como pago/pendente">${badgeLabel}</button>
    </div>`;
  }).join('');

  listEl.innerHTML = summaryHtml + groupsHtml;

  listEl.querySelectorAll('.pay-badge').forEach(btn =>
  {
    btn.addEventListener('click', (e) =>
    {
      e.stopPropagation();
      const grp = groups[Number(btn.dataset.idx)];
      toggleClientMonthPayments(grp.key, grp.monthTotals, !grp.isPaid);
    });
  });

  listEl.querySelectorAll('.fechamento-bar').forEach(bar =>
  {
    bar.addEventListener('click', (e) =>
    {
      if (e.target.closest('.pay-badge')) return;
      const idx = Number(bar.dataset.idx);
      const grp = groups[idx];
      const groupEl = bar.closest('.fechamento-group');
      const det = document.getElementById(`f-det-${idx}`);

      if (det && groupEl)
      {
        const willOpen = !det.classList.contains('open');
        det.classList.toggle('open', willOpen);
        groupEl.classList.toggle('is-open', willOpen);
        if (willOpen)
        {
          state.expandedFechamentoKeys.add(grp.key);
        }
        else
        {
          state.expandedFechamentoKeys.delete(grp.key);
        }
      }
    });
  });

  listEl.querySelectorAll('.share-whatsapp-btn').forEach(btn =>
  {
    btn.addEventListener('click', (e) =>
    {
      e.stopPropagation();
      shareReceiptViaWhatsApp(groups[Number(btn.dataset.idx)]);
    });
  });
}

function setupNavigation() 
{
  console.log("setupNav");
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
      //if (target === "view-fechamento") {
      //  requestAnimationFrame(() => {
      //    syncFechamentoDefaults();
      //    renderFechamento();
      //  });
      
    });
  });
}

function showView(viewId) 
{
  document
    .querySelectorAll(".view")
    .forEach((v) => v.classList.remove("active"));
  document.getElementById(viewId).classList.add("active");
  console.log(viewId);

  const isModal = document
    .getElementById(viewId)
    .classList.contains("modal-view");
  document.getElementById("bottom-nav").style.display = isModal ? "none" : "flex";
}

// ============================= UTILS ================================== 

function formatDateISO(date)
{
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatDateBR(dateStr)
{
  const [y, m, d] = dateStr.split('-');
  return `${d}/${m}`;
}

function getContrastColor(hex)
{
  if (!hex || !hex.startsWith('#')) return 'oklch(0.18 0 0)';

  const clean = hex.replace('#', '');
  const fullHex = clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean;

  // 1. HEX to linear sRGB
  const toLinear = (val) =>
  {
    const c = parseInt(val, 16) / 255;
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  const r = toLinear(fullHex.substring(0, 2));
  const g = toLinear(fullHex.substring(2, 4));
  const b = toLinear(fullHex.substring(4, 6));

  // 2. Linear sRGB to OKLab
  const l_ = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m_ = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s_ = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l_ + 0.7936177850 * m_ - 0.0040720468 * s_;
  const a = 1.9779984951 * l_ - 2.4285922050 * m_ + 0.4505937099 * s_;
  const bLab = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.8086757660 * s_;

  // 3. Extract Chroma (c) and Hue (h)
  const c = Math.sqrt(a * a + bLab * bLab);
  const h = (Math.atan2(bLab, a) * (180 / Math.PI) + 360) % 360;

  // 4. Flip Lightness around 0.62 threshold & keep a subtle tint of the background hue
  const textL = L > 0.62 ? 0.18 : 0.96;
  const textC = Math.min(c * 0.15, 0.04);

  return `oklch(${textL} ${textC.toFixed(3)} ${h.toFixed(1)})`;
}


function setWheelValue(colEl, items, val)
{
  const itemEls = colEl.querySelectorAll('.wheel-item');
  const idx = items.indexOf(val);
  if (idx < 0 || !itemEls[idx]) return;

  const target = itemEls[idx];
  colEl.scrollTop = target.offsetTop - (colEl.clientHeight / 2) + (target.offsetHeight / 2);
}

function highlightCenterWheelItem(colEl, activeVal)
{
  colEl.querySelectorAll('.wheel-item').forEach(item =>
  {
    item.classList.toggle('active-slot', item.dataset.val === activeVal);
  });
}

function setSelectedCountry(country) {
  state.selectedCountry = country;
  document.getElementById('info-country-code').textContent = country.code;
  document.getElementById('info-flag-emoji').textContent = country.flag;

  const phoneInput = document.getElementById('info-phone');
  phoneInput.placeholder = country.mask.replace(/#/g, '9');
  phoneInput.value = applyPhoneMask(phoneInput.value, country.mask);
}

function applyPhoneMask(rawValue, mask)
{
  const digits = String(rawValue || '').replace(/\D/g, '');
  if (!digits) return '';
  let result = '';
  let dIdx = 0;

  for (let i = 0; i < mask.length && dIdx < digits.length; i++) {
    if (mask[i] === '#') {
      result += digits[dIdx++];
    } else {
      result += mask[i];
    }
  }
  // Append any extra digits if user types past standard length
  if (dIdx < digits.length) {
    result += digits.slice(dIdx);
  }
  return result;
}

initApp();