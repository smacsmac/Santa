// Everybody in the middle of town, and what they have to say. Clementine sells
// drinks, Albert opens the door, and the great tree has a present for each of
// us every day.
import { T } from './world.js';
import { MEALS, ITEMS, stow, room } from './items.js';
import { DRINKS } from './drinks.js';
import { HOUSES } from '../art/city.js';
import { tr } from '../core/lang.js';
import { base } from '../stage/heroes.js';
import { say, wait } from './talk.js';

export const CITY = { fox: 'CLEMENTINE', albert: 'ALBERT', rose: 'GRANDMA ROSE', amelie: 'AMELIE', leo: 'LEO', owl: 'PROFESSOR HOOT', pierrot: 'PIERROT', praline: 'PRALINE', guard: 'NUTCRACKER', choir: 'THE CHOIR' };
export const CITY_SIGNS = {
  town: 'EAST: THE TOWN CENTRE AND THE CASTLE.', uptown: 'NORTH: THE TOWN CENTRE AND THE CASTLE.', townW: 'THE TOWN CENTRE. NORTH-EAST: THE CASTLE. WEST: THE RIVER.', townS: 'THE TOWN CENTRE. STRAIGHT ON: THE CASTLE. SOUTH: THE FOREST.', rink: 'ICE RINK. RACING ALLOWED, FALLING OVER TOO!',
};
const some = (list) => list[Math.floor(Math.random() * list.length)];
const LINES = {
  albert: ['THE ROOMS UPSTAIRS ARE BEING CLEANED. THEY WILL OPEN LATER!', 'THE THRONE IS FREE TODAY. GO ON, NOBODY IS LOOKING...', 'WIPE YOUR FEET, PLEASE! THANK YOU SO MUCH.', 'SEVEN TOWERS, AND ONLY ONE BROOM. IT IS A BIG JOB!'],
  leo: ['I AM SEVEN AND THREE QUARTERS! AND YOU?', 'IF YOU DRINK THE GIANT\'S HOT CHOCOLATE, THE GROUND GOES BOOM, BOOM, BOOM!', 'ONE DAY, I WILL HAVE A REINDEER TOO. A BLUE ONE!', 'HAVE YOU BEEN ON THE ICE RINK YET? I ONLY FELL ELEVEN TIMES!'],
  owl: ['THIS CASTLE HAS SEVEN TOWERS AND 214 STEPS. I NEVER COUNT THEM. I FLY.', 'OUR RAINBOWS HAVE SIX COLOURS. THE SEVENTH ONE IS ON HOLIDAY.', 'THE SHOPS IN TOWN ARE STILL CLOSED. EVERYBODY IS UNPACKING BOXES!', 'A RED NOSE THAT SHINES? PERFECTLY NORMAL. I WROTE A BOOK ABOUT IT.', 'LOOK UNDER THE GREAT TREE EVERY MORNING. TRUST ME, I AM A PROFESSOR.'],
  pierrot: ['I USED TO BE A PIRATE. I AM SO SORRY ABOUT THE SNOWBALLS!', 'LEMONADE IS MUCH BETTER THAN PIRACY. LESS SWIMMING.', 'MY OLD CAPTAIN WROTE TO ME. HE HAS OPENED AN ICE CREAM SHOP!', 'I SIT ON THIS STOOL BECAUSE I CANNOT GET DOWN.'],
};
const HOMES = ['NOBODY IS HOME. IT SMELLS OF SOUP AND CINNAMON.', 'SOMEBODY IS SINGING INSIDE, VERY LOUDLY AND VERY WRONG.', 'A LITTLE CARD ON THE DOOR: GONE SKATING!', 'THROUGH THE WINDOW: A CAT, ASLEEP ON A PILE OF PRESENTS.'];
const next = (t, list) => { t.said = ((t.said ?? Math.floor(Math.random() * list.length)) + 1) % list.length; return list[t.said]; };
/** Everybody in the hall is pleased. */
export function applaud(S, R) { for (const t of R.things) if (t.kind === 'guest') t.shake = 34; S.sound('cheer'); }
const confetti = (S, R, x, y) => { for (const c of ['#ff5878', '#ffd048', '#58d870', '#50b8ff', '#d080ff']) R.bits.push(...S.puff(x, y, 9, c, 90).map((b) => ({ ...b, z: b.z + 50 + Math.random() * 40, life: b.life + 50 }))); };

