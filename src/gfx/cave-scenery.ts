import type { Stamp } from './scenery';

type C = CanvasRenderingContext2D;
type Palette = readonly [string, string, string];
type Point = readonly [number, number];

function tone(a: string, b: string, k: number): string {
  const x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16);
  return '#' + [16, 8, 0].map(s => Math.round(((x >> s) & 255) * (1-k) + ((y >> s) & 255) * k).toString(16).padStart(2, '0')).join('');
}

// Integer scanlines keep silhouettes crisp in the original pixel-art layer.
function polygon(c: C, color: string, points: readonly Point[]): void {
  c.fillStyle = color;
  const top = Math.floor(Math.min(...points.map(p => p[1])));
  const bottom = Math.ceil(Math.max(...points.map(p => p[1])));
  for (let y = top; y < bottom; y++) {
    const sy = y + .5, xs: number[] = [];
    for (let i = 0; i < points.length; i++) {
      const a = points[i]!, b = points[(i+1)%points.length]!;
      if ((a[1] <= sy && b[1] > sy) || (b[1] <= sy && a[1] > sy))
        xs.push(a[0] + (b[0]-a[0]) * (sy-a[1])/(b[1]-a[1]));
    }
    xs.sort((a,b) => a-b);
    for(let i=0;i+1<xs.length;i+=2) {
      const l=Math.ceil(xs[i]!-.5), r=Math.ceil(xs[i+1]!-.5);
      if(r>l)c.fillRect(l,y,r-l,1);
    }
  }
}

/** Grounded or ceiling-attached limestone cluster, with a fractured central spine. */
export function caveRock(h: number, stone: Palette, hang = false): Stamp {
  const hw = 11;
  return { h, hw, hang, draw(c,r) {
    const [light,mid,dark] = stone;
    const shade=tone(mid,dark,.48), mineral=tone(light,'#b5bacd',.25);
    const paint=(color:string, points: readonly Point[]) => polygon(c,color,points.map(([x,y])=>[x,hang?-y:y]));
    const pillar=(x:number,height:number,w:number,lean:number,phase:number,far:boolean) => {
      const tip=x+lean, a=x+lean*.7, b=x+lean*.4;
      const left:Point[]=[[x-w,0],[x-w*.93,-height*.19],[b-w*.62,-height*.40],[a-w*.39,-height*.57],[a-w*.31,-height*.77],[tip-1,-height*.90],[tip,-height]];
      const right:Point[]=[[tip+1,-height*.85],[a+w*.33,-height*.73],[a+w*.39,-height*.54],[b+w*.64,-height*.36],[x+w*.85,-height*.13],[x+w,0]];
      paint(dark,[...left,...right]);
      paint(far?shade:mid,[[x-w+.65,0],...left.slice(1).map(([u,v]):Point=>[u+.7,v]),[tip,-height+.8],[a+w*.23,-height*.55],[b+w*.31,-height*.35],[x+w*.42,0]]);
      paint(far?mid:light,[[x-w*.64,0],[b-w*.44,-height*.35],[a-w*.25,-height*.60],[tip,-height+.8],[a-w*.05,-height*.52],[b-w*.09,-height*.31],[x-w*.12,0]]);
      paint(shade,[[x+w*.12,0],[b+w*.20,-height*.32],[a+w*.16,-height*.57],[tip+.6,-height*.91],[a+w*.32,-height*.61],[b+w*.56,-height*.36],[x+w*.76,0]]);
      // Interrupted sediment bands cross individual faces, not the entire stamp.
      for(let i=0;i<3;i++) {
        const t=.15+i*.21+r(phase+i)*.08, y=-height*t;
        const center=x+lean*t, span=w*(1-t)*.55;
        paint(far?shade:tone(mid,light,.22),[[center-span,y],[center+span*.4,y-2],[center+span*.63,y-1],[center-span,y+1]]);
      }
      if(!far)paint(mineral,[[x-w*.36,-height*.07],[b-w*.19,-height*.30],[a-w*.09,-height*.52],[b+w*.04,-height*.31],[x-w*.14,-height*.07]]);
    };
    const lean=(r(10)-.5)*4;
    pillar(-6,Math.round(h*(.40+r(11)*.19)),4,(r(12)-.5)*2,20,true);
    pillar(6,Math.round(h*(.26+r(13)*.24)),4,(r(14)-.5)*2,25,true);
    pillar(0,h,6.6,lean,30,false);
    // The low rubble band touches the support, so no disconnected floating pieces.
    paint(dark,[[-10,0],[-9,-3],[-6,-4],[-3,-2],[1,-4],[5,-3],[8,-5],[10,-2],[10,0]]);
    paint(shade,[[-9,0],[-8,-2],[-5,-3],[-3,-1],[1,-3],[5,-2],[8,-4],[9,0]]);
    paint(mid,[[-8,-2],[-5,-3],[-3,-1],[-6,-1]]);
    paint(tone(mid,light,.3),[[6,-2],[8,-4],[9,-1],[7,-1]]);
  }};
}

