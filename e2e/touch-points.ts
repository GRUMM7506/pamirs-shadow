import type { Page } from '@playwright/test';

export async function touchPoints<K extends string>(page: Page, ids: readonly K[]): Promise<Record<K, [number, number]>> {
  return page.evaluate((names) => {
    const w = window as unknown as {
      __touch: { buttons(): { id: string; x: number; y: number }[] };
      __view(): { w: number; h: number; il: number; it: number; rot: boolean };
    };
    const rect = document.querySelector('canvas#game')!.getBoundingClientRect();
    const frame = w.__view();
    return Object.fromEntries(names.map((id) => {
      const b = w.__touch.buttons().find((button) => button.id === id);
      if (!b) throw new Error('Touch control unavailable: ' + id);
      const u = (b.x + frame.il) / frame.w;
      const v = (b.y + frame.it) / frame.h;
      return [id, frame.rot ? [rect.right - rect.width * v, rect.top + rect.height * u] : [rect.left + rect.width * u, rect.top + rect.height * v]];
    })) as Record<K, [number, number]>;
  }, ids);
}
