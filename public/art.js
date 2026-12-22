// Every illustration on the page, drawn as SVG. Class names here are animated in style.css.

const C = {
  red: '#dc2626', redDark: '#a81a1a', gold: '#ffc53d', goldDark: '#d98e04', pine: '#1b7a57', pineDark: '#0f5a40',
  night: '#0f4252', fur: '#a9693a', furLight: '#dcab7a', furDark: '#7a4623', snow: '#ffffff', ice: '#d3e8ee', ink: '#1d2b36',
};
const times = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');

/* ---------- Ornaments: 40 x 48, hanging from (20, 2) ---------- */

const starPath = (cx, cy, R, r) => 'M' + times(10, i => {
  const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r : R;
  return `${i ? 'L' : ''}${(cx + q * Math.cos(a)).toFixed(1)} ${(cy + q * Math.sin(a)).toFixed(1)}`;
}) + 'Z';

const hook = `<path d="M20 2v8" stroke="${C.gold}" stroke-width="2"/>`;
const ORNAMENTS = {
  bauble: `${hook}<rect x="15.500" y="8" width="9" height="6" rx="1.500" fill="${C.gold}"/><circle cx="20" cy="30" r="16" fill="${C.red}"/><path d="M4.300 27c10 5 21.400 5 31.400 0a16 16 0 0 1 0 6.500c-10 5-21.400 5-31.400 0a16 16 0 0 1 0-6.500z" fill="#fff"/><path d="M31 18.500a16 16 0 0 1-9 27.300c9-5 12-17 9-27.300z" fill="#000" opacity=".16"/><ellipse cx="13" cy="21" rx="2.800" ry="4" transform="rotate(35 13 21)" fill="#fff" opacity=".75"/>`,
  star: `${hook}<path d="${starPath(20, 28, 18, 8.500)}" fill="${C.gold}" stroke="${C.gold}" stroke-width="3" stroke-linejoin="round"/><path d="M20 10L25 21.100 37.100 22.400 28.100 30.600 30.600 42.600 20 36.500Z" fill="${C.goldDark}" opacity=".45"/>`,
  cane: `<path d="M12 45V17a8.500 8.500 0 0 1 17 0v5" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round"/><path d="M12 45V17a8.500 8.500 0 0 1 17 0v5" fill="none" stroke="${C.red}" stroke-width="9" stroke-dasharray="6 6"/><path d="M5 27l14 0-3 8-4-4-5 4z" fill="${C.pine}"/>`,
  bell: `${hook}<circle cx="20" cy="41" r="4.500" fill="${C.goldDark}"/><path d="M20 9c9 0 11 8 11.500 15 .4 7 2.500 9 5.500 13H3c3-4 5.100-6 5.500-13C9 17 11 9 20 9z" fill="${C.gold}"/><path d="M23 9.400c6 1.600 8 8.600 8.500 14.600.4 7 2.500 9 5.500 13H27c1-10 .5-20-4-27.600z" fill="${C.goldDark}" opacity=".45"/><path d="M20 10c-5-6-11-4-10 0s6 3 10 0c4 3 9 4 10 0s-5-6-10 0z" fill="${C.red}"/>`,
  ginger: `<path d="M20 25v9M9 26h22M20 33l-7 10M20 33l7 10" stroke="#b86f33" stroke-width="10" stroke-linecap="round" fill="none"/><circle cx="20" cy="13" r="10" fill="#b86f33"/><circle cx="16.500" cy="11.500" r="1.600" fill="${C.ink}"/><circle cx="23.500" cy="11.500" r="1.600" fill="${C.ink}"/><path d="M15.500 16q4.500 4 9 0" stroke="#fff" stroke-width="1.800" fill="none" stroke-linecap="round"/><circle cx="20" cy="26" r="1.900" fill="${C.red}"/><circle cx="20" cy="33" r="1.900" fill="${C.pine}"/><path d="M6.500 22.500v7M33.500 22.500v7" stroke="#fff" stroke-width="1.800" stroke-linecap="round"/>`,
  flake: `${hook}<g stroke="#e8f8fd" stroke-width="3" stroke-linecap="round" fill="none">${times(6, i => `<path d="M20 28V11M20 17l-4.500-4M20 17l4.500-4" transform="rotate(${i * 60} 20 28)"/>`)}</g><circle cx="20" cy="28" r="3.500" fill="#9fd8e8"/>`,
};
export const ORNAMENT_NAMES = { bauble: 'Bauble', star: 'Star', cane: 'Candy cane', bell: 'Bell', ginger: 'Gingerbread', flake: 'Snowflake' };
export const ornament = type => `<svg viewBox="0 0 40 48" aria-hidden="true">${ORNAMENTS[type]}</svg>`;

/* ---------- Small icons, one stroke style ---------- */

