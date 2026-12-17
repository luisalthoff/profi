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
  state.cardColor = client ? client.card_color : '#00B2E3';
  setCardColor(client ? client.card_color : getCardColor());

  const colorInput = document.getElementById('info-color-input');
  const colorBtn = document.getElementById('info-color-btn');
  colorInput.value = state.cardColor;
  colorBtn.style.background = state.cardColor;
  foto.style.background = state.cardColor;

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
