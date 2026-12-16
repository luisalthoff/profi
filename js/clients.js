// ============================================================================
// CLIENTES LIST & INFO (ADD / EDIT CLIENT)
// ============================================================================

function setSelectedCountry(country)
{
  state.selectedCountry = country;
  document.getElementById('info-country-code').textContent = country.code;
  document.getElementById('info-flag-emoji').textContent = country.flag;

  const phoneInput = document.getElementById('info-phone');
  phoneInput.placeholder = country.mask.replace(/#/g, '9');
  phoneInput.value = applyPhoneMask(phoneInput.value, country.mask);
}

function renderCountryDropdown()
{
  const dropdown = document.getElementById('country-dropdown');
  dropdown.innerHTML = COUNTRIES.map((c, idx) =>
  {
    const isSelected = c.name === state.selectedCountry.name && c.code === state.selectedCountry.code;
    return `
      <button type="button" class="country-option" data-idx="${idx}">
        <span class="country-check">${isSelected ? '✓' : ''}</span>
        <span class="country-flag">${c.flag}</span>
        <span class="country-label">${c.code} &nbsp;${c.name}</span>
      </button>
    `;
  }).join('');

  dropdown.querySelectorAll('.country-option').forEach(opt =>
  {
    opt.addEventListener('click', (e) =>
    {
      e.stopPropagation();
      const chosen = COUNTRIES[Number(opt.dataset.idx)];
      setSelectedCountry(chosen);
      dropdown.classList.add('hidden');
    });
  });
}

function renderClientesList()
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

      const { error } = await sb.from('clients').delete().eq('id', id);
      if (error) {
        state.clients = previousClients;
        renderAll();
        alert('Erro ao excluir aluno. Verifique sua conexão.');
      }
    });
  });
}

function openInfoScreen(clientId = null)
{
  state.editingClientId = clientId;
  const client = clientId ? state.clients.find(c => c.id === clientId) : null;
  const foto = document.getElementById('info-foto');
  const matchedCountry = (client && client.country_code) ? (COUNTRIES.find(c => c.code === client.country_code) || COUNTRIES[0]) : COUNTRIES[0];

  setSelectedCountry(matchedCountry);
  document.getElementById('info-name').value = client ? client.name : '';
  document.getElementById('info-phone').value = client ? applyPhoneMask(client.phone || '', matchedCountry.mask) : '';
  document.getElementById('country-dropdown').classList.add('hidden');
  document.getElementById('info-rate').value = client ? client.hourly_rate : state.settings.default_price;
  state.selectedColor = client ? client.card_color : '#00B2E3';
  setCssSelectedColor(client ? client.card_color : getCssSelectedColor());

  const colorInput = document.getElementById('info-color-input');
  const colorBtn = document.getElementById('info-color-btn');
  colorInput.value = state.selectedColor;
  colorBtn.style.background = state.selectedColor;
  foto.style.background = state.selectedColor;

  const days = state.settings.show_weekends ? ['SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SAB', 'DOM'] : ['SEG', 'TER', 'QUA', 'QUI', 'SEX'];
  const sched = client?.weekly_schedule || {};

  const box = document.getElementById('info-weekdays-box');

  box.innerHTML = days.map(day =>
  {
    const activeTime = sched[day] || '';
    const displayTime = activeTime || '12:00';
    return `
      <div class="schedule-day-row" data-day="${day}" data-time="${displayTime}">
        <button type="button" class="day-pill-btn ${activeTime ? 'active' : ''}">${day}</button>
        <button type="button" class="day-time-badge ${activeTime ? '' : 'hidden'}">${displayTime}</button>
      </div>
    `;
  }).join('');

  box.querySelectorAll('.schedule-day-row').forEach(row =>
  {
    const dayBtn = row.querySelector('.day-pill-btn');
    const timeBadge = row.querySelector('.day-time-badge');

    dayBtn.addEventListener('click', () =>
    {
      const isNowActive = dayBtn.classList.toggle('active');
      timeBadge.classList.toggle('hidden', !isNowActive);
      if (isNowActive) {openDayTimeWheel(row);}
    });

    timeBadge.addEventListener('click', () => {openDayTimeWheel(row);});
  });

  showView('view-info');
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

function openDayTimeWheel(row)
{
  // Remove highlight from any previously active badge first
  document.querySelectorAll('.day-time-badge.editing').forEach(b => b.classList.remove('editing'));

  state.activeScheduleRow = row;
  const dayName = row.dataset.day;
  const currentTime = row.dataset.time || '12:00';

  const badge = row.querySelector('.day-time-badge');
  if (badge) badge.classList.add('editing');

  const timeModal = document.getElementById('time-wheel-modal');
  const sharedWheelCol = document.getElementById('shared-day-wheel-col');

  timeModal.classList.remove('hidden');
  requestAnimationFrame(() =>
  {
    setWheelValue(sharedWheelCol, WHEEL_TIMES, currentTime, 36);
    highlightCenterWheelItem(sharedWheelCol, currentTime);
  });
}
