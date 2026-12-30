import type { CDPSession, Page } from '@playwright/test';
import type { DevApi } from '../src/dev';
import type { Game } from '../src/game/game';
import type { TouchControls } from '../src/ui/touch';

interface TouchAudit {
  trusted: Record<string, number>;
  synthetic: number;
  keyboard: number;
  maxActive: number;
}

export interface FannWindow {
  __dev: DevApi;
  __game: Game;
  __touch: TouchControls;
  __view(): { w: number; h: number; il: number; it: number; ir: number; ib: number; rot: boolean };
  __fannTouchAudit: TouchAudit;
}

/** Observe browser events only; the game still polls its live, unmodified input. */
export async function auditTouches(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const audit: TouchAudit = { trusted: {}, synthetic: 0, keyboard: 0, maxActive: 0 };
    (window as unknown as FannWindow).__fannTouchAudit = audit;
    const active = new Set<number>();
    for (const type of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel']) {
      document.addEventListener(type, (event) => {
        const e = event as PointerEvent;
        if (e.pointerType !== 'touch') return;
        if (e.isTrusted) audit.trusted[type] = (audit.trusted[type] ?? 0) + 1;
        else audit.synthetic++;
        if (type === 'pointerdown') active.add(e.pointerId);
        if (type === 'pointerup' || type === 'pointercancel') active.delete(e.pointerId);
        audit.maxActive = Math.max(audit.maxActive, active.size);
      }, true);
    }
    document.addEventListener('keydown', () => audit.keyboard++, true);
  });
}

/** Wait for real fixed ticks, without stopping or manually advancing the loop. */
export async function liveFrames(page: Page, count: number): Promise<void> {
  const after = await page.evaluate(() => (window as unknown as FannWindow).__game.input.frame);
  await page.waitForFunction(({ after, count }) => (window as unknown as FannWindow).__game.input.frame >= after + count, { after, count });
}

/** CDP creates trusted pointer events, including simultaneous fingers and cancellation. */
export class FannTouch {
  private readonly points = new Map<number, { id: number; x: number; y: number }>();

  constructor(private readonly page: Page, private readonly cdp: CDPSession) {}

  private async screenPoint(x: number, y: number): Promise<{ x: number; y: number }> {
    return this.page.evaluate(({ x, y }) => {
      const v = (window as unknown as FannWindow).__view();
      const box = document.getElementById('game')!.getBoundingClientRect();
      // Buttons/stick use the safe frame. The DOM box already includes CSS rotation.
      const u = (x + v.il) / v.w;
      const w = (y + v.it) / v.h;
      return v.rot
        ? { x: box.right - w * box.width, y: box.top + u * box.height }
        : { x: box.left + u * box.width, y: box.top + w * box.height };
    }, { x, y });
  }

  private async send(type: 'touchStart' | 'touchMove' | 'touchEnd' | 'touchCancel'): Promise<void> {
    await this.cdp.send('Input.dispatchTouchEvent', { type, touchPoints: [...this.points.values()] });
  }

  async button(name: string, finger = 1): Promise<void> {
    const button = await this.page.evaluate((name) => {
      const b = (window as unknown as FannWindow).__touch.buttons().find((b) => b.id === name);
      if (!b) throw new Error('Missing touch button: ' + name);
      return { x: b.x, y: b.y };
    }, name);
    this.points.set(finger, { id: finger, ...await this.screenPoint(button.x, button.y) });
    await this.send('touchStart');
  }

  async stick(dx: number, dy: number, finger = 2): Promise<void> {
    const anchor = await this.page.evaluate(() => {
      const v = (window as unknown as FannWindow).__view();
      return { x: 64, y: v.h - v.it - v.ib - 55 };
    });
    this.points.set(finger, { id: finger, ...await this.screenPoint(anchor.x, anchor.y) });
    await this.send('touchStart');
    this.points.set(finger, { id: finger, ...await this.screenPoint(anchor.x + dx, anchor.y + dy) });
    await this.send('touchMove');
  }

  async mask(bits: number): Promise<void> {
    await this.page.waitForFunction((bits) => ((window as unknown as FannWindow).__game.input.touchMask & bits) === bits, bits);
  }

  /** End the native gesture; fixed-step witnesses may sample the very next frame themselves. */
  async releaseAtNextFrame(): Promise<void> {
    this.points.clear();
    await this.send('touchEnd');
  }

  async release(cancel = false, tick?: (count: number) => Promise<unknown>): Promise<void> {
    this.points.clear();
    await this.send(cancel ? 'touchCancel' : 'touchEnd');
    // Take the counter after dispatch: an old idle frame must not satisfy release.
    const after = await this.page.evaluate(() => (window as unknown as FannWindow).__game.input.frame);
    if (tick) await tick(2);
    await this.page.waitForFunction((after) => {
      const i = (window as unknown as FannWindow).__game.input;
      return i.frame >= after + 2 && i.touchMask === 0 && i.cur === 0 && i.queue.length === 0;
    }, after);
  }
}