const PEOPLE = {
  *fox(S, p) {
    const N = (str, choices) => say(S, p, 'fox', str, choices), first = !S.told.has('fox'); S.sound('hum2');
    if (first) { yield* N('HELLO THERE! I AM CLEMENTINE. THE BEST DRINKS NORTH OF THE BEACH, AND NOT A DROP OF ALCOHOL!'); yield* N('EACH ONE HAS A LITTLE SECRET. THE FIRST ONE IS ON ME: WHICH WOULD YOU LIKE?'); }
    const k = yield* N(first ? 'TAKE YOUR TIME! THEY ALL TICKLE A LITTLE.' : some(['WHAT WILL IT BE TODAY?', 'SHAKEN, STIRRED, OR WITH A LITTLE UMBRELLA?', 'YOU LOOK THIRSTY! COME, SIT DOWN.']), [...DRINKS.map((id) => ({ s: ITEMS[id].name, icon: id, price: first ? 0 : MEALS[id].cost, note: MEALS[id].sold })), 'NOTHING, THANK YOU']), id = DRINKS[k];
    if (!id) { if (first) yield* N('NOT THIRSTY? THEN IT WILL WAIT FOR YOU!'); return; }
    if (!first && S.coins(p) < MEALS[id].cost) { S.sound('deny'); yield* N('OH, YOU DO NOT HAVE ENOUGH COINS. SELL SOMETHING FIRST!'); return; }
    let now = true; if (!first) now = (yield* N(MEALS[id].sold, [{ s: 'DRINK IT NOW', icon: id }, { s: 'TAKE IT WITH ME', icon: id }])) === 0;
    if (!now && !room(p.bag, id)) { S.sound('deny'); yield* N('YOUR BAG IS FULL!'); return; }
    if (!first) { S.earn(p, -MEALS[id].cost); S.sound('coin'); } S.told.add('fox');
    if (now) { yield* pour(S, p, id); if (id === 'mystery') yield* N('AHA! SO THAT IS WHAT IT DOES. INTERESTING!'); else yield* N(some(['CHEERS! ENJOY IT!', 'IT SUITS YOU WONDERFULLY!', 'HA HA! LOOK AT YOU!'])); } else { stow(p.bag, id); S.got(p, id, 1); yield* N('HERE YOU ARE, WELL CORKED. SHAKE IT BEFORE USE. OR DON\'T!'); S.hint(p, S.how('eat', p)); }
    S.save();
  },
  *albert(S, p, t) {
    const N = (str, choices) => say(S, p, 'albert', str, choices);
    if (!S.told.has('albert')) { S.told.add('albert'); yield* N('GOOD DAY, AND WELCOME TO THE CASTLE! I AM ALBERT. I HAVE OPENED THIS DOOR FOR FORTY YEARS.'); yield* N('WARM YOURSELF BY THE FIRE, LISTEN TO AMELIE, OR TRY THE DRINKS. CLEMENTINE IS AT THE BAR, ON THE RIGHT.'); S.save(); return; }
    yield* N(next(t, LINES.albert));
  },
  *rose(S, p) {
    const N = (str, choices) => say(S, p, 'rose', str, choices), k = yield* N(some(['I AM KNITTING A SCARF. IT IS ALREADY LONGER THAN THE CASTLE.', 'COME CLOSER, DEAR. YOUR NOSE IS ALL COLD!', 'IN MY DAY, THE SNOW WAS EVEN WHITER.']), [{ s: 'A HUG?', heart: p.hearts < 5 }, 'GOODBYE!']);
    if (k === 0) { p.hearts = 5; p.cheer = 60; S.sound('heal'); S.sting('friend'); yield* N('THERE YOU GO! AS GOOD AS NEW.'); }
  },
  *amelie(S, p, t) {
    const N = (str, choices) => say(S, p, 'amelie', str, choices), k = yield* N(some(['A HARP HAS FORTY-SEVEN STRINGS. I ONLY EVER GET TWO OF THEM WRONG!', 'I LEARNED THIS SONG FROM THE WIND IN THE TOWERS.', 'IF YOU HUM ALONG, IT GOES EVEN BETTER.']), [{ s: 'PLAY FOR ME!' }, 'GOODBYE!']);
    if (k === 0) { S.sting(some(['princess', 'tamed', 'morning', 'friend'])); t.solo = 200; const R = S.region(p); for (const q of R.things) if (q.who === 'praline') q.spin = 200; yield* wait(150); applaud(S, R); yield* N('THANK YOU, THANK YOU! YOU ARE TOO KIND.'); }
  },
  *praline(S, p, t) {
    const N = (str, choices) => say(S, p, 'praline', str, choices), k = yield* N(some(['ONE, TWO, THREE! ONE, TWO, THREE! DO YOU DANCE?', 'MY EARS KEEP THE BEAT ALL BY THEMSELVES!']), [{ s: 'LET\'S DANCE!' }, 'LATER']);
    if (k !== 0) return; S.sting('win'); t.spin = 170; const R = S.region(p);
    for (let i = 0; i < 170; i++) { if (i % 20 === 0) { p.dir = 'drul'[(i / 20) % 4]; p.cheer = i % 40 ? 0 : 20; } if (i % 34 === 0) R.hearts.push({ x: (t.x + 0.5) * T + (i % 3) * 9 - 9, y: t.y * T - 26, t: 0, c: '#ff88b0' }); yield; }
    p.dir = 'd'; yield* N('BRAVO! YOU HAVE MUSIC IN YOUR FEET.');
  },
  *owl(S, p, t) { yield* say(S, p, 'owl', next(t, LINES.owl)); },
  *leo(S, p, t) { yield* say(S, p, 'leo', next(t, LINES.leo)); },
  *pierrot(S, p, t) { yield* say(S, p, 'pierrot', next(t, LINES.pierrot)); },
};
/** Bottoms up, in front of everybody. */
function* pour(S, p, id) { S.sound('splash'); yield* wait(16); p.swallow(S, id); yield* wait(46); }

