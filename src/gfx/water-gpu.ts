/**
 * Каустика WebGL2: одна неизменная плитка, пакет прямоугольников воды и две движущиеся
 * выборки в шейдере. Сцена Canvas сюда не копируется. Сбой GL оставляет обычный 2D путь.
 */
import { TILE } from '../config';
import { trackCanvas } from './canvas-memory';

export interface WaterGpuStatus {
  requested: 'auto' | 'canvas';
  backend: 'webgl2' | 'canvas';
  state: 'idle' | 'warming' | 'ready' | 'lost' | 'fallback' | 'disabled';
  /** Шейдер готов к использованию; draws отдельно считает фактические проходы. */
  active: boolean;
  reason: string | null;
  /** Доступный WebGL renderer, не свидетельство GPU-ускорения основного 2D canvas. */
  renderer: string | null;
  shaders: { compiled: number; total: number; parallel: boolean };
  warmupMs: number;
  textureBytes: number;
  /** RGBA8 одного выходного листа; внутренние копии драйвера сюда не входят. */
  targetBytes: number;
  draws: number;
  losses: number;
  restores: number;
}

const status: WaterGpuStatus = {
  requested: 'auto', backend: 'canvas', state: 'idle', active: false, reason: null,
  renderer: null, shaders: { compiled: 0, total: 2, parallel: false }, warmupMs: 0,
  textureBytes: 0, targetBytes: 0, draws: 0, losses: 0, restores: 0,
};
export function waterGpuStatus(): WaterGpuStatus {
  return { ...status, shaders: { ...status.shaders } };
}