const icon = body => `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
export const icons = {
  soundOff: icon('<path d="M9 18V6l10-2v12"/><circle cx="6.500" cy="18" r="2.500"/><circle cx="16.500" cy="16" r="2.500"/><path d="M3 3l18 18"/>'),
  soundOn: icon('<path d="M9 18V6l10-2v12"/><circle cx="6.500" cy="18" r="2.500"/><circle cx="16.500" cy="16" r="2.500"/>'),
  pause: icon('<path d="M8 5v14M16 5v14"/>'),
  search: icon('<circle cx="10.500" cy="10.500" r="6.500"/><path d="M20 20l-4.800-4.800"/>'),
  play: icon('<path d="M7 4.500l12 7.500-12 7.500z"/>'),
  idea: icon('<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.500 10.900c.6.500.5 1.100.5 2.100h6c0-1-.1-1.600.5-2.100A6 6 0 0 0 12 3z"/>'),
};

/* ---------- Trees ---------- */

// One layer of a tree: curved sides and a scalloped hem.
const layer = (cx, top, bottom, w, n, fill, shade) => {
  const mid = top + (bottom - top) * .6, d = 2 * w / n, dip = d * .55;
  const hem = times(n, () => `q${(-d / 2).toFixed(1)} ${dip.toFixed(1)} ${(-d).toFixed(1)} 0`);
  return `<path d="M${cx} ${top}Q${cx + w * .35} ${mid} ${cx + w} ${bottom}${hem}Q${cx - w * .35} ${mid} ${cx} ${top}Z" fill="${fill}"/>`
    + `<path d="M${cx} ${top}Q${cx + w * .35} ${mid} ${cx + w} ${bottom}L${cx + w * .3} ${bottom}Q${cx + w * .2} ${mid} ${cx} ${top}Z" fill="${shade}" opacity=".55"/>`;
};
const pine = (x, base, s, fill = C.pine, shade = C.pineDark, delay = null) => `<g transform="translate(${x} ${base}) scale(${s})"><g${delay === null ? '' : ` class="sway" style="animation-delay:${delay}s"`}>
  <rect x="-6" y="-16" width="12" height="18" fill="#7a4a2b"/>
  ${layer(0, -74, -14, 42, 5, fill, shade)}${layer(0, -104, -44, 34, 4, fill, shade)}${layer(0, -130, -78, 24, 3, fill, shade)}
  <path d="M0-131q7 14 12 21-6 4-9-2-4 6-8 0-3 5-7 1 6-7 12-20z" fill="#fff"/><path d="M34-46q-9 6-15-1-6 7-13 0M42-16q-9 7-17-1" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none" opacity=".9"/></g></g>`;

const gift = (x, y, w, h, c, r) => `<g><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${c}"/><rect x="${x + w * .68}" y="${y}" width="${w * .32}" height="${h}" rx="3" fill="#000" opacity=".12"/><path d="M${x + w / 2} ${y}v${h}M${x} ${y + h * .42}h${w}" stroke="${r}" stroke-width="${w * .13}"/><path d="M${x + w / 2} ${y}c-${w * .4}-${w * .45}-${w * .5} ${w * .02} 0 0c${w * .5} ${w * .02} ${w * .4}-${w * .45} 0 0z" fill="none" stroke="${r}" stroke-width="${w * .09}"/></g>`;
export const looseGift = () => {
  const [c, r] = [[C.red, C.gold], [C.pine, '#fff'], [C.gold, C.red], ['#fff', C.red]][Math.floor(Math.random() * 4)];
  return `<svg viewBox="0 0 60 110" aria-hidden="true"><path d="M4 34C6-6 54-6 56 34q-6-7-13 0-6-7-13 0-7-7-13 0-7-7-13 0z" fill="${C.red}"/><path d="M17 34C18 4 26 2 30 1c4 1 12 3 13 33q-6-7-13 0-7-7-13 0z" fill="#fff"/><path d="M4 34l22 34M56 34L34 68M30 34v34" stroke="#fff" stroke-width="1.500"/>${gift(14, 68, 32, 32, c, r)}</svg>`;
};

/* ---------- First screen ---------- */

