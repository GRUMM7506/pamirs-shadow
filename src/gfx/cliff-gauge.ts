import type {CliffGaugeState} from '../game/cliff-gauge';
import {line} from './bossfx';
import {drawStoryProp} from './story-props';

/** An engraved extension beside the existing float ruler. Two diagrams
 * reproduce the actual cable and stopper states, not a difficulty hint.
 * Their silhouette stays legible on Low, without colour or animation. */
export function drawCliffGaugeMechanism(c:CanvasRenderingContext2D,x:number,fy:number,s:CliffGaugeState):void {
  // Old float still moves vertically above or below its threshold.
  drawStoryProp(c,'gauge',x,fy,Number(s.waterLow===true));
  drawCliffGaugeDiagram(c,x,fy,s);
}
export function drawCliffGaugeDiagram(c:CanvasRenderingContext2D,x:number,fy:number,s:CliffGaugeState):void {
  // Add a bright physical float cap and a notched limit, so the water
  // indication is not just a blue liquid compared to a red stripe.
  if(s.waterLow===null){
    // Obscured sight tube, visibly different from either level, rather
    // than falsely implying a measurable high/low result.
    c.fillStyle='#534943';c.fillRect(x+4,fy-48,5,42);
    c.fillStyle='#e7d6a7';
    for(let i=0;i<6;i++)line(c,x+4,fy-47+i*7,x+8,fy-43+i*7,1);
  }else{
    c.fillStyle='#f1e4c4';c.fillRect(x+5,fy-(s.waterLow?9:33),5,2);
  }
  c.fillStyle='#332b29';c.fillRect(x+2,fy-27,4,2);
  c.fillRect(x+2,fy-29,1,5);
  // The cable catch moves at foot height; keep the side plate clear of
  // that live hit target in every position.
  fy-=7;
  c.fillStyle='#4a3635';c.fillRect(x+15,fy-45,30,36);
  c.fillStyle='#b29a7b';c.fillRect(x+16,fy-44,28,34);
  c.fillStyle='#584843';c.fillRect(x+18,fy-42,24,30);
  c.fillStyle='#e8d5a7';c.fillRect(x+19,fy-41,22,13);
  c.fillRect(x+19,fy-25,22,12);
  // Two cable posts, then either a sagging bight or a straight line.
  c.fillStyle='#534943';
  c.fillRect(x+20,fy-38,2,7);c.fillRect(x+38,fy-38,2,7);
  if(s.cable==='slack'){
    line(c,x+21,fy-38,x+30,fy-32,2);line(c,x+30,fy-32,x+39,fy-38,2);
  }else{
    line(c,x+21,fy-38,x+39,fy-38,2);
    if(s.cable==='held'){
      // Closed jaws around the wire; distinct from the transient tension.
      c.fillRect(x+28,fy-40,5,2);c.fillRect(x+28,fy-35,5,2);
      c.fillRect(x+28,fy-39,2,4);c.fillRect(x+31,fy-39,2,4);
    }
  }
  // The lower etching is the deck's real hinge and locking socket.
  c.fillStyle='#534943';c.fillRect(x+38,fy-22,3,9);
  c.fillRect(x+20,fy-16,4,1);
  c.fillRect(x+20,fy-18,1,2);c.fillRect(x+23,fy-18,1,2);
  if(s.secured){
    c.fillRect(x+22,fy-19,17,2);
    c.fillRect(x+21,fy-19,2,4);
  }else line(c,x+22,fy-23,x+39,fy-18,2);
}
