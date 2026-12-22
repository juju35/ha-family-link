// ── Illustrated header ────────────────────────────────────────────────────────
import { FL_APP_COLORS } from "./i18n-helpers.js";

// Night picture: forced by illustration_theme, else Home Assistant's dark theme alone (a light theme keeps the day
// picture after sunset)
export function flIsNight(hass, config) {
  var theme = config?.illustration_theme;
  if (theme === 'night') return true;
  if (theme === 'day') return false;
  return !!hass?.themes?.darkMode;
}

// The child's room, day and night: stars on the wall, the fabric tent with its pennants, the low cupboard, two building
// blocks and a teddy bear.
export function flRoomSvg(night) {
  const k = (day, dark) => (night ? dark : day);
  const star = ([x, y]) => `<path d="M${x} ${y}l1.2 2.8l3 .3l-2.3 2l.7 3l-2.6 -1.6l-2.6 1.6l.7 -3l-2.3 -2l3 -.3Z"/>`;
  return `<g fill="${k("#ffd257", "#ffe9a8")}">${[[230, 10], [258, 4], [296, 12], [318, 3], [372, 14], [398, 5], [420, 16], [276, 22]].map(star).join('')}</g>
    <path d="M228 80L262 14L296 80Z" fill="${k("#fff6e6", "#b8a98c")}"/>
    <path d="M228 80L262 14L268 26L252 80Z" fill="${k("#ff9d7a", "#a85f48")}"/>
    <path d="M296 80L262 14L256 26L276 80Z" fill="${k("#ffb796", "#b87058")}"/>
    <path d="M252 80L262 30L276 80Z" fill="${k("#6b4a3a", "#2e211a")}"/>
    <path d="M258 8L272 34M266 8L252 34" stroke="${k("#a87447", "#6b4d35")}" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M255 80L262 50L272 80Z" fill="#ffd257" opacity=".35"/>
    <path d="M262 9l12 3l-12 4Z" fill="#3fb8e8"/>
    <path d="M250 26Q262 34 276 28" stroke="#fff" stroke-width="0.9" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="254" cy="29" r="1.9" fill="#ff5f8a"/>
    <circle cx="262" cy="31.5" r="1.9" fill="#ffc531"/>
    <circle cx="270" cy="30.5" r="1.9" fill="#3fb8e8"/>
    <rect x="308" y="58" width="112" height="4" fill="${k("#fff", "#aeb8c6")}" rx="1"/>
    <rect x="312" y="62" width="104" height="18" fill="${k("#f3e6d3", "#59636f")}" rx="1"/>
    <rect x="315" y="65" width="48" height="12" fill="#7cc4a4" rx="1"/>
    <rect x="366" y="65" width="48" height="12" fill="#ffb48a" rx="1"/>
    <circle cx="339" cy="71" r="1.5" fill="#fff"/>
    <circle cx="390" cy="71" r="1.5" fill="#fff"/>
    <circle cx="410" cy="52" r="6" fill="#ff7a90"/>
    <circle cx="406" cy="46" r="2.6" fill="#ff7a90"/>
    <circle cx="414" cy="46" r="2.6" fill="#ff7a90"/>
    <circle cx="408" cy="51" r="0.9" fill="#24384f"/>
    <circle cx="412" cy="51" r="0.9" fill="#24384f"/>
    <rect x="302" y="68" width="11" height="12" fill="#ffc531" rx="1.5"/>
    <rect x="304" y="57" width="11" height="11" fill="#ef5b4a" rx="1.5"/>`;
}