const house = ({ x, base, w, h, wall, side, door, d = 0 }) => {
  const top = base - h, cx = x + w / 2, peak = top - w * .5, n = 6, step = (w + 36) / n;
  const win = (wx, wy, i) => `<g class="window" style="animation-delay:${-(i * 2.300 + d)}s"><rect x="${wx - 4}" y="${wy - 4}" width="34" height="38" rx="4" fill="${side}"/><rect x="${wx}" y="${wy}" width="26" height="30" rx="2" fill="#ffd769"/><path d="M${wx + 13} ${wy}v30M${wx} ${wy + 14}h26" stroke="${side}" stroke-width="3"/><path d="M${wx - 6} ${wy + 36}h38" stroke="#fff" stroke-width="7" stroke-linecap="round"/></g>`;
  return `<g><g>${times(3, i => `<circle class="smoke" style="animation-delay:${-i * 1.600 - d}s" cx="${x + w * .78}" cy="${peak + 6}" r="11" fill="#eaf6f8"/>`)}</g>
    <rect x="${x + w * .7}" y="${peak + 10}" width="22" height="50" fill="${side}"/><rect x="${x + w * .7 - 4}" y="${peak + 4}" width="30" height="10" rx="5" fill="#fff"/>
    <path d="M${x} ${base}V${top}L${cx} ${peak + 10}L${x + w} ${top}V${base}Z" fill="${wall}"/><path d="M${x + w} ${base}V${top}L${cx} ${peak + 10}L${cx + w * .22} ${top}V${base}Z" fill="${side}" opacity=".45"/>
    <path d="M${x - 18} ${top + 8}L${cx} ${peak - 8}L${x + w + 18} ${top + 8}${times(n, () => `q${-step / 2} ${step * .55} ${-step} 0`)}Z" fill="#fff"/><path d="M${x + w + 18} ${top + 8}L${cx} ${peak - 8}L${cx + w * .24} ${top + 8}Z" fill="${C.ice}"/>
    ${win(x + w * .13, top + 30, 0)}${win(x + w * .87 - 26, top + 30, 1)}
    <path d="M${cx - 17} ${base}v-48a17 17 0 0 1 34 0v48z" fill="${door}"/><circle cx="${cx}" cy="${base - 44}" r="9" fill="none" stroke="${C.pine}" stroke-width="5"/><circle cx="${cx}" cy="${base - 36}" r="3" fill="${C.red}"/><circle cx="${cx + 11}" cy="${base - 22}" r="2.500" fill="${C.gold}"/></g>`;
};

const ball = (cy, r) => `<circle cy="${cy}" r="${r}" fill="${C.ice}"/><circle cx="${-r * .08}" cy="${cy - r * .06}" r="${r * .91}" fill="#fff"/>`;
const snowman = (x, y) => `<g transform="translate(${x} ${y})"><ellipse cx="6" cy="2" rx="66" ry="9" fill="${C.ice}"/><g id="snowman" class="snowman" role="button" tabindex="0" aria-label="Say hello to the snowman">
  <path d="M-34-128L-80-150M-62-141l-14 14M-64-142l-8-18" stroke="#7a4a2b" stroke-width="5" stroke-linecap="round"/>
  <g class="wave"><path d="M34-128L80-164M64-151l18 3M66-153l-2-19" stroke="#7a4a2b" stroke-width="5" stroke-linecap="round"/></g>
  ${ball(-46, 54)}${ball(-122, 40)}<circle cy="-118" r="4" fill="${C.ink}"/><circle cy="-100" r="4" fill="${C.ink}"/><circle cy="-62" r="4" fill="${C.ink}"/>${ball(-180, 30)}
  <path d="M10-146l22 42-17 6L-2-142z" fill="${C.redDark}"/><path d="M-27-160Q0-142 27-160l4 11Q0-128-31-149z" fill="${C.red}"/><path d="M-12-150l-2 12M4-149l0 13M18-153l3 12" stroke="#fff" stroke-width="4"/>
  <g data-eyes="3"><circle cx="-11" cy="-188" r="4" fill="${C.ink}"/><circle cx="11" cy="-188" r="4" fill="${C.ink}"/></g><circle cx="-17" cy="-175" r="4.500" fill="#ffb3b3"/><circle cx="18" cy="-175" r="4.500" fill="#ffb3b3"/>
  <path d="M-1-184l33 7-33 5z" fill="#f98b2b"/><path d="M-9-168q9 8 18 0" stroke="${C.ink}" stroke-width="2.500" stroke-linecap="round" fill="none"/>
  <g class="hat"><rect x="-21" y="-250" width="42" height="42" rx="5" fill="${C.ink}"/><rect x="-21" y="-222" width="42" height="10" fill="${C.red}"/><rect x="-32" y="-213" width="64" height="9" rx="4.500" fill="${C.ink}"/><path d="M8-217q8-12 16-7-2 9-16 7zM8-217q-4-12 4-16 6 6-4 16z" fill="${C.pine}"/><circle cx="8" cy="-216" r="4" fill="${C.red}"/></g></g></g>`;

const penguin = `<g class="slide"><g class="bob"><path d="M4 26C-4 8 30-4 62 2c26 5 34 22 26 30-10 8-70 10-84-6z" fill="${C.ink}"/><path d="M14 28C26 16 60 14 84 26c-2 10-58 14-70 2z" fill="#fff"/><path d="M34 12C24-6 10-10 6-8c0 10 12 20 26 26z" fill="#33475a"/><circle cx="80" cy="14" r="17" fill="${C.ink}"/><path d="M80 8c10-2 17 4 16 11-5 7-15 8-20 3-3-5 0-12 4-14z" fill="#fff"/><circle cx="86" cy="12" r="3" fill="${C.ink}"/><path d="M94 14l13 5-13 4z" fill="#f98b2b"/><path d="M60 4l12 26" stroke="${C.red}" stroke-width="8" stroke-linecap="round"/><path d="M6 24l-16-4 3 9-6 6 17-3z" fill="#f98b2b"/></g></g>`;

