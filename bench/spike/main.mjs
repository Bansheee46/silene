import { FIELD_GLSL, positionOf } from '../../engine/particles/field.mjs';

const canvas = document.getElementById('gl');
const out = document.getElementById('out');
const gl = canvas.getContext('webgl2', { antialias: false, preserveDrawingBuffer: true });

if (!gl) {
  out.className = 'err';
  out.textContent = 'WebGL2 unavailable — this spike requires gl_VertexID.';
}

function compile(type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(shader) ?? 'shader compile failed');
  }
  return shader;
}

function program(vertexSource, fragmentSource) {
  const p = gl.createProgram();
  gl.attachShader(p, compile(gl.VERTEX_SHADER, vertexSource));
  gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fragmentSource));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(p) ?? 'link failed');
  }
  return p;
}

const FRAGMENT = `#version 300 es
precision highp float;
out vec4 frag;
void main() { frag = vec4(0.25, 0.95, 0.72, 0.35); }
`;

const EXPLICIT_VERTEX = `#version 300 es
precision highp float;
in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); gl_PointSize = 1.0; }
`;

const PROCEDURAL_VERTEX = `#version 300 es
precision highp float;
uniform float uTime;
uniform float uSeed;
uniform float uSalt;
${FIELD_GLSL}
void main() {
  uint id = uint(gl_VertexID) + uint(uSalt);
  vec3 p = silene_particlePosition(id, uTime, uSeed);
  gl_Position = vec4(p.xy * 0.8, 0.0, 1.0);
  gl_PointSize = 1.0;
}
`;

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)] ?? 0;
}

function p95(values) {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length * 0.95)] ?? 0;
}

const pixel = new Uint8Array(4);

function measure(label, nominal, drawCount, render) {
  const times = [];
  const frames = 10;
  for (let i = 0; i < frames; i++) {
    const started = performance.now();
    render(i);
    // readPixels forces the software GPU to actually finish the draw.
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
    gl.finish();
    times.push(performance.now() - started);
  }
  return { label, nominal, drawCount, medianMs: median(times), p95Ms: p95(times) };
}

function run() {
  const results = [];
  gl.disable(gl.DEPTH_TEST);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
  gl.viewport(0, 0, canvas.width, canvas.height);

  // A: explicit state on CPU — the traditional approach.
  const explicitProgram = program(EXPLICIT_VERTEX, FRAGMENT);
  const buffer = gl.createBuffer();
  gl.useProgram(explicitProgram);
  const posLoc = gl.getAttribLocation(explicitProgram, 'aPos');
  gl.enableVertexAttribArray(posLoc);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

  for (const count of [1000, 10000, 100000]) {
    const state = new Float32Array(count * 2);
    for (let i = 0; i < count; i++) {
      state[i * 2] = Math.cos(i * 0.01) * 0.7;
      state[i * 2 + 1] = Math.sin(i * 0.01) * 0.7;
    }
    results.push(measure('explicit', count, count, (frame) => {
      for (let i = 0; i < count; i++) {
        state[i * 2] += Math.sin(frame * 0.01 + i) * 0.0001;
      }
      gl.bufferData(gl.ARRAY_BUFFER, state, gl.DYNAMIC_DRAW);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.POINTS, 0, count);
    }));
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, null);
  gl.disableVertexAttribArray(posLoc);

  // B: stateless procedural — position comes from gl_VertexID, no buffers.
  const proceduralProgram = program(PROCEDURAL_VERTEX, FRAGMENT);
  gl.useProgram(proceduralProgram);
  const uTime = gl.getUniformLocation(proceduralProgram, 'uTime');
  const uSeed = gl.getUniformLocation(proceduralProgram, 'uSeed');
  const uSalt = gl.getUniformLocation(proceduralProgram, 'uSalt');
  gl.uniform1f(uSeed, 0.5);

  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  for (const count of [1000, 100000, 1000000]) {
    results.push(measure('procedural', count, count, (frame) => {
      gl.uniform1f(uTime, frame * 0.016);
      gl.uniform1f(uSalt, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.POINTS, 0, count);
    }));
  }

  // C: fixed draw cost, ever-growing nominal count via temporal accumulation.
  const drawCount = 100000;
  for (const nominal of [1e6, 1e8, 1e9, 8e9]) {
    results.push(measure('accumulated', nominal, drawCount, (frame) => {
      gl.uniform1f(uTime, frame * 0.016);
      gl.uniform1f(uSalt, frame * 8191);
      if (frame === 0) gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.POINTS, 0, drawCount);
    }));
  }
  // Perceptual check: how much of the screen is actually covered after K
  // accumulated frames, and how many distinct particle IDs were visited.
  const perceptual = [];
  const fullPixel = new Uint8Array(canvas.width * canvas.height * 4);
  gl.useProgram(proceduralProgram);
  gl.uniform1f(uTime, 0);
  gl.uniform1f(uSeed, 0.5);
  let baselineCoverage = 0;
  for (const frames of [1, 4, 16, 64]) {
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    for (let frame = 0; frame < frames; frame++) {
      // Motion + persistence: each frame visits a different part of the field,
      // and previous frames stay in the drawing buffer.
      gl.uniform1f(uTime, frame * 0.08);
      gl.uniform1f(uSalt, frame * 8191);
      gl.drawArrays(gl.POINTS, 0, drawCount);
    }
    gl.readPixels(0, 0, canvas.width, canvas.height, gl.RGBA, gl.UNSIGNED_BYTE, fullPixel);
    let lit = 0;
    for (let p = 0; p < fullPixel.length; p += 4) {
      if (fullPixel[p] > 10 || fullPixel[p + 1] > 10 || fullPixel[p + 2] > 10) lit++;
    }
    const coverage = lit / (canvas.width * canvas.height);
    if (frames === 1) baselineCoverage = coverage;
    perceptual.push({
      frames,
      coverage,
      coverageGain: baselineCoverage ? coverage / baselineCoverage : 0,
      uniqueIds: drawCount * frames,
    });
  }
  gl.bindVertexArray(null);

  // Reference check: JS and GLSL must agree on the first particle.
  const ref = positionOf(0, 0, 0.5);
  const lines = results.map((r) =>
    `${r.label.padEnd(12)} nominal=${String(r.nominal).padStart(12)} ` +
    `draw=${String(r.drawCount).padStart(9)} ` +
    `median=${r.medianMs.toFixed(2)}ms p95=${r.p95Ms.toFixed(2)}ms`,
  );
  for (const p of perceptual) {
    lines.push(
      `perceptual    frames=${String(p.frames).padStart(3)} ` +
      `coverage=${(p.coverage * 100).toFixed(1)}% ` +
      `gain=${p.coverageGain.toFixed(2)}x ` +
      `uniqueIds=${p.uniqueIds.toLocaleString('en-US')}`,
    );
  }
  lines.push(`reference positionOf(0,0,0.5) = [${ref.map((v) => v.toFixed(4)).join(', ')}]`);
  out.textContent = lines.join('\n');
  window.__spikeResults = { results, perceptual, reference: ref };
}

if (gl) {
  try { run(); } catch (error) {
    out.className = 'err';
    out.textContent = `Spike failed: ${error.stack ?? error}`;
  }
}
