/** Shared line 04 hardware. Coordinates are native game pixels, origin at the foot. */
export function lineTerminal(c: CanvasRenderingContext2D, x: number, y: number,
  state: 'idle' | 'call' | 'linked', time: number, mount: 'post' | 'desk' | 'panel' = 'post') {
  const ink = '#0e1026', steel = '#384568', edge = '#6578a0';
  const calling = state === 'call', live = state !== 'idle';
  const signal = calling ? '#ff518c' : live ? '#57ffcf' : '#6883ae';
  const screen = calling ? '#ffacc8' : live ? '#a3fff4' : '#81b9d9';
  function box(u: number, v: number, w: number, h: number, color: string) {
    c.fillStyle = color;
    c.fillRect(Math.round(x) + u, Math.round(y) + v, w, h);
  }
  if (mount === 'desk') {
    box(-34,-19,68,19,ink);
    box(-33,-18,66,4,edge);
    box(-32,-16,64,2,steel);
    for (let i = 0; i < 6; i++) box(-29 + i*5,-10,3,6,steel);
    box(10,-12,21,1,signal);
    box(18,-9,13,1,edge);
    box(-24,-23,48,4,ink);
    for (let i = 0; i < 9; i++) box(-22+i*5,-22,4,1,i%3 ? edge : signal);
    y -= 22;
  } else if (mount === 'post') {
    box(-12,-3,24,3,ink);
    box(-10,-4,20,2,edge);
    box(-6,-14,12,10,ink);
    box(-4,-13,7,9,steel);
    box(-3,-13,1,8,signal);
    y -= 12;
  }
  box(-15,-32,30,32,ink);
  box(-17,-29,34,26,ink);
  box(-14,-31,28,29,steel);
  box(-15,-28,30,23,steel);
  box(-13,-31,26,1,edge);
  box(-16,-26,1,15,signal);
  box(15,-26,1,15,signal);
  box(-13,-28,26,19,ink);
  box(-12,-27,24,17,calling ? '#35142e' : '#102741');
  box(-10,-24,5,8,screen);
  box(-9,-23,3,6,ink);
  box(-4,-24,1,5,screen);
  box(-4,-20,6,1,screen);
  box(0,-24,1,8,screen);
  for (let i=0;i<4;i++) box(4+i*2,-17-i*2,1,2+i*2,signal);
  for (let i=0;i<21;i++) {
    const h = live ? Math.round(2 * Math.abs(Math.sin(time*.13+i*.82)*Math.sin(i*.31))) : 0;
    box(i-10,-13-h,1,1+2*h,signal);
  }
  for (let i=0;i<6;i++) box(-11+i*2,-7,1,4,ink);
  box(3,-7,9,4,ink);
  box(4,-6,7,2,calling && time%48 > 28 ? steel : signal);
  if (calling && time%48 < 28) {
    for (const side of [-1,1]) for (let i=0;i<2;i++) {
      const u=side*(19+i*3), h=3+i*2;
      box(u,-19-h,1,2*h+1,signal);
      for (const d of [-1,1]) box(u-side,-19+d*(h+1),1,1,screen);
    }
  }
}
