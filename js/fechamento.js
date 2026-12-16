// ============================================================================
// FECHAMENTO, WHATSAPP RECEIPT, AJUSTES, NAVIGATION & BOOTSTRAP
// ============================================================================

function syncFechamentoDefaults()
{
  const now = new Date();
  const curYear = now.getFullYear();
  const curMonth = now.getMonth();
  const lastDay = new Date(curYear, curMonth + 1, 0);

  state.fechamentoYear = curYear;
  state.fechamentoMonth = curMonth;

  document.getElementById('fechamento-start-date').value = formatDateISO(now);
  document.getElementById('fechamento-end-date').value = formatDateISO(lastDay);

  const years = Array.from({ length: 7 }, (_, i) => 2024 + i);
  setWheelValue(document.getElementById('fechamento-month-col'), MONTH_SHORT, MONTH_SHORT[curMonth]);
  setWheelValue(document.getElementById('fechamento-year-col'), years, curYear);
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

function matchesFilterDate(dateStr)
{
  const [y, m] = dateStr.split('-').map(Number);
  if (state.fechamentoMode === 'mes')
  {
    return y === state.fechamentoYear && (m - 1) === state.fechamentoMonth;
  }
  if (state.fechamentoMode === 'ano')
  {
    return y === state.fechamentoYear;
  }
  const start = document.getElementById('fechamento-start-date').value;
  const end = document.getElementById('fechamento-end-date').value;
  if (start && dateStr < start) return false;
  if (end && dateStr > end) return false;
  return true;
}

async function toggleClientMonthPayments(clientKey, monthItemsMap, markPaid)
{
  const entries = Object.entries(monthItemsMap);
  const nowISO = markPaid ? new Date().toISOString() : null;
  const previousPayments = structuredClone(state.payments);
  const recordsToUpsert = [];

  for (const [ periodKey, amount ] of entries)
  {
    const existingIdx = state.payments.findIndex(p => p.client_key === clientKey && p.period_key === periodKey);
    const record =
    {
      client_key: clientKey,
      period_key: periodKey,
      amount,
      paid: markPaid,
      paid_at: nowISO
    };

    if (existingIdx >= 0)
    {
      state.payments[existingIdx] = { ...state.payments[existingIdx], ...record };
    }
    else
    {
      state.payments.push(record);
    }
    recordsToUpsert.push(record);
  }

  renderFechamento();

  const { error } = await sb
    .from('payments')
    .upsert(recordsToUpsert, { onConflict: 'client_key,period_key' });

  if (error)
  {
    console.error('Erro ao salvar pagamento no Supabase:', error.message);
    state.payments = previousPayments;
    renderFechamento();
    alert('Não foi possível salvar o pagamento. Verifique sua conexão.');
  }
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

async function shareReceiptViaWhatsApp(group)
{
  const canvas = document.getElementById('receipt-canvas');
  const ctx = canvas.getContext('2d');
  const h = Math.max(760, 560 + group.items.length * 52);
  canvas.height = h;

  // White background
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 720, h);

  // Top Trainer Header Banner (Matching Screenshot)
  ctx.fillStyle = '#7c6265';
  ctx.fillRect(0, 0, 720, 175);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 38px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(state.settings.trainer_name, 360, 88);
  ctx.font = '18px sans-serif';
  ctx.fillStyle = '#f0e6e7';
  ctx.fillText(state.settings.trainer_subtitle, 360, 125);

  // Period text
  const firstDate = group.items[0] ? formatDateBR(group.items[0].date) : '';
  const lastDate = group.items[group.items.length - 1] ? formatDateBR(group.items[group.items.length - 1].date) : '';
  ctx.fillStyle = '#222222';
  ctx.font = '28px sans-serif';
  ctx.fillText(`Olá ${group.name}, segue resumo das`, 360, 245);
  ctx.fillText(`aulas entre ${firstDate} e ${lastDate}.`, 360, 282);

  // Total Badge
  ctx.fillStyle = '#7c6265';
  ctx.fillRect(145, 315, 430, 64);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText(`Valor total: R$ ${group.total}`, 360, 357);

  // Custom Closing Message from Ajustes
  ctx.fillStyle = '#222222';
  ctx.font = '25px sans-serif';
  const msgLines = state.settings.fechamento_msg.split('\n');
  msgLines.forEach((line, i) => ctx.fillText(line, 360, 430 + i * 34));

  // Itemized Rows
  group.items.forEach((it, idx) => {
    const y = 530 + idx * 50;
    ctx.font = '26px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(it.status, 115, y);
    ctx.fillStyle = '#222222';
    ctx.textAlign = 'left';
    ctx.fillText(formatDateBR(it.date), 165, y);
    ctx.textAlign = 'right';
    ctx.fillText(it.amount > 0 ? `R$ ${it.amount}` : '0', 610, y);
  });

  // Share PNG via Web Share API (opens WhatsApp directly on mobile)
  canvas.toBlob(async (blob) =>
  {
    const file = new File([blob], `fechamento-${group.name}.png`, { type: 'image/png' });
    const textSummary = `Olá ${group.name}, segue o fechamento: Valor total R$ ${group.total}. ${state.settings.fechamento_msg}`;
    if (navigator.canShare && navigator.canShare({ files: [ file ] }))
    {
      await navigator.share({ files: [file], text: textSummary });
    }
    else
    {
      const cleanCode = (group.countryCode || '+55').replace(/\D/g, '');
      const cleanPhone = (group.phone || '').replace(/\D/g, '');
      const fullNumber = cleanPhone ? `${cleanCode}${cleanPhone}` : '';
      const waUrl = 'https://wa.me' + fullNumber + '?text=' + encodeURIComponent(textSummary);
      window.open(waUrl, '_blank');
    }
  }, 'image/png');
}