const lamp = (x, y) => `<g transform="translate(${x} ${y})"><circle class="glow" cy="-112" r="46" fill="url(#lampGlow)"/><path d="M0 0v-96" stroke="${C.ink}" stroke-width="6"/><path d="M-12-98h24l-4-28h-16z" fill="#ffe08a"/><path d="M-14-96h28M-11-127h22" stroke="${C.ink}" stroke-width="5" stroke-linecap="round"/><path d="M-13-129Q0-144 13-129z" fill="#fff"/><path d="M-3-74l-16-6 4 9-4 8zM3-74l16-6-4 9 4 8z" fill="${C.red}"/><circle cy="-73" r="4" fill="${C.redDark}"/></g>`;

export const scene = () => `<svg viewBox="0 0 1440 620" aria-hidden="false" role="group" aria-label="A snowy village">
  <defs><radialGradient id="lampGlow"><stop stop-color="#ffe08a" stop-opacity=".8"/><stop offset="1" stop-color="#ffe08a" stop-opacity="0"/></radialGradient></defs>
  <g data-depth="6"><path d="M-60 424C180 344 380 420 640 400S1100 320 1500 392V640H-60z" fill="#5aa3ae"/>${times(13, i => pine(30 + i * 118 + (i % 3) * 14, 412 + Math.sin(i * 1.100) * 16, .42 + (i % 3) * .07, '#3e8a94', '#2f7580'))}</g>
  <g data-depth="12"><path d="M-60 500C240 424 480 476 760 462S1200 396 1500 456V640H-60z" fill="#b5dbe1"/>
    ${pine(1062, 500, 1, C.pine, C.pineDark, -1)}${pine(1392, 520, 1.150, C.pine, C.pineDark, -3)}
    ${house({ x: 880, base: 552, w: 160, h: 112, wall: '#e2513f', side: '#8f2a24', door: '#fff3dc', d: .4 })}
    ${house({ x: 1088, base: 544, w: 140, h: 100, wall: '#f4b63f', side: '#b06a12', door: C.red, d: 1.100 })}
    ${house({ x: 1262, base: 556, w: 118, h: 84, wall: '#3f9c86', side: '#1c5f52', door: '#fff3dc', d: 2 })}
    ${pine(836, 552, .9, C.pine, C.pineDark, -2)}</g>
  <path d="M-60 572C260 512 520 560 800 548S1240 520 1500 548V640H-60z" fill="#fff"/><path d="M-60 612C300 560 640 606 900 590S1300 574 1500 592V640H-60z" fill="#e6f3f6"/>
  <g transform="translate(0 572)">${penguin}</g>
  ${lamp(1060, 566)}${snowman(716, 578)}${gift(800, 548, 36, 36, C.red, C.gold)}${gift(828, 558, 28, 28, C.pine, '#fff')}
  ${pine(8, 606, 1.250, C.pine, C.pineDark, -1.500)}${pine(588, 590, .85, '#23906a', C.pineDark, -4)}</svg>`;

const deer = (x, y, i, lead) => `<g transform="translate(${x} ${y})"><g class="gallop" style="animation-delay:${-i * .150}s">
  <g stroke="${C.furDark}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" fill="none"><path class="leg back" d="M34 58L22 74L32 88"/><path class="leg front" d="M66 58L82 68L78 84"/></g>
  <path d="M22 44q-11-2-13-10 11-1 17 7z" fill="${C.furLight}"/><path d="M20 52C18 38 32 36 48 38c12 1 18-8 26-17l17 9c-4 15-8 31-21 35-18 6-46 4-50-13z" fill="${C.fur}"/><path d="M26 60c12 5 30 6 44 1 6-3 10-8 13-15-1 12-6 20-13 22-16 5-36 3-44-8z" fill="${C.furDark}" opacity=".35"/>
  <path d="M78 18q-12-4-15-12 13 0 20 7z" fill="${C.furLight}"/><path d="M82 16C79 7 84 1 81-8M81 4q9-1 10-11M81 9q-9-3-10-12" stroke="${C.furDark}" stroke-width="3.500" stroke-linecap="round" fill="none"/>
  <ellipse cx="93" cy="24" rx="15" ry="9.500" transform="rotate(16 93 24)" fill="${C.fur}"/><circle cx="91" cy="20" r="2.200" fill="${C.ink}"/><circle cx="107" cy="28" r="${lead ? 5.500 : 3.500}" fill="${lead ? '#ff3b30' : C.ink}"/>${lead ? '<circle class="glow" cx="107" cy="28" r="14" fill="#ff3b30" opacity=".35"/>' : ''}
  <path d="M71 28l15 13" stroke="${C.red}" stroke-width="6"/><circle cx="80" cy="41" r="4.500" fill="${C.gold}"/>
  <g stroke="${C.fur}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" fill="none"><path class="leg front" style="animation-delay:-.300s" d="M62 60L70 76L62 90"/><path class="leg back" style="animation-delay:-.300s" d="M28 58L30 76L20 88"/></g></g></g>`;

