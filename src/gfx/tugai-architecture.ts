import { hash2 } from '../engine/rng';

/** Истоптанная кромка и деревянные опоры наблюдателей, без новых препятствий. */
export function tugaiSurveyArchitecture(id: string): ((c: CanvasRenderingContext2D) => void) | undefined {
  if (id !== 't_survey_lookout' && id !== 't_survey_fork') return;
  return (c) => {
    const px = (col: string, x: number, y: number, w: number, h: number) => {
      c.fillStyle = col;
      c.fillRect(x, y, w, h);
    };
    const pole = (x: number, y: number, bottom: number) => {
      px('#382e31', x - 1, y, 7, bottom - y);
      px('#715b47', x, y + 2, 5, bottom - y - 2);
      px('#a48560', x + 1, y + 3, 1, bottom - y - 6);
      for (let d = y + 5; d < bottom - 4; d += 9) px('#977856', x + 3, d, 1, 3);
      px('#a78864', x - 2, y + 4, 9, 1);
      px('#7f6a51', x - 2, bottom - 6, 9, 2);
    };
    const deck = (x: number, y: number, w: number) => {
      px('#513a35', x + 1, y + 3, w - 2, 5);
      px('#9a7b56', x + 4, y + 3, w - 8, 1);
      for (let i = x + 5; i < x + w - 6; i += 13) px('#d2b183', i, y + 5, 2, 1);
    };
    const reedBed = (x: number, y: number, w: number, seed: number) => {
      for (let i = 0; i < w; i += 4) {
        const n = hash2(i, y, seed);
        const h = 9 + Math.round(n * 24);
        const dx = n < 0.5 ? -3 : 3;
        c.strokeStyle = n < 0.52 ? '#57634a' : '#707250';
        c.lineWidth = 1;
        c.beginPath();
        c.moveTo(x + i, y);
        c.quadraticCurveTo(x + i + dx / 2, y - h / 2, x + i + dx, y - h);
        c.stroke();
        if (n > 0.65) px('#8e7351', x + i + dx - 1, y - h - 4, 3, 5);
      }
    };
    if (id === 't_survey_lookout') {
      deck(272, 208, 64);
      deck(320, 192, 112);
      for (const [x, y] of [[279, 210], [319, 196], [356, 194], [415, 194]]) pole(x, y, 237);
      for (let i = 0; i < 30; i++) {
        px('#786047', 326 + i, 226 - i, 2, 2);
        px('#786047', 411 - i, 226 - i, 2, 2);
      }
      reedBed(208, 236, 48, 76);
      reedBed(438, 237, 33, 173);
    } else {
      // Подъём под наблюдательной вышкой и каменная набивка вала.
      for (const x of [201, 247, 307]) pole(x, 32, 236);
      for (const [x, y, w] of [[208, 32, 80], [160, 80, 96], [224, 128, 112], [176, 176, 96]]) deck(x, y, w);
      px('#746457', 326, 228, 80, 9);
      for (let x = 331; x < 403; x += 7) {
        const tilt = Math.floor(hash2(x, 236, 26) * 5);
        px('#9e856a', x, 229 + tilt, 4, 1);
        px('#604f42', x + 2, 231 + tilt, 5, 1);
      }
      reedBed(190, 238, 69, 31);
      reedBed(238, 238, 66, 61);
    }
  };
}
