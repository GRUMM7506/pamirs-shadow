import { ICE_GULLY_LAYOUT, isAuthoredIceGully } from './expedition-ice-gully';
import { WATCH_BOARD_LAYOUT, isAuthoredWatchBoard } from './expedition-watch-board';
import { TURN_REAR_FLAG } from './expedition-turn-platform';
import { WATCH_ROUTE } from './pamir-watch-route';
import { CELL_H, type RoomDef } from './room';

/** Preview/Journals use the same directed permission as the physical seam. */
export const WATCH_GULLY_ENTER='watch-gully:enter';
export const WATCH_GULLY_RETURN='watch-gully:return';
export type WatchGullyRule=typeof WATCH_GULLY_ENTER|typeof WATCH_GULLY_RETURN;
type Dir='l'|'r'|'u'|'d';

export function isWatchGullyRule(rule:string):rule is WatchGullyRule {
  return rule===WATCH_GULLY_ENTER||rule===WATCH_GULLY_RETURN;
}

export function watchGullyPasses(rule:WatchGullyRule,hasFlag:(key:string)=>boolean):boolean {
  return hasFlag(WATCH_ROUTE.clear)||(rule===WATCH_GULLY_ENTER&&hasFlag(TURN_REAR_FLAG));
}

/** The lower station may be approached before the pin is clear. The opposite
 * direction must cross the released shutter. Tile shapes must really pair:
 * a free-looking cut or map registration alone does not create a door. */
export function watchGullyRule(from:RoomDef,to:RoomDef,dir:Dir,y:number):WatchGullyRule|null {
  const left=dir==='l';
  if(!left&&dir!=='r')return null;
  const board=left?from:to,gully=left?to:from;
  if(!isAuthoredWatchBoard(board)||!isAuthoredIceGully(gully)||
      gully.x+gully.w!==board.x||gully.y!==board.y+1||
      !gully.ents?.some(e=>e.type==='pamirWatchRoute'&&e.part==='pin')||
      !board.ents?.some(e=>e.type==='pamirWatchRoute'&&e.part==='ledger'))return null;
  const [bx,bt,bb]=WATCH_BOARD_LAYOUT.futureGully;
  const [gx,gt,gb]=ICE_GULLY_LAYOUT.board;
  const boardY=left?y:y+(gully.y-board.y)*CELL_H;
  const gullyY=left?y+(board.y-gully.y)*CELL_H:y;
  if(boardY<bt||boardY>bb||gullyY<gt||gullyY>gb)return null;
  if(board.rows[boardY]?.[bx]!=='.'||gully.rows[gullyY]?.[gx]!=='.')return null;
  return left?WATCH_GULLY_ENTER:WATCH_GULLY_RETURN;
}
