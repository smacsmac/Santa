// The colours of boxes, clock, bag and maps. The world outside is white with
// snow, so most of them are dark; everybody chooses their own.
//
// fill: the box itself. cell, line: squares inside it, and what surrounds them.
// hot: whatever is chosen. rule: thin lines. sky, snow: behind a face.
// text, head, on, low: names of letters in core/font.js, for plain words, for
// headlines, for what is chosen and for what there is not enough of.
const dark = (name, dot, fill, cell, line, hot, rule, sky, snow) => ({ name, dot, fill, cell, line, hot, rule, sky, snow, edge: line, text: 'white', head: 'gold', on: 'gold', low: 'rose', arrow: '#ffd048', yes: ['#58e060', '#1c5c38'], bag: { fill, cell, line, hot } });
export const THEMES = [
  dark('VIOLET', '#8c5ce0', '#1c1438', '#2c2454', '#5c5490', '#4c4088', '#4c4480', '#5c50a8', '#8478d0'),
  dark('NIGHT BLUE', '#3c70d8', '#0c1c3c', '#183058', '#44689c', '#2c5088', '#345488', '#3c64a8', '#6c94d0'),
  dark('FIR GREEN', '#28984c', '#0c2820', '#184034', '#448468', '#28604c', '#346c54', '#3c8468', '#70b498'),
  dark('CRANBERRY', '#d83050', '#38101c', '#581c30', '#a04c64', '#802c48', '#803850', '#a84c68', '#d08098'),
  dark('CHOCOLATE', '#8c5434', '#2c1810', '#482c1c', '#8c6444', '#684028', '#6c4830', '#946844', '#c09870'),
  { name: 'CREAM', dot: '#fff0d0', fill: '#fff6e4', cell: '#ffeccc', line: '#c89048', edge: '#c89048', hot: '#ffd8a0', rule: '#e8c890', sky: '#b8dcf4', snow: '#d8eefc', text: 'ink', head: 'red', on: 'red', low: 'red', arrow: '#d83048', yes: ['#4c9438', '#c8f0b0'], bag: { fill: '#1c1438', cell: '#2c2454', line: '#5c5490', hot: '#4c4088' } },
];
/** The one this player likes. */
export const themeOf = (p) => THEMES[p?.theme ?? 0] ?? THEMES[0];