const VERTEX = `#version 300 es
precision highp float;
layout(location=0) in vec4 aRect;
layout(location=1) in float aAlpha;
uniform vec4 uView;
uniform float uScale;
out vec2 vPoint;
flat out vec4 vRect;
flat out float vAlpha;
void main() {
  vec2 corner = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1));
  // Один физический пиксель запаса для покрытия дробной границы прямоугольника.
  vec2 point = mix(aRect.xy - 1.0 / uScale, aRect.zw + 1.0 / uScale, corner);
  vec2 clip = (point - uView.xy) / uView.zw * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
  vPoint = point;
  vRect = aRect;
  vAlpha = aAlpha;
}`;
const FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D uTile;
uniform vec4 uOffset;
uniform vec4 uUvScale;
uniform float uScale;
uniform float uLayers;
in vec2 vPoint;
flat in vec4 vRect;
flat in float vAlpha;
out vec4 outColor;
void main() {
  vec2 lo = max(vPoint - 0.5 / uScale, vRect.xy);
  vec2 hi = min(vPoint + 0.5 / uScale, vRect.zw);
  vec2 cover = clamp((hi - lo) * uScale, 0.0, 1.0);
  vec4 color = texture(uTile, (vPoint - uOffset.xy) * uUvScale.xy);
  if (uLayers > 1.0) color += texture(uTile, (vPoint - uOffset.zw) * uUvScale.zw);
  // UNPACK_PREMULTIPLY_ALPHA_WEBGL и premultipliedAlpha:true: RGB уже умножен на A.
  outColor = color * (vAlpha * cover.x * cover.y);
}`;

const MAX_RECTS = 4096;
const STRIDE = 5;
const WARMUP_TIMEOUT = 3000;
type Rows = readonly (readonly number[])[];
interface Uniforms {
  view: WebGLUniformLocation;
  scale: WebGLUniformLocation;
  offset: WebGLUniformLocation;
  uvScale: WebGLUniformLocation;
  layers: WebGLUniformLocation;
}

class WaterGpu {
  readonly canvas: HTMLCanvasElement;
  private gl: WebGL2RenderingContext;
  private program: WebGLProgram | null = null;
  private vertex: WebGLShader | null = null;
  private fragment: WebGLShader | null = null;
  private buffer: WebGLBuffer | null = null;
  private vao: WebGLVertexArrayObject | null = null;
  private texture: WebGLTexture | null = null;
  private source: HTMLCanvasElement | null = null;
  private uniforms: Uniforms | null = null;
  private instances = new Float32Array(MAX_RECTS * STRIDE);
  private limit = 0;
  private generation = 0;
  private ready = false;
  private viewW = 0;
  private viewH = 0;
  private scale = 0;

  constructor() {
    this.canvas = trackCanvas(document.createElement('canvas'));
    this.canvas.width = this.canvas.height = 4;
    const gl = this.canvas.getContext('webgl2', {
      alpha: true, premultipliedAlpha: true, antialias: false, depth: false,
      stencil: false, preserveDrawingBuffer: false, powerPreference: 'high-performance',
    });
    if (!gl) throw new Error('WebGL2 недоступен');
    this.gl = gl;
    this.canvas.addEventListener('webglcontextlost', (event) => {
      event.preventDefault();
      this.ready = false;
      this.generation++;
      this.forget();
      status.losses++;
      status.textureBytes = 0;
      status.shaders.compiled = 0;
      Object.assign(status, { backend: 'canvas', state: 'lost', active: false, reason: 'webgl-context-lost' });
    });
    this.canvas.addEventListener('webglcontextrestored', () => {
      status.restores++;
      void this.warm();
    });
  }

  fail(error: unknown): void {
    this.ready = false;
    const gl = this.gl;
    if (!gl.isContextLost()) {
      gl.useProgram(null);
      gl.bindVertexArray(null);
      gl.bindBuffer(gl.ARRAY_BUFFER, null);
      gl.bindTexture(gl.TEXTURE_2D, null);
      gl.deleteProgram(this.program);
      gl.deleteShader(this.vertex);
      gl.deleteShader(this.fragment);
      gl.deleteBuffer(this.buffer);
      gl.deleteVertexArray(this.vao);
      gl.deleteTexture(this.texture);
    }
    this.forget();
    this.canvas.width = this.canvas.height = 4;
    status.textureBytes = 0;
    status.targetBytes = 4 * 4 * 4;
    status.shaders.compiled = 0;
    Object.assign(status, { backend: 'canvas', state: 'fallback', active: false, reason: error instanceof Error ? error.message : String(error) });
  }

  private forget(): void {
    this.program = null;
    this.vertex = this.fragment = null;
    this.buffer = null;
    this.vao = null;
    this.texture = null;
    this.source = null;
    this.uniforms = null;
  }

  async warm(): Promise<void> {
    const generation = ++this.generation;
    try {
      await this.warmGeneration(generation);
    } catch (error) {
      // Старый async warm не владеет ресурсами восстановленного контекста.
      if (generation === this.generation && !this.gl.isContextLost()) this.fail(error);
    }
  }

  private async warmGeneration(generation: number): Promise<void> {
    const start = performance.now();
    if (this.gl.isContextLost()) return;
    this.ready = false;
    this.source = null;
    this.viewW = this.viewH = this.scale = 0;
    Object.assign(status, { backend: 'canvas', state: 'warming', active: false, reason: null, textureBytes: 0 });
    status.shaders.compiled = 0;
    const gl = this.gl;
    const debug = gl.getExtension('WEBGL_debug_renderer_info');
    status.renderer = String(gl.getParameter(debug ? debug.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
    this.limit = Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE) as number, gl.getParameter(gl.MAX_VIEWPORT_DIMS)[0] as number, gl.getParameter(gl.MAX_VIEWPORT_DIMS)[1] as number);
    const parallel = gl.getExtension('KHR_parallel_shader_compile');
    status.shaders.parallel = !!parallel;
    const vertex = gl.createShader(gl.VERTEX_SHADER);
    const fragment = gl.createShader(gl.FRAGMENT_SHADER);
    const program = gl.createProgram();
    if (!vertex || !fragment || !program) throw new Error('Не удалось создать шейдер воды');
    this.vertex = vertex;
    this.fragment = fragment;
    this.program = program;
    gl.shaderSource(vertex, VERTEX);
    gl.shaderSource(fragment, FRAGMENT);
    gl.compileShader(vertex);
    gl.compileShader(fragment);
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    if (parallel) {
      while (true) {
        // После await контекст уже мог восстановиться: старый handle даже не читаем.
        if (generation !== this.generation || gl.isContextLost()) return;
        if (gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)) break;
        if (performance.now() - start > WARMUP_TIMEOUT) throw new Error('Таймаут подготовки шейдера воды');
        await new Promise<void>((resolve) => setTimeout(resolve, 16));
      }
    }
    if (generation !== this.generation || gl.isContextLost()) return;
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error('Шейдер воды: ' + (gl.getProgramInfoLog(program) || gl.getShaderInfoLog(vertex) || gl.getShaderInfoLog(fragment) || 'ошибка компиляции'));
    status.shaders.compiled = 2;
    const uniforms = {} as Uniforms;
    for (const [field, name] of [['view', 'uView'], ['scale', 'uScale'], ['offset', 'uOffset'], ['uvScale', 'uUvScale'], ['layers', 'uLayers']] as const) {
      const location = gl.getUniformLocation(program, name);
      if (!location) throw new Error('Нет uniform ' + name);
      uniforms[field] = location;
    }
    this.uniforms = uniforms;
    this.buffer = gl.createBuffer();
    this.vao = gl.createVertexArray();
    this.texture = gl.createTexture();
    if (!this.buffer || !this.vao || !this.texture) throw new Error('Не удалось выделить ресурсы воды');
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, this.instances.byteLength, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, STRIDE * 4, 0);
    gl.vertexAttribDivisor(0, 1);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 1, gl.FLOAT, false, STRIDE * 4, 4 * 4);
    gl.vertexAttribDivisor(1, 1);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.useProgram(program);
    gl.uniform1i(gl.getUniformLocation(program, 'uTile'), 0);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.STENCIL_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.enable(gl.SCISSOR_TEST);
    gl.clearColor(0, 0, 0, 0);
    // Первый настоящий draw до игры прогревает отложенную компиляцию драйвера.
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]));
    this.instances.set([0, 0, 4, 4, 0.05]);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.instances, 0, STRIDE);
    gl.viewport(0, 0, 4, 4);
    gl.scissor(0, 0, 4, 4);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform4f(uniforms.view, 0, 0, 4, 4);
    gl.uniform1f(uniforms.scale, 1);
    gl.uniform4f(uniforms.offset, 0, 0, 0, 0);
    gl.uniform4f(uniforms.uvScale, 1, 1, 1, 1);
    gl.uniform1f(uniforms.layers, 2);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 1);
    const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    if (!fence) throw new Error('Не удалось прогреть GPU воды');
    gl.flush();
    try {
      while (true) {
        if (generation !== this.generation || gl.isContextLost()) return;
        if (gl.clientWaitSync(fence, 0, 0) !== gl.TIMEOUT_EXPIRED) break;
        if (performance.now() - start > WARMUP_TIMEOUT) throw new Error('Таймаут первого GPU-прохода воды');
        await new Promise<void>((resolve) => setTimeout(resolve, 16));
      }
    } finally {
      if (generation === this.generation && !gl.isContextLost()) gl.deleteSync(fence);
    }
    if (generation !== this.generation || gl.isContextLost()) return;
    if (gl.getError() !== gl.NO_ERROR) throw new Error('WebGL не смог прогреть каустику');
    this.ready = true;
    status.warmupMs = performance.now() - start;
    status.targetBytes = this.canvas.width * this.canvas.height * 4;
    Object.assign(status, { backend: 'webgl2', state: 'ready', active: true, reason: null });
  }

  render(ctx: CanvasRenderingContext2D, source: HTMLCanvasElement, rows: Rows, camX: number, camY: number, time: number, k: number, viewW: number, viewH: number, scale: number): boolean {
    if (!this.ready) return false;
    const r0 = Math.max(0, Math.floor(camY / TILE));
    const r1 = Math.min(rows.length - 1, Math.floor((camY + viewH) / TILE));
    let count = 0;
    let left = viewW + 1;
    let top = viewH + 1;
    let right = -1;
    let bottom = -1;
    const data = this.instances;
    for (let r = r0; r <= r1; r++) {
      const row = rows[r]!;
      for (let j = 0; j < row.length; j += 3) {
        const x0 = Math.max(row[j]!, camX - 1) - camX;
        const x1 = Math.min(row[j + 1]!, camX + viewW + 1) - camX;
        const depth = row[j + 2]!;
        const y0 = r * TILE - camY + (depth === 0 ? 3 : 0);
        const y1 = (r + 1) * TILE - camY;
        if (x1 <= x0 || y1 <= -1 || y0 >= viewH + 1) continue;
        if (count >= MAX_RECTS) { status.reason = 'water-geometry-limit'; return false; }
        const at = count++ * STRIDE;
        data[at] = x0;
        data[at + 1] = y0;
        data[at + 2] = x1;
        data[at + 3] = y1;
        data[at + 4] = 0.05 * Math.max(0.4, 1 - depth / 260);
        left = Math.min(left, x0);
        top = Math.min(top, Math.max(-1, y0));
        right = Math.max(right, x1);
        bottom = Math.max(bottom, Math.min(viewH + 1, y1));
      }
    }
    if (!count) return true;
    left = Math.floor(left * scale) / scale;
    top = Math.floor(top * scale) / scale;
    const width = Math.ceil((right - left) * scale);
    const height = Math.ceil((bottom - top) * scale);
    if (width > this.limit || height > this.limit || source.width < 1 || source.height < 1 || source.width > this.limit || source.height > this.limit) { status.reason = 'water-texture-limit'; return false; }
    const gl = this.gl;
    const uniforms = this.uniforms!;
    // Растём небольшими блоками, а не пересоздаём GPU target при каждом шаге камеры.
    if (viewW !== this.viewW || viewH !== this.viewH || scale !== this.scale) {
      this.viewW = viewW;
      this.viewH = viewH;
      this.scale = scale;
      this.canvas.width = Math.min(this.limit, Math.ceil(width / 64) * 64);
      this.canvas.height = Math.min(this.limit, Math.ceil(height / 64) * 64);
    } else {
      if (width > this.canvas.width) this.canvas.width = Math.min(this.limit, Math.ceil(width / 64) * 64);
      if (height > this.canvas.height) this.canvas.height = Math.min(this.limit, Math.ceil(height / 64) * 64);
    }
    status.targetBytes = this.canvas.width * this.canvas.height * 4;
    gl.useProgram(this.program);
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.texture);
    if (this.source !== source) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      // Проверка только при смене неизменного ресурса, не в обычном горячем кадре.
      if (gl.getError() !== gl.NO_ERROR) throw new Error('Не удалось загрузить плитку каустики в GPU');
      this.source = source;
      status.textureBytes = source.width * source.height * 4;
    }
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, count * STRIDE);
    const vy = this.canvas.height - height;
    gl.viewport(0, vy, width, height);
    gl.scissor(0, vy, width, height);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform4f(uniforms.view, left, top, width / scale, height / scale);
    gl.uniform1f(uniforms.scale, scale);
    gl.uniform4f(uniforms.offset, -camX + time * 0.07, -camY - time * 0.03, -camX - time * 0.11 + 17, -camY + time * 0.05);
    gl.uniform4f(uniforms.uvScale, k / source.width, k / source.height, k / (1.3 * source.width), k / (0.8 * source.height));
    gl.uniform1f(uniforms.layers, scale < 2 ? 1 : 2);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
    ctx.save();
    try {
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 1;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(this.canvas, 0, 0, width, height, left, top, width / scale, height / scale);
    } finally {
      ctx.restore();
    }
    status.draws++;
    status.reason = null;
    return true;
  }
}

let backend: WaterGpu | null = null;
let preparation: Promise<void> | null = null;

/** Вызывается до первого кадра игры; при неподдерживаемом GL загрузка продолжается с Canvas. */
export function prepareWaterGpu(): Promise<void> {
  return (preparation ??= prepare());
}

async function prepare(): Promise<void> {
  if (typeof document === 'undefined') return;
  if (new URLSearchParams(location.search).get('water') === 'canvas') {
    Object.assign(status, { requested: 'canvas', state: 'disabled', reason: 'canvas-selected' });
    return;
  }
  try {
    backend = new WaterGpu();
    await backend.warm();
  } catch (error) {
    if (backend) backend.fail(error);
    else Object.assign(status, { backend: 'canvas', state: 'fallback', active: false, reason: error instanceof Error ? error.message : String(error) });
  }
}

/** false — вызывающий рисует те же слои portable Canvas; true — каустика обработана. */
export function renderGpuCaustics(ctx: CanvasRenderingContext2D, source: HTMLCanvasElement, rows: Rows, camX: number, camY: number, time: number, k: number, viewW: number, viewH: number, scale: number): boolean {
  try {
    return backend?.render(ctx, source, rows, camX, camY, time, k, viewW, viewH, scale) ?? false;
  } catch (error) {
    backend?.fail(error);
    return false;
  }
}