export const sleigh = () => `<svg viewBox="0 0 600 190" aria-hidden="true"><path d="M178 92Q240 66 316 98T436 98T550 98" stroke="${C.gold}" stroke-width="2.500" fill="none"/>
  <g transform="translate(6 54)"><path d="M18 44C2 10 28-16 52-9c26-8 42 22 32 55z" fill="#8a5a34"/><path d="M52-9c26-8 42 22 32 55H62C70 20 66 4 52-9z" fill="#6b4224"/>${gift(22, -26, 26, 24, C.pine, C.gold)}${gift(50, -22, 22, 20, '#fff', C.red)}
  <path d="M90 62c-3-36 12-52 32-52s34 20 32 54z" fill="${C.red}"/><path d="M134 14c14 8 20 24 20 50h-16c4-20 2-38-4-50z" fill="${C.redDark}"/><path d="M121 12v50" stroke="#fff" stroke-width="7"/>
  <g class="wave"><path d="M142 32L164 8" stroke="${C.red}" stroke-width="13" stroke-linecap="round"/><path d="M160 13l6-7" stroke="#fff" stroke-width="14"/><circle cx="169" cy="2" r="8" fill="${C.pine}"/></g>
  <circle cx="124" cy="-6" r="16" fill="#ffd2b0"/><path d="M107-6c-1 24 8 34 18 34s18-10 17-34c-8 9-27 9-35 0z" fill="#fff"/><circle cx="118" cy="-6" r="2" fill="${C.ink}"/><circle cx="131" cy="-6" r="2" fill="${C.ink}"/><circle cx="125" cy="0" r="3.500" fill="#f08a7a"/><path d="M107-12C108-34 126-42 152-28c-9 2-11 9-11 16z" fill="${C.red}"/><rect x="103" y="-17" width="42" height="9" rx="4.500" fill="#fff"/><circle cx="153" cy="-26" r="6.500" fill="#fff"/>
  <path d="M46 118v-18M142 118v-18M12 118h166q30 0 26-32" stroke="${C.gold}" stroke-width="6" stroke-linecap="round" fill="none"/><path d="M10 40C4 76 14 106 48 106h94c32 0 46-20 48-54-16 12-38 14-60 10C98 56 84 42 74 24 60 42 30 46 10 40z" fill="${C.red}"/><path d="M14 80c5 17 16 26 34 26h94c22 0 36-10 43-26-14 8-32 10-56 10H52c-16 0-30-3-38-10z" fill="${C.redDark}"/><path d="M10 40c20 6 50 2 64-16 10 18 24 32 56 38 22 4 44 2 60-10" stroke="${C.gold}" stroke-width="6" stroke-linecap="round" fill="none"/></g>
  ${deer(228, 62, 0)}${deer(348, 62, 1)}${deer(468, 62, 2, true)}</svg>`;

/* ---------- Letter ---------- */

export const reindeer = () => {
  const half = `<path d="M92 66C72 52 60 40 60 12M68 44C54 42 46 34 44 20M61 26C56 18 58 12 62 8" stroke="${C.furDark}" stroke-width="9" stroke-linecap="round" fill="none"/><g class="ear"><path d="M80 88C52 90 38 80 34 66c22-4 42 4 50 16z" fill="${C.fur}"/><path d="M74 84C56 84 48 78 44 71c14-1 26 4 32 11z" fill="#f0b9a0"/></g>${[[44, 20, C.gold], [60, 12, C.red], [68, 44, '#7fe0c0']].map(([x, y, c], i) => `<circle class="blink" style="animation-delay:${-i * .5}s" cx="${x}" cy="${y}" r="7" fill="${c}"/>`).join('')}`;
  return `<svg viewBox="0 0 240 190" aria-hidden="true"><defs><radialGradient id="noseGlow"><stop stop-color="#ff5a4d" stop-opacity=".95"/><stop offset="1" stop-color="#ff5a4d" stop-opacity="0"/></radialGradient></defs>
  <g class="nod">${half}<g transform="translate(240) scale(-1 1)">${half}</g>
  <path d="M120 52c38 0 56 26 54 60-2 40-22 70-54 70s-52-30-54-70c-2-34 16-60 54-60z" fill="${C.fur}"/><path d="M120 52c38 0 56 26 54 60-2 40-22 70-54 70 26-22 34-86 0-130z" fill="${C.furDark}" opacity=".22"/><path d="M106 54q14 18 28 0-4-10-14-10t-14 10z" fill="${C.furLight}"/>
  <ellipse cx="120" cy="150" rx="42" ry="34" fill="${C.furLight}"/>
  <g class="lids"><ellipse cx="96" cy="102" rx="13" ry="15" fill="#fff"/><ellipse cx="144" cy="102" rx="13" ry="15" fill="#fff"/><g data-eyes="6"><circle cx="96" cy="103" r="7" fill="${C.ink}"/><circle cx="144" cy="103" r="7" fill="${C.ink}"/><circle cx="98.500" cy="100" r="2.300" fill="#fff"/><circle cx="146.500" cy="100" r="2.300" fill="#fff"/></g></g>
  <circle class="nose-glow" cx="120" cy="134" r="58" fill="url(#noseGlow)"/><ellipse cx="120" cy="134" rx="17" ry="14" fill="#e92d26"/><ellipse cx="114" cy="129" rx="5" ry="3.500" fill="#fff" opacity=".75"/></g></svg>`;
};
export const hooves = () => `<svg viewBox="0 0 240 34" aria-hidden="true">${[46, 160].map(x => `<path d="M${x} 0h34v18a17 14 0 0 1-34 0z" fill="${C.furDark}"/><path d="M${x + 17} 14v18" stroke="#4d2a12" stroke-width="3"/>`).join('')}</svg>`;

