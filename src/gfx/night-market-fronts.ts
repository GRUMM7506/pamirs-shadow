import { TILE } from '../config';
import type { RoomDef } from '../world/room';

type Front = 'fruit' | 'bread';
type Box = (x: number, y: number, w: number, h: number, color: string) => void;

// These replace two apartment facades on the authored street, not the signs themselves.
// If an editor moves a sign or removes its supporting pier, keep the old generic skyline.
export function paintMarketFront(room: RoomDef, kind: Front, box: Box): boolean {
  if (room.id !== 'c_market' || room.zone !== 'city' || room.w !== 2 || room.h !== 1) return false;
  const fruit = kind === 'fruit';
  const sign = room.ents?.some((e) =>
    fruit
      ? e.type === 'neon' && e.x === 24 && e.y === 6 && e.w === 4 && e.word === 'МЕВА'
      : e.type === 'cloth' && e.x === 42 && e.y === 5 && e.w === 6 && e.kind === 'bread',
  );
  const col = fruit ? 21 : 42,
    floor = fruit ? 12 : 10;
  if (
    !sign ||
    room.rows[floor]?.slice(col, col + 7) !== '#######' ||
    room.rows[floor - 1]?.slice(col, col + 7) !== '.......'
  )
    return false;

  // Coordinates are rooted on real masonry. Everything is flat room-cache ink:
  // never a prop/collision, extra lamp, animation, new canvas or per-frame draw.
  const x = col * TILE + 3,
    y = floor * TILE;
  const b: Box = (dx, dy, w, h, color) => box(x + dx, y + dy, w, h, color);
  const shadow = '#2c2636',
    wood = '#61444c',
    timber = '#785955';

  if (fruit) {
    // Sheltered shop window. The woven striped shade is tied up at the ends;
    // short uneven scallops, not a straight luminous "ledge".
    b(0, -108, 77, 108, '#433344');
    b(77, -100, 20, 100, '#392d3c');
    b(2, -109, 72, 3, '#523e4c');
    b(80, -101, 15, 3, '#4d3b46');
    b(8, -99, 14, 11, wood);
    b(10, -97, 10, 7, '#3d424c');
    b(15, -97, 1, 7, shadow);
    b(5, -75, 89, 62, wood);
    b(8, -72, 83, 55, '#302a39');
    b(9, -69, 78, 51, '#3d3440');
    for (const dx of [13, 21, 70, 80]) b(dx, -67, 2, 33, dx < 30 ? '#53414b' : '#4d3c46');
    for (let i = 0; i < 9; i++) {
      const dx = 4 + i * 10,
        dy = -78 + Math.min(i, 8 - i);
      b(dx, dy, 10, 10, i % 2 ? '#506161' : '#74545a');
      b(dx + 1, dy + 2, 2, 6, i % 2 ? '#637370' : '#886067');
      b(dx, dy + 10, 8, 3, i % 2 ? '#485454' : '#66474f');
      b(dx + 7, dy + 8, 2, 3, i % 2 ? '#3f4c50' : '#604149');
    }
    // Pomegranates and dark grapes sit inside slatted wooden bins, not on the path.
    for (let i = 0; i < 8; i++) {
      const dx = 9 + (i % 4) * 7 + (i < 4 ? 0 : 4),
        dy = -29 - (i < 4 ? 0 : 4) + (i % 2);
      b(dx, dy, 6, 5, '#834a56');
      b(dx + 1, dy - 1, 3, 1, '#984e59');
      b(dx + 1, dy + 1, 2, 1, '#ac6a68');
      b(dx + 3, dy - 3, 1, 2, '#8c6656');
    }
    for (const [dx, dy] of [
      [55, -29],
      [61, -31],
      [68, -28],
      [75, -29],
      [64, -36],
      [72, -35],
    ]) {
      b(dx, dy, 5, 4, '#736776');
      b(dx + 1, dy + 3, 3, 3, '#67596b');
      b(dx + 1, dy, 2, 1, '#91818a');
      b(dx + 3, dy - 2, 4, 2, '#63705d');
    }
    for (const dx of [6, 49]) {
      b(dx, -23, 39, 16, wood);
      b(dx + 2, -21, 35, 2, timber);
      b(dx + 2, -15, 35, 1, '#483641');
      b(dx + 3, -22, 2, 14, '#846159');
      b(dx + 33, -22, 2, 14, '#846159');
    }
    b(3, -7, 91, 7, '#382b39');
    b(90, -63, 3, 50, '#59444b');
  } else {
    // A narrow flue and the oval neck of an earthen tanur break the old
    // apartment silhouette. The amber is unlit paint, darker than real pickups.
    b(4, -98, 78, 98, '#513945');
    b(82, -86, 13, 86, '#43323e');
    b(64, -119, 9, 23, '#443442');
    b(63, -120, 11, 3, '#62464a');
    b(69, -115, 2, 15, '#715253');
    b(6, -99, 74, 3, '#63474c');
    // Recess, with brick reveals rather than a black floor-level opening.
    b(10, -76, 67, 59, '#73504e');
    b(14, -73, 60, 53, '#392d3c');
    b(17, -69, 54, 43, '#63444a');
    b(49, -67, 20, 32, '#513944');
    for (const [dx, dy] of [
      [18, -65],
      [30, -61],
      [17, -53],
      [57, -61],
      [62, -45],
    ])
      b(dx, dy, 7, 2, '#785353');
    // Cooling non, viewed edge-on and face-on in a little timber rack.
    for (const [dx, dy, w, h] of [
      [16, -43, 8, 10],
      [23, -47, 12, 14],
      [35, -41, 9, 8],
    ]) {
      b(dx + 2, dy, w - 4, 2, '#9c725b');
      b(dx, dy + 2, w, h - 4, '#ad805f');
      b(dx + 1, dy + h - 2, w - 2, 2, '#876053');
      b(dx + 2, dy + 2, w - 5, 1, '#c09270');
      // A stamped rosette, not a hole (and not the gold pickup in front).
      b(dx + 3, dy + 4, 1, 2, '#7e574d');
      b(dx + w - 4, dy + 4, 1, 2, '#7e574d');
      b(dx + Math.floor(w / 2), dy + 6, 1, 1, '#7e574d');
    }
    b(15, -31, 34, 3, '#6a4846');
    b(17, -29, 3, 7, wood);
    b(44, -29, 3, 7, wood);
    // The tanur's clay belly narrows at its neck; two warm bands edge its mouth.
    b(55, -47, 11, 4, '#9e725c');
    b(53, -45, 15, 3, '#a87b61');
    b(55, -45, 11, 1, '#533d41');
    b(54, -42, 13, 3, '#8e6256');
    b(51, -39, 19, 5, '#9a6959');
    b(49, -34, 23, 11, '#ab765d');
    b(50, -23, 21, 4, '#8d5d53');
    b(52, -32, 3, 6, '#b98468');
    b(67, -35, 3, 9, '#925e53');
    b(52, -39, 3, 1, '#b17b64');
    b(57, -44, 8, 1, '#47353d');
    // A long baker's peel leans into the side of the recess.
    for (let i = 0; i < 8; i++) b(44 + i, -57 + i * 3, 2, 4, '#896c59');
    b(41, -61, 5, 7, '#9c7d65');
    b(42, -63, 3, 2, '#896957');
    b(10, -17, 66, 3, '#76574e');
    b(10, -14, 66, 14, '#45333d');
    for (const dx of [14, 32, 50, 68]) b(dx, -13, 1, 11, '#5d4448');
    // A closed side shutter lets the shop read as a shop, never a new doorway.
    b(80, -67, 11, 41, '#372c39');
    b(82, -65, 7, 37, '#57424b');
    for (let i = 0; i < 5; i++) b(82, -63 + i * 7, 7, 1, '#725450');
  }
  return true;
}
