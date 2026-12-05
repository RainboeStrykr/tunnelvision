/**
 * Ridgeline Dither Footer — Vanilla JS Implementation
 * A quiet, airy site footer with animated mountain ridges in ordered dither
 */

(function() {
  'use strict';

  // ============================================================================
  // CONFIGURATION & PRESETS
  // ============================================================================

  const PRESETS = {
    evergreen: {
      paper: '#f3f8f5',
      ink: '#14211a',
      muted: '#67776e',
      line: '#dce8e1',
      heart: '#e5484d',
      tones: ['#f3f8f5', '#d4ecdf', '#a5d7bb', '#69b38a', '#2e7c52', '#145131', '#0a2d1a']
    },
    glacier: {
      paper: '#f2f6fa',
      ink: '#121b26',
      muted: '#637184',
      line: '#dae3ed',
      heart: '#e5484d',
      tones: ['#f2f6fa', '#d6e6f4', '#a8cae7', '#6b9ecc', '#34679a', '#1a3e66', '#0b2140']
    },
    night: {
      paper: '#08100c',
      ink: '#e2eee7',
      muted: '#7d9286',
      line: '#18271f',
      heart: '#ff6369',
      tones: ['#08100c', '#0c1c14', '#123224', '#1a4b33', '#256a48', '#3a8c63', '#62b388']
    },
    tunnelvision: {
      paper: '#0e1017',
      ink: '#f4efe3',
      muted: '#9ba1b9',
      line: '#262b3e',
      heart: '#8f9ddf',
      tones: ['#0e1017', '#151927', '#1d2338', '#262e4a', '#30395e', '#3d4675', '#4f5a92']
    }
  };

  const BAYER = [
    0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26,
    12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22,
    3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25,
    15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21
  ].map(v => (v + 0.5) / 64);

  // ============================================================================
  // UTILITY FUNCTIONS
  // ============================================================================

  function hexToRgb(hex) {
    const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec((hex || '').trim());
    if (!m) return null;
    const h = m[1].length === 3 ? m[1].split('').map(c => c + c).join('') : m[1];
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }

  function packRgb(rgb) {
    return ((255 << 24) | (rgb[2] << 16) | (rgb[1] << 8) | rgb[0]) >>> 0;
  }

  function dither(tone, n, b) {
    const t = tone < 0 ? 0 : tone > 1 ? 1 : tone;
    const v = Math.floor(t * (n - 1) + b);
    return v > n - 1 ? n - 1 : v;
  }

  function hash(x, y, seed) {
    let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(seed | 0, 1442695041);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }

  function noise(x, y, seed) {
    const xi = Math.floor(x), yi = Math.floor(y);
    const xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf);
    const v = yf * yf * (3 - 2 * yf);
    const a = hash(xi, yi, seed);
    const b = hash(xi + 1, yi, seed);
    const c = hash(xi, yi + 1, seed);
    const d = hash(xi + 1, yi + 1, seed);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }

  function fbm(x, y, seed, octaves) {
    let sum = 0, amp = 0.5, norm = 0;
    for (let o = 0; o < octaves; o++) {
      sum += noise(x, y, seed + o * 31) * amp;
      norm += amp;
      x *= 2.03;
      y *= 2.03;
      amp *= 0.5;
    }
    return norm > 0 ? sum / norm : 0;
  }

  function smooth(e0, e1, x) {
    const t = e1 === e0 ? (x < e0 ? 0 : 1) : Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  }

  function ease(t) {
    const c = t < 0 ? 0 : t > 1 ? 1 : t;
    return 1 - Math.pow(1 - c, 3);
  }

  function ridgeline(cols, rows, i, layers, seed, margin) {
    const k = layers > 1 ? i / (layers - 1) : 1;
    const n = cols + margin * 2;
    const out = new Float32Array(n);
    const base = rows * (0.38 + 0.66 * Math.pow(k, 1.4));
    const amp = rows * (0.2 + 0.24 * k);
    const freq = 6 - 3.8 * k;
    const flankL = rows * 0.5 * k * k * k * (0.55 + 0.6 * hash(i, 11, seed));
    const flankR = rows * 0.5 * k * k * k * (0.55 + 0.6 * hash(i, 13, seed));
    const ceil = rows * 0.17;
    const tilt = (hash(i, 7, seed) - 0.5) * rows * 0.34 * (0.4 + k);
    const s = (seed | 0) * 13 + i * 101;

    for (let x = 0; x < n; x++) {
      const u = (x - margin) / cols;
      const r1 = 1 - Math.abs(noise(u * freq + i * 3.7, 0.5, s) * 2 - 1);
      const r2 = 1 - Math.abs(noise(u * freq * 2.3, 3.5, s + 1) * 2 - 1);
      const f = fbm(u * freq * 4.1, 9.5, s + 2, 3);
      const h = r1 * r1 * 0.62 + r2 * 0.24 + f * 0.14;
      const e = Math.min(1.2, Math.abs(u * 2 - 1));
      const y = base - h * amp + tilt * (u - 0.5) * 2 - (u < 0.5 ? flankL : flankR) * e * e * Math.sqrt(e);
      out[x] = y < ceil ? ceil - (ceil - y) * 0.25 : y;
    }
    return out;
  }

  function elevation(crest, rows, layer, layers) {
    const up = rows > 0 ? 1 - Math.min(1, Math.max(0, crest / rows)) : 0;
    return Math.round(420 + up * 2600 + (layers - 1 - layer) * 140);
  }

  // ============================================================================
  // RIDGELINE FOOTER CLASS
  // ============================================================================

  class RidgelineFooter {
    constructor(mountEl, config = {}) {
      this.mount = mountEl;
      this.config = {
        preset: config.preset || 'evergreen',
        seed: config.seed || 7,
        ridges: Math.max(2, Math.min(9, config.ridges || 6)),
        pixel: Math.max(1, config.pixel || 2),
        mist: Math.max(0, Math.min(1, config.mist ?? 0.8)),
        drift: config.drift ?? 1,
        radius: config.radius || 130,
        interactive: config.interactive !== false,
        altimeter: config.altimeter !== false,
        height: config.height || '680px',
        sceneMinHeight: config.sceneMinHeight || '260px'
      };

      this.colors = PRESETS[this.config.preset] || PRESETS.evergreen;
      this.revealAt = null;
      this.inView = false;
      this.raf = 0;
      this.visible = true;
      this.awake = true;
      this.lastDraw = 0;
      this.lastTick = performance.now();

      // Pointer state
      this.tx = 0;
      this.ty = 0;
      this.ex = 0;
      this.ey = 0;
      this.inside = false;
      this.clear = 0;
      this.pt = 0;
      this.pe = 0;
      this.windV = 0;
      this.windX = 0;

      // Altimeter
      this.altShown = false;
      this.altLabel = '';

      this.init();
    }

    init() {
      this.render();
      this.setupCanvas();
      this.setupObservers();
      this.setupEvents();
      this.startLoop();
    }

    render() {
      const year = new Date().getFullYear();
      
      this.mount.innerHTML = `
        <footer class="rdf-root" style="min-height: ${this.config.height}">
          <div class="rdf-frame">
            <div class="rdf-top">
              <div class="rdf-brand">
                <a class="rdf-logo rdf-r" href="#" style="--d: 140">
                  <svg class="rdf-mark" viewBox="0 0 30 21" aria-hidden="true">
                    <path fill="currentColor" d="M0 21 L10.5 3 L16 12.2 L20.5 6.5 L30 21 Z" />
                    <rect class="rdf-mist-a" x="-2" y="12.6" width="19" height="1.7" />
                    <rect class="rdf-mist-b" x="13" y="16.4" width="19" height="1.7" />
                  </svg>
                  <span>Tunnelvision</span>
                </a>
                <p class="rdf-tag rdf-r" style="--d: 230">Focus tools for teams who need to dim the noise and ship what matters.</p>
                <ul class="rdf-social">
                  <li class="rdf-r" style="--d: 320">
                    <a href="https://github.com/YOUR-USERNAME/tunnelvision" aria-label="GitHub">
                      <svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.48 2 2 6.58 2 12.23c0 4.52 2.87 8.35 6.84 9.7.5.1.68-.22.68-.49 0-.24-.01-.88-.01-1.73-2.78.62-3.37-1.37-3.37-1.37-.45-1.18-1.11-1.5-1.11-1.5-.91-.64.07-.62.07-.62 1 .07 1.53 1.06 1.53 1.06.89 1.57 2.34 1.12 2.91.85.09-.66.35-1.12.63-1.37-2.22-.26-4.56-1.14-4.56-5.07 0-1.12.39-2.03 1.03-2.75-.1-.26-.45-1.3.1-2.71 0 0 .84-.28 2.75 1.05A9.4 9.4 0 0 1 12 6.84c.85 0 1.71.12 2.51.34 1.91-1.33 2.75-1.05 2.75-1.05.55 1.41.2 2.45.1 2.71.64.72 1.03 1.63 1.03 2.75 0 3.94-2.34 4.81-4.57 5.06.36.32.68.94.68 1.9 0 1.37-.01 2.47-.01 2.81 0 .27.18.6.69.49A10.1 10.1 0 0 0 22 12.23C22 6.58 17.52 2 12 2z" /></svg>
                    </a>
                  </li>
                  <li class="rdf-r" style="--d: 380">
                    <a href="https://x.com" aria-label="X">
                      <svg viewBox="0 0 24 24" fill="currentColor"><path d="M17.75 3h3.07l-6.71 7.67L22 21h-6.18l-4.84-6.33L5.44 21H2.37l7.18-8.2L2 3h6.33l4.37 5.78L17.75 3zm-1.08 16.2h1.7L7.4 4.73H5.58L16.67 19.2z" /></svg>
                    </a>
                  </li>
                </ul>
              </div>
              <nav class="rdf-col" aria-label="Product">
                <h3 class="rdf-r" style="--d: 260">Product</h3>
                <ul>
                  <li class="rdf-r" style="--d: 330"><a class="rdf-link" href="#features">Features</a></li>
                  <li class="rdf-r" style="--d: 385"><a class="rdf-link" href="#">Download</a></li>
                  <li class="rdf-r" style="--d: 440"><a class="rdf-link" href="#">Pricing</a></li>
                </ul>
              </nav>
              <nav class="rdf-col" aria-label="Resources">
                <h3 class="rdf-r" style="--d: 370">Resources</h3>
                <ul>
                  <li class="rdf-r" style="--d: 440"><a class="rdf-link" href="#faq">FAQ</a></li>
                  <li class="rdf-r" style="--d: 495"><a class="rdf-link" href="#">Documentation</a></li>
                  <li class="rdf-r" style="--d: 550"><a class="rdf-link" href="#">Support</a></li>
                </ul>
              </nav>
              <nav class="rdf-col" aria-label="Company">
                <h3 class="rdf-r" style="--d: 480">Company</h3>
                <ul>
                  <li class="rdf-r" style="--d: 550"><a class="rdf-link" href="#">About</a></li>
                  <li class="rdf-r" style="--d: 605"><a class="rdf-link" href="https://github.com/YOUR-USERNAME/tunnelvision">Open Source</a></li>
                  <li class="rdf-r" style="--d: 660"><a class="rdf-link" href="#">Contact</a></li>
                </ul>
              </nav>
            </div>
            <div class="rdf-bar rdf-r" style="--d: 1250">
              <p>© ${year} Tunnelvision. All rights reserved.</p>
              <a class="rdf-credit" href="#">
                Made with
                <svg class="rdf-heart" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="currentColor" d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.7 4.5c2.1 0 3.6 1.1 5.3 3 1.7-1.9 3.2-3 5.3-3 3.7 0 5.8 3.9 4.3 7.3C19.5 16.4 12 21 12 21z" />
                </svg>
                <span class="rdf-sr">love</span>
                by the community
              </a>
            </div>
            <div class="rdf-scene">
              <canvas aria-hidden="true"></canvas>
              <div class="rdf-alt" aria-hidden="true">
                <b></b><i></i><span></span>
              </div>
            </div>
          </div>
        </footer>
      `;

      this.root = this.mount.querySelector('.rdf-root');
      this.scene = this.mount.querySelector('.rdf-scene');
      this.canvas = this.mount.querySelector('canvas');
      this.alt = this.mount.querySelector('.rdf-alt');
      this.altText = this.alt.querySelector('span');
      this.applyStyles();
    }

    applyStyles() {
      const c = this.colors;
      const deep = c.tones[Math.max(1, c.tones.length - 2)];
      const accent = c.tones[Math.max(1, c.tones.length - 3)];

      this.root.style.setProperty('--rdf-paper', c.paper);
      this.root.style.setProperty('--rdf-ink', c.ink);
      this.root.style.setProperty('--rdf-muted', c.muted);
      this.root.style.setProperty('--rdf-line', c.line);
      this.root.style.setProperty('--rdf-heart', c.heart);
      this.root.style.setProperty('--rdf-deep', deep);
      this.root.style.setProperty('--rdf-accent', accent);
      this.root.style.setProperty('--rdf-scene-min', this.config.sceneMinHeight);
    }

    setupCanvas() {
      this.ctx = this.canvas.getContext('2d');
      this.layout();
    }

    layout() {
      const rect = this.scene.getBoundingClientRect();
      const p = this.config.pixel;
      
      this.cols = Math.max(8, Math.ceil(rect.width / p));
      this.rows = Math.max(8, Math.ceil(rect.height / p));
      this.canvas.width = this.cols;
      this.canvas.height = this.rows;
      this.canvas.style.width = this.cols * p + 'px';
      this.canvas.style.height = this.rows * p + 'px';

      this.img = this.ctx.createImageData(this.cols, this.rows);
      this.buf = new Uint32Array(this.img.data.buffer);

      this.margin = Math.ceil(this.cols * 0.045) + 3;
      this.ceil = Math.max(this.rows * 0.17, 92 / p);
      this.fadeTo = Math.max(this.rows * 0.3, 128 / p);

      this.palette = new Uint32Array(
        this.colors.tones.map(t => packRgb(hexToRgb(t) || [128, 128, 128]))
      );

      this.generateRidges();
      this.generateFog();
    }

    generateRidges() {
      const { cols, rows, margin, config } = this;
      const layers = config.ridges;

      this.tops = [];
      this.pools = [];
      this.colTop = new Float32Array(layers * cols);
      this.colSlope = new Float32Array(layers * cols);
      this.colPool = new Float32Array(layers * cols);

      for (let i = 0; i < layers; i++) {
        const t = ridgeline(cols, rows, i, layers, config.seed, margin);
        for (let x = 0; x < t.length; x++) {
          if (t[x] < this.ceil) t[x] = this.ceil - (this.ceil - t[x]) * 0.2;
        }

        const pool = new Float32Array(t.length);
        for (let x = 0; x < t.length; x++) {
          pool[x] = 0.45 + 1.1 * fbm(((x - margin) / cols) * 4, i * 5.3, config.seed + 9, 2);
        }

        this.tops.push(t);
        this.pools.push(pool);
      }
    }

    generateFog() {
      this.fw = (this.cols >> 1) + 2;
      this.fh = (this.rows >> 1) + 2;
      this.fog = new Float32Array(this.fw * this.fh);
    }

    setupObservers() {
      // Intersection observer for reveal
      this.io = new IntersectionObserver(entries => {
        if (entries.some(e => e.isIntersecting)) {
          if (this.revealAt === null) {
            this.revealAt = performance.now();
          }
          this.inView = true;
          this.root.classList.add('rdf-in');
          this.io.disconnect();
        }
      }, { threshold: 0.2 });
      this.io.observe(this.root);

      // Resize observer
      this.ro = new ResizeObserver(() => {
        this.layout();
        this.draw(performance.now());
        this.wake();
      });
      this.ro.observe(this.scene);

      // Visibility observer
      this.vo = new IntersectionObserver(entries => {
        this.visible = entries[0] ? entries[0].isIntersecting : true;
        if (this.visible) {
          this.lastTick = performance.now();
          this.wake();
        }
      });
      this.vo.observe(this.root);
    }

    setupEvents() {
      this.onMove = this.handleMove.bind(this);
      this.onLeave = this.handleLeave.bind(this);
      this.onDown = this.handleDown.bind(this);

      this.root.addEventListener('pointermove', this.onMove);
      this.root.addEventListener('pointerleave', this.onLeave);
      this.root.addEventListener('pointerdown', this.onDown);
    }

    handleMove(e) {
      if (!this.config.interactive && !this.config.altimeter) return;

      const b = this.root.getBoundingClientRect();
      this.pt = b.width > 0 ? ((e.clientX - b.left) / b.width) * 2 - 1 : 0;

      const s = this.scene.getBoundingClientRect();
      const p = this.config.pixel;
      const lx = (e.clientX - s.left) / p;
      const ly = (e.clientY - s.top) / p;

      const was = this.inside;
      this.inside = lx >= 0 && ly >= 0 && lx < this.cols && ly < this.rows;
      this.tx = lx;
      this.ty = ly;

      if (this.inside && !was) {
        this.ex = this.tx;
        this.ey = this.ty;
      }

      this.wake();
    }

    handleLeave() {
      this.pt = 0;
      this.inside = false;
      this.wake();
    }

    handleDown(e) {
      if (!this.config.interactive || !this.inside) return;
      if (e.target.closest('a,button')) return;

      this.windV += this.tx < this.cols / 2 ? 1.4 : -1.4;
      this.wake();
    }

    draw(now) {
      if (!this.img) return;

      const dt = Math.min(64, now - this.lastTick);
      this.lastTick = now;

      const age = this.revealAt === null ? -1 : now - this.revealAt;

      // Easing
      const ease = 1 - Math.pow(0.82, dt / 16.7);
      const slow = 1 - Math.pow(0.93, dt / 16.7);

      this.ex += (this.tx - this.ex) * ease;
      this.ey += (this.ty - this.ey) * ease;
      this.clear += ((this.inside && this.config.interactive ? 1 : 0) - this.clear) * slow;
      this.pe += (this.pt - this.pe) * slow;
      this.windV *= Math.pow(0.965, dt / 16.7);
      this.windX += (this.windV * dt) / 1000;

      this.updateFog(now);
      this.updateRidges(age);
      this.renderScene(age);
      this.updateAltimeter();

      const settling = 
        Math.abs(this.tx - this.ex) + Math.abs(this.ty - this.ey) > 0.05 ||
        Math.abs((this.inside && this.config.interactive ? 1 : 0) - this.clear) > 0.005 ||
        Math.abs(this.pt - this.pe) > 0.001 ||
        Math.abs(this.windV) > 0.002;

      this.awake = (age >= 0 && age < 3400) || age < 0 || settling || this.config.drift > 0;
    }

    updateFog(now) {
      const fogT = (now / 1000) * 0.045 * Math.max(0, this.config.drift) + this.windX;
      const sx = 9 / this.cols;
      const sy = 4.4 / this.rows;

      for (let gy = 0; gy < this.fh; gy++) {
        const ny = gy * sy;
        for (let gx = 0; gx < this.fw; gx++) {
          const nx = gx * sx + fogT;
          const warp = noise(nx * 0.45 - fogT * 0.6, ny * 0.8, 77) * 0.6;
          const v = fbm(nx + warp, ny + warp * 0.4, 31, 3);
          this.fog[gy * this.fw + gx] = smooth(0.3, 0.74, v);
        }
      }
    }

    updateRidges(age) {
      const { cols, tops, pools, config } = this;
      const layers = config.ridges;

      for (let i = 0; i < layers; i++) {
        const k = i / (layers - 1);
        const rev = age < 0 ? 0 : ease((age - 380 - i * 170) / 1300);
        const rise = (1 - rev) * this.rows * 0.09;
        const shift = Math.round(this.pe * (0.25 + k) * 0.75 * (this.margin - 3));
        const t = tops[i];
        const last = t.length - 1;
        const fogDepth = this.rows * (0.08 + 0.42 * k);

        for (let x = 0; x < cols; x++) {
          const at = x + this.margin + shift;
          this.colTop[i * cols + x] = t[at] + rise;
          this.colSlope[i * cols + x] = t[Math.min(last, at + 2)] - t[Math.max(0, at - 2)];
          this.colPool[i * cols + x] = fogDepth * pools[i][at];
        }
      }
    }

    renderScene(age) {
      const { cols, rows, buf, palette, colTop, colSlope, colPool, fog, fw, config } = this;
      const layers = config.ridges;
      const nTones = palette.length;
      const lift = age < 0 ? 1 : 1 - ease((age - 900) / 1800);
      const mistK = Math.max(0, Math.min(1, config.mist));
      const r = Math.max(1, config.radius / config.pixel);
      const r2 = r * r;

      for (let y = 0; y < rows; y++) {
        const fade = smooth(0, this.fadeTo, y);
        const frow = (y >> 1) * fw;
        const by = (y & 7) * 8;
        const dyc = (y - this.ey) * 1.5;

        for (let x = 0; x < cols; x++) {
          let L = -1;
          for (let i = layers - 1; i >= 0; i--) {
            if (y >= colTop[i * cols + x]) {
              L = i;
              break;
            }
          }

          let tone = 0;
          let mk = 0.3;

          if (L >= 0) {
            const k = L / (layers - 1);
            const toneBase = 0.16 + 0.76 * Math.pow(k, 1.6);
            const d = y - colTop[L * cols + x];
            const depth = colPool[L * cols + x];
            const crest = 1 - smooth(0, depth, d) * (0.88 - 0.45 * k);
            const rev = age < 0 ? 0 : ease((age - 380 - L * 170) / 1300);

            tone = toneBase * crest;
            const sl = colSlope[L * cols + x] * 0.06;
            tone += (sl < -0.2 ? -0.2 : sl > 0.2 ? 0.2 : sl) * (1 - smooth(0, depth * 0.5, d));
            tone += (hash(x + Math.round(colTop[L * cols + x] * 7), d | 0, L) - 0.5) * 0.07 * k;
            tone *= rev;
            mk = 0.95 - 0.5 * k;
          } else {
            tone = 0.05 * smooth(rows * 0.15, rows * 0.6, y);
          }

          let m = fog[frow + (x >> 1)] * mistK * mk;

          if (this.clear > 0.01) {
            const dx = x - this.ex;
            const q = (dx * dx + dyc * dyc) / r2;
            if (q < 4) {
              const c = this.clear * Math.exp(-q);
              m *= 1 - c * 0.92;
              if (L >= 0) {
                const rev = age < 0 ? 0 : ease((age - 380 - L * 170) / 1300);
                tone += c * 0.16 * rev;
              }
            }
          }

          if (tone > 0.93) tone = 0.93;
          m += lift * 0.55;
          if (m > 1) m = 1;
          tone = (tone * (1 - m) + 0.09 * m * (1 - lift)) * fade;

          buf[y * cols + x] = palette[dither(tone, nTones, BAYER[by + (x & 7)])];
        }
      }

      this.ctx.putImageData(this.img, 0, 0);
    }

    updateAltimeter() {
      if (!this.config.altimeter || !this.inside) {
        if (this.altShown) {
          this.alt.style.opacity = '0';
          this.altShown = false;
        }
        return;
      }

      const age = this.revealAt === null ? -1 : performance.now() - this.revealAt;
      if (age < 1600) return;

      const x = Math.max(0, Math.min(this.cols - 1, Math.round(this.ex)));
      const layers = this.config.ridges;

      for (let i = layers - 1; i >= 0; i--) {
        const crest = this.colTop[i * this.cols + x];
        if (this.ey >= crest - 6) {
          const p = this.config.pixel;
          this.alt.style.transform = `translate(${(x * p).toFixed(1)}px,${(crest * p).toFixed(1)}px)`;
          
          const text = elevation(crest, this.rows, i, layers).toLocaleString('en-US') + ' m';
          if (text !== this.altLabel) {
            this.altLabel = text;
            this.altText.textContent = text;
          }

          if (!this.altShown) {
            this.alt.style.opacity = '1';
            this.altShown = true;
          }
          return;
        }
      }

      if (this.altShown) {
        this.alt.style.opacity = '0';
        this.altShown = false;
      }
    }

    startLoop() {
      const loop = (now) => {
        this.raf = 0;
        if (!this.visible) return;

        if (this.revealAt === null) {
          this.raf = requestAnimationFrame(loop);
          return;
        }

        const busy = this.isBusy();
        if (busy || now - this.lastDraw > 32) {
          this.draw(now);
          this.lastDraw = now;
        }

        if (this.awake) this.raf = requestAnimationFrame(loop);
      };

      this.raf = requestAnimationFrame(loop);
    }

    isBusy() {
      const age = this.revealAt === null ? -1 : performance.now() - this.revealAt;
      return (age >= 0 && age < 3400) || this.inside || Math.abs(this.windV) > 0.002 || Math.abs(this.pt - this.pe) > 0.001;
    }

    wake() {
      this.awake = true;
      if (!this.raf && this.visible) {
        this.raf = requestAnimationFrame((now) => this.startLoop());
      }
    }

    destroy() {
      cancelAnimationFrame(this.raf);
      this.io?.disconnect();
      this.ro?.disconnect();
      this.vo?.disconnect();
      this.root.removeEventListener('pointermove', this.onMove);
      this.root.removeEventListener('pointerleave', this.onLeave);
      this.root.removeEventListener('pointerdown', this.onDown);
    }
  }

  // ============================================================================
  // AUTO-INITIALIZE
  // ============================================================================

  function init() {
    const mount = document.getElementById('bwf-mount');
    if (!mount) return;

    // Use custom tunnelvision preset to match the website's dark theme
    new RidgelineFooter(mount, {
      preset: 'tunnelvision',
      seed: 7,
      ridges: 6,
      pixel: 2,
      mist: 0.8,
      drift: 1,
      radius: 130,
      interactive: true,
      altimeter: true,
      height: '680px',
      sceneMinHeight: '260px'
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  // Export for manual initialization
  window.RidgelineFooter = RidgelineFooter;
})();