export const stamp = () => `<svg viewBox="0 0 120 104" aria-hidden="true"><g transform="rotate(5 70 50)"><rect x="34" y="6" width="74" height="90" fill="${C.pine}"/><path d="M34 6h74v90H34z" fill="none" stroke="#fffdf8" stroke-width="8" stroke-dasharray="0 9.100" stroke-linecap="round"/><path d="${starPath(71, 26, 9, 4)}" fill="${C.gold}"/><path d="M71 28l18 24h-8l14 20H47l14-20h-8z" fill="#fff"/><rect x="66" y="72" width="10" height="9" fill="${C.gold}"/></g>
  <g class="postmark" fill="none" stroke="${C.ink}" stroke-width="2.200" opacity=".6"><circle cx="34" cy="58" r="25"/><circle cx="34" cy="58" r="17"/><path d="M58 48q8-6 15 0t15 0 15 0M59 58q8-6 15 0t15 0 15 0M58 68q8-6 15 0t15 0 15 0"/></g></svg>`;

export const envelope = () => `<svg viewBox="0 -90 200 230"><g><rect y="0" width="200" height="130" rx="8" fill="#f3d9c4"/><path class="flap" d="M4 2h192L106 76q-6 5-12 0z" fill="#fff"/><path d="M0 8l84 66q16 12 32 0l84-66v114a8 8 0 0 1-8 8H8a8 8 0 0 1-8-8z" fill="#fff8ee"/><path d="M4 128l80-58M196 128l-80-58" stroke="#e8cfba" stroke-width="3"/><path class="flap over" d="M4 2h192L106 80q-6 5-12 0z" fill="#fff" stroke="#e8cfba" stroke-width="2"/><g class="seal"><circle cx="100" cy="74" r="19" fill="${C.red}"/><path d="${starPath(100, 74, 11, 5)}" fill="${C.gold}"/></g></g></svg>`;

/* ---------- Wish list ---------- */

export const robin = () => `<svg viewBox="0 0 84 84" aria-hidden="true"><path d="M36 70v11M47 70v11M30 81h10M41 81h10" stroke="#7a4a2b" stroke-width="3" stroke-linecap="round"/><path d="M61 50L83 39l-4 11 3 7-20 4z" fill="#5f4330"/>
  <path d="M12 48C12 28 26 16 43 18c17 2 26 14 24 31-2 15-14 23-30 23S12 63 12 48z" fill="#8a6243"/><path d="M14 47C11 33 22 21 36 23c8 10 8 26 0 37-11 0-20-4-22-13z" fill="#ea5530"/><path d="M16 56c8 7 22 9 36 2-3 10-10 14-18 14-9 0-15-6-18-16z" fill="#fbeedd"/>
  <path class="wing" d="M42 38c13-3 22 5 22 18-11 3-22-4-22-18z" fill="#5f4330"/><circle cx="27" cy="35" r="3.800" fill="${C.ink}"/><circle cx="25.700" cy="33.700" r="1.300" fill="#fff"/><path d="M14 37L1 41.500 14 46z" fill="#f2a52c"/>
  <path d="M19 23C23 5 45 0 59 14c-6 0-10 4-12 10-9-5-19-5-28-1z" fill="${C.red}"/><path d="M18 25c9-6 22-5 30 0" stroke="#fff" stroke-width="7" stroke-linecap="round" fill="none"/><circle cx="60" cy="15" r="5.500" fill="#fff"/></svg>`;

/* ---------- Snow globe ---------- */

const TIERS = [[220, 392, 166, 10], [144, 294, 130, 8], [80, 206, 88, 5]];
const TREE_X = 260;

// How far the tree reaches from its centre at a given height, so ornaments land on branches.
const reach = y => Math.max(...TIERS.map(([top, bottom, w]) => {
  if (y < top || y > bottom) return 0;
  let best = 0;
  for (let t = 0; t <= 1; t += .01) if (top + (bottom - top) * (1.200 * t * (1 - t) + t * t) <= y) best = w * (.7 * t * (1 - t) + t * t);
  return best;
}));

