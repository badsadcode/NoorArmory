import { bake, type BakeInput } from './bake';
self.onmessage = (e: MessageEvent<{ id: number; input: BakeInput; size: number }>) => {
  const { id, input, size } = e.data;
  try { const b = bake(input, size), move = [b.color.buffer, b.orm.buffer, b.normal.buffer, ...(b.emissive ? [b.emissive.buffer] : []), ...b.parts.flatMap(p => [p.position.buffer, p.normal.buffer, p.uv.buffer, p.index.buffer])]; (self as unknown as Worker).postMessage({ id, baked: b }, [...new Set(move)] as Transferable[]); }
  catch (x) { (self as unknown as Worker).postMessage({ id, error: String((x as Error).stack ?? x) }); }
};
