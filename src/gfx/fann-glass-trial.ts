/** Local visual witnesses; the caller owns all physical coordinates,
 * water/visibility tests and the durable discovery. No ambient particles. */
type C=CanvasRenderingContext2D;
function ink(c:C,col:string,x:number,y:number,w:number,h=1):void{
  if(w<=0||h<=0)return;
  c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);
}

/** A tiny individual insect and its visibly rippled reflection. The
 * reflection position comes from the same actor history, on a real
 * waterline; it is not a second firefly, air bubble or target marker. */
export function glassFireflyFrame(c:C,flyX:number,flyY:number,reflectionX:number,surfaceY:number,visible:boolean):void{
  if(!visible)return;
  c.save();
  ink(c,'#363447',flyX-3,flyY-2,7,5);
  ink(c,'#adad92',flyX-4,flyY-3,3,2);
  ink(c,'#c9bda1',flyX+2,flyY-3,3,2);
  ink(c,'#e6c877',flyX-1,flyY-1,3,3);
  ink(c,'#fff0bd',flyX,flyY,1,1);
  // Broken horizontal reflected edges, entirely below the surface.
  ink(c,'#527a86',reflectionX-6,surfaceY+2,13);
  ink(c,'#a9bbaf',reflectionX-4,surfaceY+3,4);
  ink(c,'#9dc0b8',reflectionX+1,surfaceY+3,5);
  ink(c,'#e0cba1',reflectionX-2,surfaceY+4,5);
  ink(c,'#6f9b9b',reflectionX-5,surfaceY+6,4);
  ink(c,'#7aa4a3',reflectionX+2,surfaceY+6,4);
  c.restore();
}

/** A conservation worker's real supported tracing board. Before proof
 * the small piece of tracing paper is blank; afterward delicate paired
 * wing veins remain readable without a halo, treasure or fresco index. */
export function glassWingFrame(c:C,cx:number,floorY:number,earned:boolean):void{
  c.save();
  const x=Math.round(cx),y=Math.round(floorY);
  for(const d of [-1,1]){
    ink(c,'#34303e',x+d*13-3,y-27,6,27);
    ink(c,'#726153',x+d*13-2,y-26,4,24);
    ink(c,'#b09373',x+d*13-2,y-26,1,22);
    ink(c,'#514557',x+d*13-5,y-4,10,4);
  }
  ink(c,'#342d3d',x-23,y-37,47,29);
  ink(c,'#806c59',x-22,y-36,45,27);
  ink(c,'#b39472',x-21,y-35,43,1);
  ink(c,'#514b56',x-20,y-32,41,23);
  ink(c,'#ddcfb1',x-17,y-30,35,19);
  ink(c,'#bba98d',x-17,y-13,35,2);
  ink(c,'#f4e6cd',x-16,y-29,33,1);
  if(earned){
    // Two articulated wing pairs in worn charcoal; the outline
    // is distinct from ordinary handwriting or a numbered fresco.
    const wing=[
      '..###..........',
      '.#...##........',
      '#..+...##......',
      '#...++...##....',
      '.#....++...#...',
      '..##....+...#..',
      '....###..++..#.',
      '.......###..##.',
      '.....###..##...',
      '...##..++#.....',
      '..#..++..#.....',
      '..#++...#......',
      '...#...#.......',
      '....###........',
    ];
    for(const d of [-1,1])for(let yy=0;yy<wing.length;yy++){
      const row=wing[yy]!;
      for(let i=0;i<row.length;i++){
        const ch=row[i];if(ch==='.')continue;
        const xx=x+d*(14-i);
        ink(c,ch==='#'?'#6f6265':'#9f9082',xx,y-28+yy,1);
      }
    }
    ink(c,'#534b56',x-1,y-25,3,9);
    ink(c,'#534b56',x,y-26,1,1);
    ink(c,'#534b56',x-2,y-27,1,1);ink(c,'#534b56',x+2,y-27,1,1);
  }
  ink(c,'#4e4654',x-23,y-9,47,3);
  c.restore();
}
