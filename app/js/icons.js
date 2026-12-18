/* ===== Icônes des tuiles du menu (dessinées, viewBox 400×400) ===== */
function tileIcon(id) {
  const P = (p, x, y, s) => pieceSVG(p, x, y, s);
  const field = c => `<rect width="400" height="400" rx="28" fill="${c}"/>`;
  const shadow = (x, y, rx) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${rx * .22}" fill="rgba(0,0,0,.25)"/>`;
  switch (id) {
    case 'analyse': return field('#2f5d2a') +
      `<g opacity=".18">${[0, 1, 2, 3].map(i => [0, 1, 2, 3].map(j => (i + j) % 2 ? `<rect x="${i * 100}" y="${j * 100}" width="100" height="100" fill="#eeeed2"/>` : '').join('')).join('')}</g>` +
      `<line x1="250" y1="250" x2="340" y2="340" stroke="#c9a66b" stroke-width="40" stroke-linecap="round"/>` +
      `<line x1="250" y1="250" x2="340" y2="340" stroke="#e3c78f" stroke-width="16" stroke-linecap="round" transform="translate(-6,-6)"/>` +
      `<circle cx="170" cy="170" r="118" fill="#eeeed2" stroke="#f7f7f2" stroke-width="22"/>` +
      `<circle cx="170" cy="170" r="118" fill="none" stroke="#1d3a1a" stroke-width="4" opacity=".3"/>` +
      P('N', 170, 172, 170) +
      `<path d="M95 115 A95 95 0 0 1 150 78" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" opacity=".8"/>`;
    case 'jouer': return field('#c9893a') +
      `<g>${[0, 1, 2, 3, 4, 5].map(i => `<rect x="${20 + i * 60}" y="300" width="60" height="60" fill="${i % 2 ? '#769656' : '#eeeed2'}"/>`).join('')}</g>` +
      `<rect x="20" y="300" width="360" height="60" fill="none" stroke="rgba(0,0,0,.2)" stroke-width="4"/>` +
      shadow(130, 300, 70) + shadow(270, 300, 70) +
      P('K', 130, 205, 210) + P('k', 270, 205, 210);
    case 'ouvertures': return field('#2d5f86') +
      `<g fill="none" stroke="#eaf2f8" stroke-width="12" stroke-linecap="round" stroke-linejoin="round">` +
      `<path d="M200 285 V205 M200 205 C200 170 120 160 110 110 M200 205 V95 M200 205 C200 170 280 160 290 110 M110 110 C105 85 75 75 60 55 M110 110 C115 85 140 75 150 55 M290 110 C300 85 330 75 340 60"/></g>` +
      [[110, 110], [200, 95], [290, 110], [60, 55], [150, 55], [340, 60], [200, 205]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i === 6 ? 20 : 16}" fill="${i === 6 ? '#ffd166' : '#eeeed2'}" stroke="#16324a" stroke-width="5"/>`).join('') +
      shadow(200, 360, 60) + P('P', 200, 318, 130);
    case 'lecons': return field('#9c3d2e') +
      shadow(200, 345, 150) +
      `<path d="M200 330 L45 300 L45 150 L200 178 Z" fill="#f7f3e8"/><path d="M200 330 L355 300 L355 150 L200 178 Z" fill="#ece5d3"/>` +
      `<path d="M200 178 V330" stroke="#c9b991" stroke-width="5"/>` +
      [0, 1, 2, 3].map(i => `<path d="M70 ${200 + i * 24} L175 ${219 + i * 24}" stroke="#c9b991" stroke-width="7" stroke-linecap="round"/><path d="M330 ${200 + i * 24} L225 ${219 + i * 24}" stroke="#c9b991" stroke-width="7" stroke-linecap="round"/>`).join('') +
      P('Q', 200, 128, 175);
    case 'exercices': return field('#3f3b6b') +
      [[150, '#eeeed2'], [112, '#c0392b'], [74, '#eeeed2'], [36, '#c0392b']].map(([r, c]) => `<circle cx="190" cy="215" r="${r}" fill="${c}"/>`).join('') +
      `<line x1="350" y1="55" x2="205" y2="200" stroke="#2b2b2b" stroke-width="12" stroke-linecap="round"/>` +
      `<polygon points="190,215 222,196 209,183" fill="#2b2b2b"/>` +
      `<path d="M350 55 l-34 6 l10 10 l-10 10 l34 -6 Z M350 55 l-6 34 l-10 -10 l-10 10 l6 -34 Z" fill="#ffd166"/>`;
    case 'coaching': return field('#2f3d36') +
      `<rect x="70" y="60" width="270" height="300" rx="16" fill="#f7f7f2"/>` +
      [0, 1, 2, 3, 4, 5].map(i => `<circle cx="70" cy="${95 + i * 46}" r="11" fill="#2f3d36"/><rect x="58" y="${90 + i * 46}" width="24" height="10" rx="5" fill="#b9c0bb"/>`).join('') +
      [[120, 70], [175, 120], [230, 175]].map(([x, h]) => `<rect x="${x}" y="${300 - h}" width="40" height="${h}" rx="6" fill="#769656"/>`).join('') +
      `<path d="M110 300 H300" stroke="#2f3d36" stroke-width="6" stroke-linecap="round"/>` +
      `<path d="M120 120 l28 28 l56 -62" fill="none" stroke="#c0392b" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/>` +
      P('K', 300, 112, 90);
  }
  return '';
}
