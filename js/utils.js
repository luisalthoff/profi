function buildWheel(colEl, items, formatter = v => v)
{
  colEl.innerHTML = items.map(v => `<div class="wheel-item" data-val="${v}">${formatter(v)}</div>`).join('');
}