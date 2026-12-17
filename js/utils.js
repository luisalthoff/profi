function buildWheel(colEl, items, formatter = v => v)
{
  colEl.innerHTML = items.map(v => `<div class="wheel-item" data-val="${v}">${formatter(v)}</div>`).join('');
}

function getCardColor()
{
  return getComputedStyle(document.documentElement)
    .getPropertyValue("--card-color")
    .trim();
}

function setCardColor(color)
{
  document.documentElement.style.setProperty("--card-color", color);
  state.cardColor = color;
}