export const SLOTS = (() => {
  let spots = [];
  for (let y = 120, row = 0; y <= 374; y += 15.4, row++) {
    const w = Math.max(6, reach(y) - 6), n = Math.max(1, Math.round(2 * w / 21));
    for (let i = 0; i < n; i++) {
      const x = TREE_X - w + (i + .5) * 2 * w / n + (row % 2 ? 3 : -3);
      // Low down, the presents would hide an ornament.
      if (y < 350 || !((x > 136 && x < 208) || (x > 318 && x < 392))) spots.push({ at: [x, y + (i % 2) * 4], room: Infinity });
    }
  }
  // Each next ornament goes where the most room is left, so the tree looks balanced at any number.
  const order = [];
  for (let next = spots[spots.length >> 1]; next; next = spots.reduce((a, b) => (a && a.room >= b.room ? a : b), null)) {
    order.push(next.at);
    spots = spots.filter(s => s !== next);
    for (const s of spots) s.room = Math.min(s.room, Math.hypot(s.at[0] - next.at[0], s.at[1] - next.at[1]));
  }
  return order;
})();

export const hungOrnament = ([x, y], type) => {
  const s = .5;
  return `<g transform="translate(${(x - 20 * s).toFixed(1)} ${(y - 6).toFixed(1)}) scale(${s})"><g class="fall"><g class="hang" style="animation-delay:${-(x * 7 % 40) / 10}s">${ORNAMENTS[type]}</g></g></g>`;
};

export const globe = () => `<svg viewBox="0 0 520 620" aria-hidden="true"><defs><clipPath id="glass"><circle cx="260" cy="256" r="226"/></clipPath><linearGradient id="globeSky" x2="0" y2="1"><stop stop-color="#0c3a4a"/><stop offset="1" stop-color="#3f97a3"/></linearGradient><radialGradient id="starGlow"><stop stop-color="#ffe9a8" stop-opacity=".9"/><stop offset="1" stop-color="#ffe9a8" stop-opacity="0"/></radialGradient></defs>
  <ellipse cx="260" cy="598" rx="214" ry="16" fill="#000" opacity=".22"/>
  <g clip-path="url(#glass)"><rect width="520" height="520" fill="url(#globeSky)"/>${times(16, i => `<circle class="twinkle" style="animation-delay:${-i * .7}s" cx="${50 + (i * 97) % 420}" cy="${50 + (i * 53) % 190}" r="${1.600 + i % 3 * .7}" fill="#fff"/>`)}
    <path d="M0 372C90 316 190 350 270 338s170-34 260 20v170H0z" fill="#8cc7cf"/>${pine(84, 384, .7, '#2b8f79', '#1d6f60', -1)}${pine(440, 386, .8, '#2b8f79', '#1d6f60', -2)}
    <path d="M0 420C120 376 390 372 520 416v110H0z" fill="#fff"/><path d="M0 462C140 420 380 424 520 458v70H0z" fill="${C.ice}"/>
    <rect x="246" y="380" width="28" height="40" fill="#7a4a2b"/>
    ${TIERS.map(([t, b, w, n]) => layer(TREE_X, t, b, w, n, C.pine, C.pineDark)).join('')}
    ${times(26, i => { const y = 128 + (i * 37) % 258, x = TREE_X + Math.sin(i * 2.400) * Math.max(0, reach(y) - 10); return `<circle class="blink" style="animation-delay:${-(i % 5) * .400}s" cx="${x.toFixed(1)}" cy="${y}" r="3.600" fill="${[C.gold, '#ff8f7a', '#fff', '#8fe6ff'][i % 4]}"/>`; })}
    <g id="hung"></g><circle class="glow" cx="260" cy="74" r="52" fill="url(#starGlow)"/><path class="topper" d="${starPath(260, 74, 24, 11)}" fill="${C.gold}" stroke="${C.gold}" stroke-width="4" stroke-linejoin="round"/>
    ${gift(150, 396, 44, 40, C.red, C.gold)}${gift(330, 392, 50, 44, C.gold, C.red)}${gift(186, 412, 34, 28, '#fff', C.pine)}${gift(300, 414, 32, 28, '#8fd3df', '#fff')}</g>
  <circle cx="260" cy="256" r="226" fill="none" stroke="#e4f6fa" stroke-width="7" opacity=".85"/><path d="M84 200C100 130 150 82 208 66" stroke="#fff" stroke-width="13" stroke-linecap="round" fill="none" opacity=".6"/><circle cx="76" cy="236" r="7" fill="#fff" opacity=".6"/><path d="M446 330c-14 36-36 62-66 84" stroke="#fff" stroke-width="7" stroke-linecap="round" fill="none" opacity=".35"/>
  <path d="M116 470C160 492 360 492 404 470l34 96q4 14-10 18-168 24-336 0-14-4-10-18z" fill="${C.gold}"/><path d="M330 484c30-3 58-8 74-14l34 96q4 14-10 18-44 6-88 9 8-50-10-109z" fill="${C.goldDark}" opacity=".55"/><path d="M112 482C158 504 362 504 408 482" stroke="#fff" stroke-width="5" fill="none" opacity=".55"/>
  <rect x="150" y="518" width="220" height="50" rx="10" fill="#7d1414"/><rect x="155" y="523" width="210" height="40" rx="7" fill="none" stroke="${C.gold}" stroke-width="1.500"/><text id="plate" x="260" y="551" text-anchor="middle" fill="#ffe9b8" font-size="22" font-weight="600">Loading wishes</text></svg>`;