// The header picture, 230 × 80 (x 200 to 430), drawn from the right of the banner: the child's room and, on the cupboard,
// the child's phone on its dock or tablet (apps, or the lock / bedtime / school screen) and an hourglass for the time left.
// `st`: { kind: 'phone' | 'tablet', status, restricted, ratio (share of the day's time left, or null) }.
// `uid` keeps each card's clip-path apart when several cards share a page.
export function flSceneSvg(uid, st, night) {
  var tablet = st.kind === 'tablet';
  var active = !st.restricted && (st.status === 'tracked' || st.status === 'attention');
  var off = !st.restricted && !active;
  // Screen box in the device's local frame (device stands on the shelf at y 0)
  var sw = tablet ? 38 : 20;
  var sh = tablet ? 24 : 31;
  var sx = -sw / 2;
  var sy = tablet ? -28.5 : -36;
  var body = tablet
    ? '<rect class="fl-dev" x="-22" y="-31" width="44" height="29" rx="3.5"/><rect class="fl-dev" x="-7" y="-2.5" width="14" height="2.5" rx="1"/>'
    : '<rect class="fl-dev" x="-12.5" y="-39.5" width="25" height="39.5" rx="4.5"/><rect class="fl-notch" x="-3" y="-38.2" width="6" height="1.1" rx=".55"/>';
  var screen;
  if (active) {
    var cols = tablet ? 4 : 2;
    var tiles = [];
    for (var i = 0; i < cols * 2; i++) {
      var tx = sx + (tablet ? 4 : 3) + (i % cols) * (tablet ? 8 : 8);
      var ty = sy + 4 + Math.floor(i / cols) * 8;
      tiles.push(`<rect class="fl-tile" x="${tx}" y="${ty}" width="6" height="6" rx="1.5" style="fill:${FL_APP_COLORS[i % FL_APP_COLORS.length]};animation-delay:${(i * 0.3).toFixed(1)}s"/>`);
    }
    var ratio = st.ratio === null || st.ratio === undefined ? null : Math.max(0, Math.min(1, st.ratio));
    var bar =
      ratio === null
        ? ''
        : `<rect class="fl-track" x="${sx + 3}" y="${sy + sh - 4.5}" width="${sw - 6}" height="2" rx="1"/><rect class="fl-bar" x="${sx + 3}" y="${sy + sh - 4.5}" width="${Math.max(1.5, (sw - 6) * ratio).toFixed(1)}" height="2" rx="1"/>`;
    screen = `<rect class="fl-screen" x="${sx}" y="${sy}" width="${sw}" height="${sh}" rx="1.5"/><g clip-path="url(#fl-clip-${uid})">${tiles.join('')}${bar}<rect class="fl-scan" x="${sx}" y="${sy - 8}" width="${sw}" height="8"/></g>`;
  } else if (st.restricted) {
    var cx = 0;
    var cy = sy + sh / 2;
    var sign;
    if (st.restricted === 'bedtime') sign = `<path class="fl-moon" d="M${cx + 1.5} ${cy - 5}a5 5 0 1 0 3.6 8.4 4 4 0 1 1-3.6-8.4z"/>`;
    else if (st.restricted === 'schooltime')
      sign = `<g class="fl-cap" transform="translate(${cx} ${cy})"><path d="M-6 -1.5 0 -4.5 6 -1.5 0 1.5z"/><path d="M-3.5 0v2.6c2 1.4 5 1.4 7 0V0" fill="none" stroke-width="1.2"/></g>`;
    else
      sign = `<g transform="translate(${cx} ${cy})"><rect class="fl-lock" x="-4" y="-1" width="8" height="7" rx="1"/><path class="fl-shackle" d="M-2.6 -1v-2a2.6 2.6 0 0 1 5.2 0v2"/></g>`;
    screen = `<rect class="fl-screen off" x="${sx}" y="${sy}" width="${sw}" height="${sh}" rx="1.5"/>${sign}`;
  } else {
    var oy = sy + sh / 2;
    screen = `<rect class="fl-screen dead" x="${sx}" y="${sy}" width="${sw}" height="${sh}" rx="1.5"/><g class="fl-offline" transform="translate(0 ${oy})"><circle r="4.5"/><path d="M-3.2 -3.2 3.2 3.2"/></g>`;
  }
  // Hourglass: sand on top for the time left, all down once it is spent
  var top = active ? (st.ratio === null || st.ratio === undefined ? 0.6 : Math.max(0, Math.min(1, st.ratio))) : 0;
  var th = (9 * top).toFixed(1);
  var bh = (8 * (1 - top) + 1.5).toFixed(1);
  var hourglass = `<g transform="translate(385 43.6) scale(1.15)"><rect class="fl-wood" x="-9" y="-13.2" width="18" height="2.4" rx=".8"/><rect class="fl-wood" x="-9" y="10.8" width="18" height="2.4" rx=".8"/>
      <path class="fl-glass" d="M-6 -12h12M-6 12h12M-5 -12q0 8 5 12q-5 4-5 12M5 -12q0 8-5 12q5 4 5 12"/>
      ${top > 0 ? `<path class="fl-sand" d="M${-(4 * top).toFixed(2)} ${(-1 - 9 * top).toFixed(2)}h${(8 * top).toFixed(2)}l${-(4 * top).toFixed(2)} ${th}z"/>` : ''}
      <path class="fl-sand" d="M-${(bh * 0.55).toFixed(2)} 10.5h${(bh * 1.1).toFixed(2)}l-${(bh * 0.55).toFixed(2)} -${bh}z"/>
      ${active ? '<path class="fl-grain" d="M0 0v10"/>' : ''}
    </g>`;
  return `<svg class="fl-scene" viewBox="200 0 230 80" preserveAspectRatio="xMaxYMax slice" aria-hidden="true" focusable="false">
    <defs><clipPath id="fl-clip-${uid}"><rect x="${sx}" y="${sy}" width="${sw}" height="${sh}" rx="1.5"/></clipPath></defs>
    ${flRoomSvg(night)}
    ${tablet ? '' : '<rect x="334" y="53.5" width="26" height="4.5" rx="2" fill="#59636f"/>'}
    <g class="fl-device${off ? ' dim' : ''}" transform="${tablet ? 'translate(344 58) scale(1.2)' : 'translate(347 54.5) scale(1.12)'}">${body}${screen}</g>
    ${hourglass}
  </svg>`;
}

// The picture fades in right of the header's text, whatever its length and the card's width: --sf0 and --sf1 are where
// the fade starts and ends in the picture. `limit`: the share of the picture the text may cover at most.
export const fitScene = (root, text, limit) => {
  const banner = root?.querySelector?.(".banner");
  const box = banner?.querySelector?.(".fl-scene")?.getBoundingClientRect?.();
  if (!box?.width || !banner.style?.setProperty) return;
  let end = 0;
  for (const n of banner.querySelectorAll(text)) {
    const range = document.createRange();
    range.selectNodeContents(n);
    end = Math.max(end, Math.min(n.getBoundingClientRect().right, range.getBoundingClientRect().right));
  }
  const from = Math.round(Math.min(Math.max(end - box.left - 4, 0), box.width * limit));
  banner.style.setProperty("--sf0", `${from}px`);
  banner.style.setProperty("--sf1", `${from + Math.round(box.width * 0.15)}px`);
};
