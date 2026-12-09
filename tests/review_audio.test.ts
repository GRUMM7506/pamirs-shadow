/** Правки звука после ревью: чистые помощники движка (сам движок без браузера не запустить). */
import { describe, expect, it } from 'vitest';
import { toneHz, warmPick } from '../src/audio/engine';
import { makeInsert } from '../src/audio/voices';

/** Узел-заглушка: помнит, куда его подключили. */
interface FakeNode {
  kind: string;
  to: FakeNode[];
  connect(d: FakeNode): FakeNode;
}
function fakeNode(kind: string): FakeNode {
  const param = { value: 0 };
  const n = {
    kind,
    to: [] as FakeNode[],
    connect(d: FakeNode): FakeNode {
      n.to.push(d);
      return d;
    },
    frequency: param,
    Q: param,
    gain: param,
    pan: param,
    delayTime: param,
  };
  return n;
}
/** Контекст-заглушка; panner=false — как старый Safari без createStereoPanner. */
function fakeCtx(panner: boolean): { c: BaseAudioContext; made: FakeNode[] } {
  const made: FakeNode[] = [];
  const mk = (kind: string) => (): FakeNode => {
    const n = fakeNode(kind);
    made.push(n);
    return n;
  };
  const c: Record<string, unknown> = {
    createBiquadFilter: mk('biquad'),
    createWaveShaper: mk('shaper'),
    createGain: mk('gain'),
    createDelay: mk('delay'),
  };
  if (panner) c.createStereoPanner = mk('pan');
  return { c: c as unknown as BaseAudioContext, made };
}
/** Доходит ли сигнал от узла до выхода. */
function reaches(from: FakeNode, out: FakeNode, seen = new Set<FakeNode>()): boolean {
  if (from === out) return true;
  if (seen.has(from)) return false;
  seen.add(from);
  return from.to.some((n) => reaches(n, out, seen));
}

describe('общий срез музыки', () => {
  it('открыт, под водой глохнет, в чайхане музыка зоны — за стеной', () => {
    expect(toneHz(0, false, false)).toBe(18000);
    expect(toneHz(1, false, false)).toBe(18000);
    expect(toneHz(0, true, false)).toBe(700);
    expect(toneHz(-1, false, false)).toBe(1400);
    expect(toneHz(-1, true, false)).toBe(1400);
  });
  it('своя кассета под водой глохнет так же, а стена чайханы её не глушит', () => {
    expect(toneHz(0, true, true)).toBe(700);
    expect(toneHz(0, false, true)).toBe(18000);
    expect(toneHz(-1, false, true)).toBe(18000);
    expect(toneHz(-1, true, true)).toBe(700);
  });
});

describe('прогрев звуков без requestIdleCallback', () => {
  it('сначала лёгкие звуки, долгие — когда остались только они', () => {
    const q: [string, string][] = [
      ['die', 'brick'],
      ['upgrade', 'brick'],
      ['step', 'brick'],
      ['jump', 'brick'],
    ];
    const order: string[] = [];
    while (q.length) order.push(q.splice(warmPick(q), 1)[0]![0]);
    expect(order).toEqual(['step', 'jump', 'die', 'upgrade']);
  });
  it('лёгкий звук впереди очереди берётся сразу; пустая очередь не ломает', () => {
    expect(
      warmPick([
        ['step', 'brick'],
        ['die', 'brick'],
      ]),
    ).toBe(0);
    expect(warmPick([['die', 'brick']])).toBe(0);
    expect(warmPick([])).toBe(0);
  });
});

describe('цепочки эффектов без createStereoPanner (старый Safari)', () => {
  it('рифф собирается и доходит до выхода', () => {
    const { c, made } = fakeCtx(false);
    const out = fakeNode('out');
    const input = makeInsert(c, 'riff', out as unknown as AudioNode) as unknown as FakeNode | null;
    expect(input).not.toBeNull();
    expect(reaches(input!, out)).toBe(true);
    expect(made.some((n) => n.kind === 'pan')).toBe(false);
  });
  it('с панорамой рифф по-прежнему раскладывается по краям', () => {
    const { c, made } = fakeCtx(true);
    const out = fakeNode('out');
    const input = makeInsert(c, 'riff', out as unknown as AudioNode) as unknown as FakeNode;
    expect(reaches(input, out)).toBe(true);
    expect(made.filter((n) => n.kind === 'pan')).toHaveLength(2);
  });
  it('остальным цепочкам панорама не нужна', () => {
    for (const inst of ['solo', 'cowbell', 'b808', 'bass'] as const) {
      const { c } = fakeCtx(false);
      const out = fakeNode('out');
      const input = makeInsert(c, inst, out as unknown as AudioNode) as unknown as FakeNode | null;
      expect(input, inst).not.toBeNull();
      expect(reaches(input!, out), inst).toBe(true);
    }
  });
});
