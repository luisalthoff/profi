// ============================================================================
// UTILITIES: OKLCH CONTRAST, DATES, MASKS & WHEEL PICKERS
// ============================================================================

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

function applyPhoneMask(rawValue, mask)
{
  const digits = String(rawValue || '').replace(/\D/g, '');
  if (!digits) return '';
  let result = '';
  let dIdx = 0;

  for (let i = 0; i < mask.length && dIdx < digits.length; i++)
  {
    if (mask[ i ] === '#')
    {
      result += digits[dIdx++];
    }
    else
    {
      result += mask[i];
    }
  }

  if (dIdx < digits.length) { result += digits.slice(dIdx); }
  
  return result;
}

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

function buildWheel(colEl, items, formatter = v => v)
{
  colEl.innerHTML = items.map(v => `<div class="wheel-item" data-val="${v}">${formatter(v)}</div>`).join('');
}

function getWheelValue(colEl, items)
{
  const itemEls = colEl.querySelectorAll('.wheel-item');
  if (!itemEls.length) return items[0];

  const colRect = colEl.getBoundingClientRect();
  const centerY = colRect.top + colRect.height / 2;

  let closestIdx = 0;
  let minDistance = Infinity;

  itemEls.forEach((el, idx) =>
  {
    const rect = el.getBoundingClientRect();
    const itemCenterY = rect.top + rect.height / 2;
    const dist = Math.abs(centerY - itemCenterY);
    if (dist < minDistance)
    {
      minDistance = dist;
      closestIdx = idx;
    }
  });

  return items[closestIdx];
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
