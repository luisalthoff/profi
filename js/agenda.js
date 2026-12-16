// ============================================================================
// AGENDA, CALENDAR & AULA AVULSA
// ============================================================================

function updateAgendaHeader()
{
  const titleEl = document.querySelector('#view-agenda .top-bar h1');
  const controlsEl = document.querySelector('.calendar-controls');

  if (controlsEl)
  {
    controlsEl.style.display = state.isCalendarCollapsed ? 'none' : 'flex';
  }

  if (titleEl)
  {
    if (state.isCalendarCollapsed)
    {
      const d = state.selectedDate;
      const dd = String(d.getDate()).padStart(2, '0');
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const yy = String(d.getFullYear()).slice(-2);
      titleEl.innerHTML = `Agenda <small style="font-size: 0.85rem; opacity: 0.9;">- ${dd}/${mm}/${yy}</small>`;
    }
    else
    {
      titleEl.textContent = 'Agenda';
    }
  }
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

async function toggleSessionStatus(sess, isoDate)
{
  if (sess.type === 'single')
  {
    const currentStatus = sess.status || '🟣';
    const currentIdx = AVULSA_STATUS_CYCLE.indexOf(currentStatus);
    const nextIdx = (currentIdx >= 0 ? currentIdx + 1 : 1) % AVULSA_STATUS_CYCLE.length;
    const newStatus = AVULSA_STATUS_CYCLE[nextIdx];

    const scIdx = state.singleClasses.findIndex(sc => sc.id === sess.singleId);
    if (scIdx >= 0) state.singleClasses[scIdx].status = newStatus;

    renderAgendaTimeline();

    const { error } = await sb
      .from('single_classes')
      .update({ status: newStatus })
      .eq('id', sess.singleId);

    if (error)
    {
      console.error('Erro ao atualizar status da aula avulsa:', error.message);
    }
    return;
  }

  const currentStatus = sess.status || '⚪️';
  const currentIdx = STATUS_CYCLE.indexOf(currentStatus);
  const nextIdx = (currentIdx >= 0 ? currentIdx + 1 : 1) % STATUS_CYCLE.length;
  const newStatus = STATUS_CYCLE[nextIdx];
  const chargedPrice = (newStatus === '🟢' || newStatus === '🔴') ? sess.price : 0;
  const existingIdx = state.attendanceLogs.findIndex(l => l.client_id === sess.clientId && l.session_date === isoDate);
  const record =
  {
    client_id: sess.clientId,
    session_date: isoDate,
    session_time: sess.time,
    price: chargedPrice,
    status: newStatus
  };

  if (existingIdx >= 0)
  {
    state.attendanceLogs[existingIdx] = { ...state.attendanceLogs[existingIdx], ...record };
  } else {
    state.attendanceLogs.push(record);
  }

  renderAgendaTimeline();

  const { data: updated, error: updErr } = await sb
    .from('attendance_logs')
    .update({ status: newStatus, price: chargedPrice, session_time: sess.time })
    .eq('client_id', sess.clientId)
    .eq('session_date', isoDate)
    .select();

  if (updErr || !updated || updated.length === 0)
  {
    const { data: inserted, error: insErr } = await sb
      .from('attendance_logs')
      .insert(record)
      .select()
      .single();

    if (insErr)
    {
      console.error('Erro ao salvar presença no Supabase:', insErr.message);
    }
      else if (inserted)
    {
      const idx = state.attendanceLogs.findIndex(l => l.client_id === sess.clientId && l.session_date === isoDate);
      if (idx >= 0) state.attendanceLogs[idx] = inserted;
    }
  }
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

function promptRemoveSingleClass(sess)
{
  state.pendingDeleteSingleId = sess.singleId;
  document.getElementById("avulsa-delete-modal").classList.remove("hidden");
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
