/** Фоновый расчёт стен соседних комнат: игра в это время рисует кадры как обычно. */
import { bakePixels, type PixelJob } from './room-pixels';

const scope = globalThis as unknown as {
  onmessage: ((e: MessageEvent<{ id: number; job: PixelJob }>) => void) | null;
  postMessage(message: unknown, transfer: Transferable[]): void;
};
scope.onmessage = ({ data: { id, job } }) => {
  const pixels = bakePixels(job);
  scope.postMessage({ id, pixels }, [pixels.front, pixels.back, pixels.fake, pixels.din].flatMap((p) => (p ? [p.buffer] : [])));
};
