/* inu.bet Originals: bends a flat drawing like a puppet, so the existing dog art can move.
   Each drawing is laid on a fine grid and every point of the grid can be pushed around.
   Uses the graphics chip; without one the drawing is shown unbent. */

const N = 30;

export class Puppets {
  constructor() {
    const c = this.canvas = document.createElement("canvas"); c.width = c.height = 16;
    const gl = this.gl = c.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: true });
    if (!gl) return;
    c.addEventListener("webglcontextlost", (e) => { e.preventDefault(); this.gl = null; });
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, "#version 300 es\nin vec2 p;in vec2 q;out vec2 t;uniform float s;void main(){t=q;gl_Position=vec4((p.x-.5)*2.*s,(.5-p.y)*2.*s,0,1);}"],
      [gl.FRAGMENT_SHADER, "#version 300 es\nprecision mediump float;in vec2 t;out vec4 o;uniform sampler2D i;void main(){o=texture(i,t);}"]]) {
      const sh = gl.createShader(type); gl.shaderSource(sh, src); gl.compileShader(sh); gl.attachShader(p, sh);
    }
    gl.bindAttribLocation(p, 0, "p"); gl.bindAttribLocation(p, 1, "q"); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { this.gl = null; return; }
    gl.useProgram(p); this.scale = gl.getUniformLocation(p, "s");
    this.rest = new Float32Array((N + 1) ** 2 * 2); const idx = [];
    for (let y = 0, i = 0; y <= N; y++) for (let x = 0; x <= N; x++) { this.rest[i++] = x / N; this.rest[i++] = y / N; if (x < N && y < N) { const a = y * (N + 1) + x; idx.push(a, a + 1, a + N + 1, a + 1, a + N + 2, a + N + 1); } }
    this.count = idx.length; this.points = new Float32Array(this.rest.length);
    this.buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); gl.bufferData(gl.ARRAY_BUFFER, this.points, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, this.rest, gl.STATIC_DRAW); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }
  add(img) {
    const s = { img, tex: null }, gl = this.gl; if (!gl) return s;
    try {
      s.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, s.tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    } catch { s.tex = null; }
    return s;
  }
  /** Draw at the origin of ctx, size x size, top left at (-ax, -ay) of the size. bend(u, v, out) sets out[0], out[1]. */
  draw(ctx, sprite, size, ax, ay, bend, dpr = 1) {
    const gl = this.gl, room = 1.25; // spare space round the drawing for bent edges
    if (!gl || !sprite.tex || !bend) { ctx.drawImage(sprite.img, -ax * size, -ay * size, size, size); return; }
    const px = Math.min(1400, Math.ceil(size * dpr * room)), c = this.canvas;
    if (c.width < px || c.width > px * 1.6) c.width = c.height = Math.ceil(px * 1.12);
    const o = [0, 0], r = this.rest, p = this.points;
    for (let i = 0; i < r.length; i += 2) { o[0] = o[1] = 0; bend(r[i], r[i + 1], o); p[i] = r[i] + o[0]; p[i + 1] = r[i + 1] + o[1]; }
    gl.viewport(0, c.height - px, px, px); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(this.scale, 1 / room); gl.bindTexture(gl.TEXTURE_2D, sprite.tex);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, p);
    gl.drawElements(gl.TRIANGLES, this.count, gl.UNSIGNED_SHORT, 0);
    const pad = (room - 1) / 2, full = size * room;
    ctx.drawImage(c, 0, 0, px, px, -(ax + pad) * size, -(ay + pad) * size, full, full);
  }
}

export const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const mix = (a, b, t) => a + (b - a) * t;
export const loadImage = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error("image missing: " + src)); i.src = src; });
