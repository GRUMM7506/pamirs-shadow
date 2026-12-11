/** Man-made stonework on the two high Varzob ledges, behind the playable trail. */
export function varzobArchitecture(id: string): ((ctx: CanvasRenderingContext2D) => void) | undefined {
  const canopies = id === 'v_road_canopies';
  const tram = id === 'v_road_transfer';
  const cliff = id === 'v_cliff';
  if (id !== 'v_upper_channel' && id !== 'v_upper_beacon' && !canopies && !tram && !cliff) return;
  return (ctx) => {
    const fill = (c: string, x: number, y: number, w: number, h: number) => {
      ctx.fillStyle = c;
      ctx.fillRect(x, y, w, h);
    };
    if (canopies) {
      for (const [x, w, left, right] of [[44, 128, 66, 145], [310, 113, 338, 397]] as const) {
        for (const leg of [left, right]) {
          fill('#40313b', leg, 128, 10, 112);
          fill('#966b50', leg + 2, 129, 2, 110);
          for (let y = 138; y < 239; y += 15) fill('#a78463', leg + 4, y, 2, 1);
          fill('#655453', leg - 4, 233, 18, 7);
        }
        // Ribs of a weathered hipped roof take the place of the old unlit back-wall bar.
        for (let j = 0; j < 18; j++) {
          const inset = (17 - j) * 2;
          fill(j < 3 ? '#ac8062' : j % 5 === 0 ? '#80564d' : '#644450', x + inset, 109 + j, w - inset * 2, 1);
          if (j > 4) for (let k = x + inset + 5; k < x + w - inset - 5; k += 12) fill('#a87358', k, 109 + j, 1, 1);
        }
        fill('#3a2d36', x - 2, 127, w + 4, 6);
        fill('#ae8060', x, 127, w, 2);
        for (const y of [161, 169, 181]) fill('#684750', left + 8, y, right - left - 7, 2);
      }
    } else if (tram) {
      for (const x of [47, 88, 352, 409]) {
        fill('#433038', x, 99, 10, 141);
        fill('#917355', x + 1, 99, 2, 141);
        fill('#625152', x - 3, 232, 16, 8);
        for (let y = 109; y < 224; y += 21) fill('#a48569', x + 5, y, 2, 1);
      }
      fill('#7e5a4e', 44, 114, 56, 5);
      fill('#7e5a4e', 346, 114, 77, 5);
      fill('#3e3442', 60, 119, 325, 2);
      fill('#85716a', 60, 119, 325, 1);
    } else if (cliff) {
      // The two fixed climbs are the landings of one timber frame anchored in the right bank.
      const beam = (x: number, y: number, x2: number, y2: number) => {
        ctx.strokeStyle = '#4a3940';
        ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x2, y2); ctx.stroke();
        ctx.strokeStyle = '#997359';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(x - 1, y); ctx.lineTo(x2 - 1, y2); ctx.stroke();
      };
      beam(297, 64, 355, 207);
      beam(367, 112, 367, 208);
      beam(255, 66, 309, 111);
      beam(303, 115, 366, 157);
      beam(357, 161, 386, 207);
      for (const [x, y] of [[300, 66], [317, 112], [364, 112], [354, 160], [365, 202]]) {
        fill('#382c36', x - 4, y - 3, 9, 7);
        fill('#9d8270', x, y, 2, 2);
      }
    } else if (id === 'v_upper_channel') {
      // Stone flume built into the slope below the foot of the mountainside.
      for (let x = 93; x < 466; x += 23) {
        const y = 185 + Math.round((x - 93) / 21);
        fill('#353342', x, y, 24, 22);
        fill('#594148', x + 1, y + 1, 21, 5);
        fill('#7c5e55', x + 1, y + 1, 20, 1);
        fill('#4e515a', x, y + 6, 24, 4);
        fill('#6c6570', x + 2, y + 7, 13, 1);
        fill('#59434c', x + 1, y + 12, 21, 4);
        if ((x - 93) % 46 === 0) {
          fill('#463743', x + 6, y + 16, 10, 37 - (y - 185));
          fill('#7b5e53', x + 7, y + 17, 2, 31 - (y - 185));
        }
      }
      // Low route markers stand at the floor or above the hatch, not as invisible platforms.
      for (const [x, y] of [[144, 214], [267, 215], [432, 215]] as const) {
        fill('#342b38', x - 3, y + 6, 12, 20);
        fill('#70554b', x, y + 3, 6, 23);
        fill('#cf9b68', x - 1, y + 4, 9, 2);
      }
    } else {
      // A small timber gallery hugs the climb face; wood stays behind the collision tiles.
      for (const x of [145, 227, 320, 386]) {
        const top = x < 170 ? 208 : x < 270 ? 164 : 115;
        const floor = x < 317 ? 240 : 134;
        fill('#443039', x, top, 8, floor - top);
        fill('#866652', x + 1, top + 1, 2, floor - top - 1);
        for (let y = top + 4; y < floor; y += 16) fill('#a67d5f', x + 5, y, 1, 1);
      }
      for (const [x, width, top] of [[134, 78, 199], [222, 65, 183], [234, 50, 150], [305, 108, 115]] as const) {
        fill('#54404a', x, top, width, 4);
        fill('#9b7660', x + 3, top, width - 7, 1);
      }
      for (const x of [294, 299]) {
        fill('#745a52', x, 123, 1, 56);
        for (let y = 128; y < 176; y += 11) fill('#b08b67', x, y, 2, 1);
      }
    }
  };
}