/** Anybody in the hall. False for whoever does not live there. */
export const resident = (S, p, t) => PEOPLE[t.who]?.(S, p, t);
export const CITY_TALKS = {
  *bar(S, p) { const t = S.region(p).things.find((q) => q.who === 'fox'); yield* PEOPLE.fox(S, p, t); },
  *throne(S, p) {
    const R = S.region(p), { x, y } = p, k = yield* say(S, p, null, 'THE THRONE. IT LOOKS VERY COMFORTABLE...', ['SIT DOWN', 'BETTER NOT']); if (k !== 0) return;
    const X = 14 * T, Y = 6 * T; for (let i = 1; i <= 16; i++) { const e = i / 16; p.x = x + (X - x) * e; p.y = y + (Y - y) * e; p.z = 17 * e + Math.sin(e * Math.PI) * 12; yield; }
    p.dir = 'd'; p.throned = true; S.sting('found'); yield* wait(26); confetti(S, R, X, Y); applaud(S, R); yield* wait(50);
    yield* say(S, p, 'albert', { santa: 'LONG LIVE SANTA!', princess: 'LONG LIVE THE PRINCESS!', elf: 'LONG LIVE PLUM!' }[base(p.look)] ?? 'LONG LIVE ROBIN!'); yield* say(S, p, p.look, some(['FROM UP HERE, I CAN SEE EVERYBODY!', 'I ORDER... HOT CHOCOLATE FOR EVERYONE!', 'IT IS SOFT! CAN I STAY HERE FOREVER?']));
    for (let i = 1; i <= 14; i++) { const e = i / 14; p.y = Y + 17 * e; p.z = 17 * (1 - e) + Math.sin(e * Math.PI) * 9; yield; } p.z = 0; p.throned = false;
  },
  *fireplace(S, p) { p.hearts = 5; S.sound('heal'); yield* say(S, p, p.look, 'AAAH, NICE AND WARM! ALL MY HEARTS ARE BACK.'); },
  *sofa(S, p) { yield* say(S, p, p.look, some(['SO SOFT! LIKE SITTING ON A CLOUD.', 'THERE IS A COOKIE BETWEEN THE CUSHIONS! ...I WILL LEAVE IT THERE.'])); },
  *punch(S, p) { S.sound('splash'); p.hearts = 5; p.cheer = 40; S.sound('heal'); yield* say(S, p, null, 'FRUIT PUNCH, WITH ORANGES AND CINNAMON. HELP YOURSELF! ALL YOUR HEARTS ARE BACK.'); },
  *guard(S, p, t) { t.said = (t.said ?? -1) + 1; yield* say(S, p, 'guard', ['HALT! WHO GOES THERE? ...OH, IT IS YOU. COME IN, COME IN!', 'I GUARD THE CASTLE. MOSTLY AGAINST SNOWBALLS.', 'CRACK! SORRY. THAT WAS A NUT.', 'I AM NOT ALLOWED TO LAUGH. PLEASE STOP BEING SO FUNNY.'][t.said % 4]); },
  *choir(S, p, t) { const k = yield* say(S, p, 'choir', some(['WE KNOW A HUNDRED CAROLS. AND ONE SONG ABOUT CHEESE.', 'WE PRACTISE HERE EVERY DAY, EVEN WHEN IT SNOWS INTO OUR MOUTHS!']), [{ s: 'SING SOMETHING!' }, 'GOODBYE!']); if (k === 0) { t.solo = 220; S.sting(some(['lullaby', 'morning', 'friend'])); yield* wait(130); yield* say(S, p, 'choir', 'LA LA LAAA! THANK YOU FOR LISTENING!'); } },
  /** Something for each of us, once a day. */
  *bigtree(S, p) {
    if (S.gifts[p.own] === S.day) { yield* say(S, p, null, 'THE GREAT TREE. TOMORROW, THERE WILL BE ANOTHER PRESENT FOR YOU.'); return; }
    S.gifts[p.own] = S.day; const list = [['coin', 40], ['coin', 75], ['seeds', 5], ['strawseed', 2], ['pudding', 1], ['cocoa', 2], ['silver', 1], ['floss', 3], [some(DRINKS), 1], [some(DRINKS), 1]].filter(([id]) => id === 'coin' || room(p.bag, id)), [id, n] = some(list), R = S.region(p);
    S.sting('found'); p.cheer = 70; confetti(S, R, p.x, p.y - 16); yield* wait(20);
    if (id === 'coin') { S.earn(p, n); S.sound('coin'); } else { stow(p.bag, id, n); S.got(p, id, n); } S.save();
    yield* say(S, p, null, tr('A PRESENT WITH YOUR NAME ON IT! INSIDE: {gift}.').replace('{gift}', id === 'coin' ? `${n} ${tr('COINS')}` : `${n} X ${tr(ITEMS[id].name)}`), null, id); yield* say(S, p, null, 'EVERY DAY, THE GREAT TREE HAS A NEW ONE FOR YOU.');
  },
  /** One coin, one wish. */
  *basin(S, p) {
    const k = yield* say(S, p, null, 'THE WISHING FOUNTAIN. THROW IN A COIN AND MAKE A WISH!', [{ s: 'MAKE A WISH', price: 1 }, 'NOT TODAY']); if (k !== 0) return;
    if (S.coins(p) < 1) { S.sound('deny'); yield* say(S, p, null, 'YOU HAVE NO COINS. THE FOUNTAIN GIVES YOU A WISH FOR FREE!'); } else S.earn(p, -1);
    S.sound('splash'); S.sound('star'); const R = S.region(p); R.bits.push(...S.puff(p.x, p.y - 26, 16, '#d8f4ff', 34)); yield* wait(40);
    if (Math.random() < 0.22) { S.earn(p, 25); S.sound('coin'); yield* say(S, p, null, 'SOMETHING GLITTERS IN THE WATER... 25 COINS! WHAT LUCK!'); } else yield* say(S, p, null, some(['DO NOT TELL ANYBODY WHAT YOU WISHED FOR, OR IT WILL NOT COME TRUE!', 'PLOP! THE ICE REINDEER WINKED AT YOU. MAYBE.', 'A GOOD WISH. YOU CAN TELL FROM THE SPLASH.']));
  },
  *house(S, p, t) { const h = HOUSES[t.v]; if (h.says) yield* say(S, p, null, `${tr(h.says)}. ${tr(h.id === 'school' ? 'HOLIDAYS! NO LESSONS TODAY.' : 'WE ARE STILL UNPACKING. OPENING SOON!')}`); else yield* say(S, p, null, HOMES[(t.x + t.y) % HOMES.length]); },
  *stall(S, p, t) { yield* say(S, p, null, t.v ? 'CHRISTMAS BAUBLES, BLOWN BY HAND. THE MARKET OPENS SOON!' : 'HOMEMADE JAM. BLUEBERRY, MAPLE AND SNOW. THE MARKET OPENS SOON!'); },
  *swan(S, p) { yield* say(S, p, null, 'AN ICE SWAN. ITS TAIL IS A LITTLE COLD.'); },
  *icestar(S, p) { yield* say(S, p, null, 'A STAR OF ICE. AT NIGHT, THE LAMPS MAKE IT GLITTER.'); },
};