/* ---------- Train ---------- */

const wheel = (x, y, r) => `<g class="wheel"><circle cx="${x}" cy="${y}" r="${r}" fill="${C.ink}"/><circle cx="${x}" cy="${y}" r="${r * .7}" fill="${C.gold}"/><path d="M${x - r * .7} ${y}h${r * 1.400}M${x} ${y - r * .7}v${r * 1.400}" stroke="${C.ink}" stroke-width="4"/><circle cx="${x}" cy="${y}" r="${r * .25}" fill="${C.red}"/></g>`;
const wagon = (x, c, d, load) => `<path d="M${x + 146} 122h34" stroke="${C.ink}" stroke-width="6"/>${load}<path d="M${x} 92h150l-8 38a8 8 0 0 1-8 6H${x + 16}a8 8 0 0 1-8-6z" fill="${c}"/><path d="M${x + 4} 116h142l-4 14a8 8 0 0 1-8 6H${x + 16}a8 8 0 0 1-8-6z" fill="${d}"/><rect x="${x - 4}" y="86" width="158" height="10" rx="5" fill="#fff"/>${wheel(x + 36, 140, 17)}${wheel(x + 114, 140, 17)}`;
export const train = () => `<svg viewBox="0 0 860 170" aria-hidden="true"><g class="chug">
  ${wagon(10, '#3f9c86', '#1c5f52', pine(52, 96, .62) + pine(104, 96, .52, '#23906a'))}
  ${wagon(190, C.red, C.redDark, gift(202, 46, 44, 44, C.gold, C.red) + gift(250, 32, 40, 56, C.pine, '#fff') + gift(294, 54, 36, 36, '#8fd3df', C.red))}
  ${wagon(370, C.gold, C.goldDark, `<g transform="translate(390 34) scale(1.300)">${ORNAMENTS.ginger}</g><g transform="translate(446 26) scale(1.400)">${ORNAMENTS.cane}</g>`)}
  <path d="M550 122h40" stroke="${C.ink}" stroke-width="6"/>${times(4, i => `<circle class="smoke" style="animation-delay:${-i * 1.200}s" cx="736" cy="24" r="13" fill="#eaf6f8"/>`)}
  <rect x="664" y="66" width="124" height="60" rx="18" fill="${C.pine}"/><path d="M664 102h124v6a18 18 0 0 1-18 18h-88a18 18 0 0 1-18-18z" fill="${C.pineDark}"/><path d="M698 66v60M756 66v60" stroke="${C.gold}" stroke-width="5"/><path d="M724 68V44h-7V32h38v12h-7v24z" fill="${C.ink}"/><path d="M718 32h36" stroke="#fff" stroke-width="7" stroke-linecap="round"/>
  <path d="M584 42h84v92h-84z" fill="${C.red}"/><path d="M646 42h22v92h-22z" fill="${C.redDark}"/><rect x="600" y="56" width="42" height="32" rx="4" fill="#ffe08a"/><g transform="translate(606 58)"><circle cx="15" cy="16" r="10" fill="#ffd2b0"/><path d="M4 12C6-3 20-4 27 6l-1 6z" fill="${C.pine}"/><circle cx="12" cy="16" r="1.500" fill="${C.ink}"/><circle cx="19" cy="16" r="1.500" fill="${C.ink}"/><path d="M11 21q4 3 8 0" stroke="${C.ink}" stroke-width="1.500" fill="none"/></g><rect x="574" y="32" width="104" height="13" rx="6.500" fill="#fff"/>
  <circle class="glow" cx="800" cy="88" r="30" fill="url(#lampGlow)"/><circle cx="792" cy="90" r="11" fill="#ffe08a" stroke="${C.ink}" stroke-width="4"/><path d="M784 124l48 26h-60z" fill="${C.gold}"/>${wheel(622, 134, 24)}${wheel(696, 140, 18)}${wheel(748, 140, 18)}</g></svg>`;

export const badge = () => `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="17" r="15" fill="#3f97a3"/><path d="M20 5l7 10h-3l6 9H10l6-9h-3z" fill="${C.pine}"/><path d="M6 23q14-5 28 0a15 15 0 0 1-28 0z" fill="#fff"/><path d="${starPath(20, 6, 3.500, 1.600)}" fill="${C.gold}"/><circle cx="20" cy="17" r="15" fill="none" stroke="#fff" stroke-width="2"/><path d="M10 30h20l3 8H7z" fill="${C.red}"/></svg>`;