/** Crystal growth has individual tapered prism faces, fractures and a host rock. */
export function caveCrystal(colors: Palette, glowCol: string, scale = 1): Stamp {
  const h = Math.round(48*scale), hw = Math.ceil(17*scale);
  return { h, hw, draw(c,r,glow) {
    const [bright,body,dark]=colors;
    const seam=tone(dark,'#17132e',.58), pale=tone(bright,body,.38), deep=tone(body,dark,.45);
    const paint=(color:string,pts:readonly Point[])=>polygon(c,color,pts.map(([x,y])=>[x*scale,y*scale]));
    const shard=(x:number,hh:number,w:number,lean:number,key:number,far:boolean)=>{
      const tip=x+lean, shoulder=x+lean*.77, split=shoulder-w*.10, foot=x-w*.08;
      const a:Point=[tip,-hh], b:Point=[shoulder-w,-hh*.75], d:Point=[shoulder+w,-hh*.72];
      const e:Point=[x+w*.78,-1], f:Point=[x-w*.84,-1], m:Point=[split,-hh*.73], g:Point=[foot,-1];
      paint(seam,[a,b,f,e,d]);
      paint(far?deep:body,[b,m,g,f]);
      paint(far?dark:deep,[m,d,e,g]);
      paint(far?body:bright,[a,b,m]);
      paint(far?deep:pale,[a,m,d]);
      if(!far) {
        paint(pale,[[b[0]+.4,b[1]+1],[m[0]-.55,m[1]+1],[g[0]-.6,-4],[f[0]+1,-4]]);
        paint(bright,[[m[0]-.3,m[1]+.5],[m[0]+.2,m[1]+1.3],[g[0]+.3,-4],[g[0]-.5,-5]]);
      }
      const t=.32+r(key)*.18, yy=-hh*t, cx=x+lean*t;
      paint(dark,[[cx-w*.70,yy],[cx+w*.05,yy+1.8],[cx+w*.65,yy-.3],[cx+w*.15,yy+2.7],[cx-w*.70,yy+.6]]);
      if(!far)paint(bright,[[cx-w*.55,yy-1],[cx-w*.02,yy+.3],[cx-w*.24,yy+.9],[cx-w*.64,yy-.3]]);
    };
    paint('#17132e',[[-16,0],[-14,-4],[-9,-7],[-4,-5],[0,-8],[6,-5],[12,-6],[16,-2],[16,0]]);
    paint('#332a55',[[-14,-1],[-13,-4],[-9,-6],[-4,-4],[0,-7],[6,-4],[12,-5],[14,-1]]);
    shard(-8,23+r(1)*8,3.1,-4,21,true);
    shard(8,19+r(2)*10,3.0,5,22,true);
    shard(0,39+r(3)*8,4.7,(r(4)-.5)*5,23,false);
    shard(-5,14+r(5)*5,2.6,-4,24,false);
    shard(5,12+r(6)*6,2.6,3.4,25,false);
    paint('#211a3e',[[-15,0],[-12,-3],[-8,-2],[-4,-4],[0,-2],[4,-3],[9,-2],[13,-3],[16,0]]);
    paint(tone(dark,body,.5),[[-10,-2],[-8,-3],[-6,-2],[-8,-1]]);
    glow(0,-20*scale,60*scale,glowCol,.43,.12);
  }};
}
