// Geometria do corredor: uma via fechada de duas faixas, amostrada em passo fixo
// para que qualquer posicao ao longo da via seja resolvida em tempo constante.

export const CANVAS_W = 1100;
export const CANVAS_H = 600;

const LEFT = 150;
const RIGHT = 880;
const TOP = 140;
const BOTTOM = 458;
const RAIO = 80;

export const PASSO = 3;

export const LARGURA_FAIXA = 27;
export const OFFSET_FAIXA = [-LARGURA_FAIXA / 2, LARGURA_FAIXA / 2];
export const OFFSET_BAIA = LARGURA_FAIXA * 1.62;
export const BORDA_PISTA = LARGURA_FAIXA;
export const BORDA_CALCADA = LARGURA_FAIXA * 2.7;

type Bruto = { x: number; y: number };

function reta(ax: number, ay: number, bx: number, by: number, saida: Bruto[]) {
  const dx = bx - ax;
  const dy = by - ay;
  const comp = Math.hypot(dx, dy);
  const n = Math.max(2, Math.round(comp / 2));
  for (let i = 0; i < n; i++) {
    const t = i / n;
    saida.push({ x: ax + dx * t, y: ay + dy * t });
  }
}

function arco(cx: number, cy: number, r: number, de: number, ate: number, saida: Bruto[]) {
  const a0 = (de * Math.PI) / 180;
  const a1 = (ate * Math.PI) / 180;
  const n = Math.max(8, Math.round((Math.abs(a1 - a0) * r) / 2));
  for (let i = 0; i < n; i++) {
    const a = a0 + (a1 - a0) * (i / n);
    saida.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r });
  }
}

function construirBruto(): Bruto[] {
  const p: Bruto[] = [];
  reta(RIGHT - RAIO, TOP, LEFT + RAIO, TOP, p);
  arco(LEFT + RAIO, TOP + RAIO, RAIO, 270, 180, p);
  reta(LEFT, TOP + RAIO, LEFT, BOTTOM - RAIO, p);
  arco(LEFT + RAIO, BOTTOM - RAIO, RAIO, 180, 90, p);
  reta(LEFT + RAIO, BOTTOM, RIGHT - RAIO, BOTTOM, p);
  arco(RIGHT - RAIO, BOTTOM - RAIO, RAIO, 90, 0, p);
  reta(RIGHT, BOTTOM - RAIO, RIGHT, TOP + RAIO, p);
  arco(RIGHT - RAIO, TOP + RAIO, RAIO, 0, -90, p);
  return p;
}

export type Via = {
  xs: Float64Array;
  ys: Float64Array;
  tx: Float64Array;
  ty: Float64Array;
  nx: Float64Array;
  ny: Float64Array;
  total: number;
  n: number;
};

function construirVia(): Via {
  const bruto = construirBruto();
  const m = bruto.length;

  const acum = new Float64Array(m + 1);
  for (let i = 0; i < m; i++) {
    const a = bruto[i];
    const b = bruto[(i + 1) % m];
    acum[i + 1] = acum[i] + Math.hypot(b.x - a.x, b.y - a.y);
  }
  const comprimento = acum[m];
  const n = Math.floor(comprimento / PASSO);
  const total = n * PASSO;

  const xs = new Float64Array(n);
  const ys = new Float64Array(n);
  let cursor = 0;
  for (let i = 0; i < n; i++) {
    const alvo = i * PASSO;
    while (cursor < m - 1 && acum[cursor + 1] < alvo) cursor++;
    const seg = acum[cursor + 1] - acum[cursor];
    const t = seg > 0 ? (alvo - acum[cursor]) / seg : 0;
    const a = bruto[cursor];
    const b = bruto[(cursor + 1) % m];
    xs[i] = a.x + (b.x - a.x) * t;
    ys[i] = a.y + (b.y - a.y) * t;
  }

  const tx = new Float64Array(n);
  const ty = new Float64Array(n);
  const nx = new Float64Array(n);
  const ny = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const a = (i - 1 + n) % n;
    const b = (i + 1) % n;
    let dx = xs[b] - xs[a];
    let dy = ys[b] - ys[a];
    const d = Math.hypot(dx, dy) || 1;
    dx /= d;
    dy /= d;
    tx[i] = dx;
    ty[i] = dy;
    // Normal apontando para fora do circuito, que e o lado direito do sentido de marcha.
    nx[i] = -dy;
    ny[i] = dx;
  }

  return { xs, ys, tx, ty, nx, ny, total, n };
}

export const via = construirVia();

export function indiceDe(s: number): number {
  const t = ((s % via.total) + via.total) % via.total;
  const i = Math.floor(t / PASSO);
  return i >= via.n ? via.n - 1 : i;
}

export type Pose = { x: number; y: number; tx: number; ty: number; ang: number };

export function pose(s: number, offset: number): Pose {
  const i = indiceDe(s);
  return {
    x: via.xs[i] + via.nx[i] * offset,
    y: via.ys[i] + via.ny[i] * offset,
    tx: via.tx[i],
    ty: via.ty[i],
    ang: Math.atan2(via.ty[i], via.tx[i]),
  };
}

// Distancia de a ate b no sentido de marcha, sempre positiva.
export function adiante(de: number, ate: number): number {
  let d = ate - de;
  while (d < 0) d += via.total;
  while (d >= via.total) d -= via.total;
  return d;
}

export function normalizar(s: number): number {
  return ((s % via.total) + via.total) % via.total;
}
