// Two players on one boat: who steers, and who keeps the pirates away? Role 0 is
// at the wheel, role 1 at the launcher and later at the stern.

/** who[role]: which player; seat[role]: whose buttons. Two people sharing one screen press the same buttons, whoever they are. */
export function roles(party) {
  const { who = [0, 1], seat = who } = (party?.players > 1 && party.crew) || {};
  return { who: [...who], seat: [...seat] };
}
/** The heroes by role instead of by player, and the other way round. */
export const aboard = (heroes, who) => who.map((p) => heroes[p]);
export const ashore = (crew, who, n) => [0, 1].slice(0, n).map((p) => crew[who.indexOf(p)]);
