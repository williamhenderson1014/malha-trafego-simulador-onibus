// Desenho em planta do corredor. O modo sem malha desenha exatamente o mesmo
// cenario, so nao desenha nem usa os dados que ficam por baixo dele.

import {
  via,
  pose,
  indiceDe,
  CANVAS_W,
  CANVAS_H,
  BORDA_PISTA,
  BORDA_CALCADA,
  OFFSET_BAIA,
  OFFSET_FAIXA,
  PASSO,
} from "./corredor";
import {
  PONTOS,
  TRAVESSIAS,
  GARAGEM,
  QUADRAS_INTERNAS,
  QUADRAS_EXTERNAS,
  PATIO,
  NOS_DECISAO,
  ESPACO_NO_FAIXA,
} from "./dados";
import { Estado, Opcoes, faseSemaforo, COR_JOGADOR } from "./sim";

type Paleta = {
  chao: string;
  quadra: string;
  borda: string;
  asfalto: string;
  calcada: string;
  marca: string;
  texto: string;
  vidro: string;
};

const NOITE: Paleta = {
  chao: "#0D131A",
  quadra: "#161E28",
  borda: "#212B37",
  asfalto: "#191F28",
  calcada: "#131A22",
  marca: "#48545F",
  texto: "#7F8C9B",
  vidro: "#F5B32E",
};

const DIA: Paleta = {
  chao: "#B4BEC8",
  quadra: "#C9D2DA",
  borda: "#A3AEBA",
  asfalto: "#79828D",
  calcada: "#9EA9B4",
  marca: "#EDF2F6",
  texto: "#39434E",
  vidro: "#2C3742",
};

const AMBAR = "#F5B32E";
const ALERTA = "#E05A4B";

function hex(c: string): [number, number, number] {
  if (c.startsWith("rgb")) {
    const p = c.slice(c.indexOf("(") + 1, c.indexOf(")")).split(",");
    return [Number(p[0]), Number(p[1]), Number(p[2])];
  }
  const n = parseInt(c.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mix(a: string, b: string, t: number): string {
  const [r1, g1, b1] = hex(a);
  const [r2, g2, b2] = hex(b);
  const r = Math.round(r1 + (r2 - r1) * t);
  const g = Math.round(g1 + (g2 - g1) * t);
  const bl = Math.round(b1 + (b2 - b1) * t);
  return `rgb(${r},${g},${bl})`;
}

export function fatorDia(hora: number): number {
  if (hora <= 4.8 || hora >= 19.6) return 0;
  if (hora < 6.8) return (hora - 4.8) / 2;
  if (hora <= 17.6) return 1;
  return 1 - (hora - 17.6) / 2;
}

function paleta(hora: number): Paleta {
  const t = fatorDia(hora);
  return {
    chao: mix(NOITE.chao, DIA.chao, t),
    quadra: mix(NOITE.quadra, DIA.quadra, t),
    borda: mix(NOITE.borda, DIA.borda, t),
    asfalto: mix(NOITE.asfalto, DIA.asfalto, t),
    calcada: mix(NOITE.calcada, DIA.calcada, t),
    marca: mix(NOITE.marca, DIA.marca, t),
    texto: mix(NOITE.texto, DIA.texto, t),
    vidro: NOITE.vidro,
  };
}

let cacheFaixas: { pista?: Path2D; calcadaFora?: Path2D; calcadaDentro?: Path2D; centro?: Path2D; bordaFora?: Path2D; bordaDentro?: Path2D } = {};

function faixaEntre(de: number, ate: number): Path2D {
  const p = new Path2D();
  for (let i = 0; i < via.n; i++) {
    const x = via.xs[i] + via.nx[i] * de;
    const y = via.ys[i] + via.ny[i] * de;
    if (i === 0) p.moveTo(x, y);
    else p.lineTo(x, y);
  }
  for (let i = via.n - 1; i >= 0; i--) {
    p.lineTo(via.xs[i] + via.nx[i] * ate, via.ys[i] + via.ny[i] * ate);
  }
  p.closePath();
  return p;
}

function linhaEm(offset: number): Path2D {
  const p = new Path2D();
  for (let i = 0; i < via.n; i++) {
    const x = via.xs[i] + via.nx[i] * offset;
    const y = via.ys[i] + via.ny[i] * offset;
    if (i === 0) p.moveTo(x, y);
    else p.lineTo(x, y);
  }
  p.closePath();
  return p;
}

function garantirCache() {
  if (cacheFaixas.pista) return;
  cacheFaixas = {
    pista: faixaEntre(-BORDA_PISTA, BORDA_PISTA),
    calcadaFora: faixaEntre(BORDA_PISTA, BORDA_CALCADA),
    calcadaDentro: faixaEntre(-BORDA_CALCADA, -BORDA_PISTA),
    centro: linhaEm(0),
    bordaFora: linhaEm(BORDA_PISTA - 2),
    bordaDentro: linhaEm(-BORDA_PISTA + 2),
  };
}

function baiaPath(s0: number): Path2D {
  const p = new Path2D();
  const fundo = OFFSET_BAIA + 12;
  const pts: Array<[number, number]> = [];
  for (let d = -100; d <= 100; d += 4) {
    const a = Math.abs(d);
    let off = fundo;
    if (a > 58) off = BORDA_PISTA + (fundo - BORDA_PISTA) * (1 - (a - 58) / 42);
    pts.push([s0 + d, off]);
  }
  for (let i = 0; i < pts.length; i++) {
    const pt = pose(pts[i][0], pts[i][1]);
    if (i === 0) p.moveTo(pt.x, pt.y);
    else p.lineTo(pt.x, pt.y);
  }
  for (let i = pts.length - 1; i >= 0; i--) {
    const pt = pose(pts[i][0], BORDA_PISTA - 1);
    p.lineTo(pt.x, pt.y);
  }
  p.closePath();
  return p;
}

let cacheBaias: Path2D[] | null = null;

function quadraRet(ctx: CanvasRenderingContext2D, q: { x: number; y: number; w: number; h: number; alt: number }, pal: Paleta, luz: number) {
  ctx.fillStyle = pal.quadra;
  ctx.strokeStyle = pal.borda;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(q.x, q.y, q.w, q.h, 3);
  ctx.fill();
  ctx.stroke();

  if (luz < 0.55) {
    // Janelas acesas, so a noite. Quadriculado fixo, sem aleatoriedade por quadro.
    ctx.fillStyle = `rgba(245,179,46,${0.5 - luz * 0.8})`;
    const cols = Math.max(1, Math.floor(q.w / 18));
    const rows = Math.max(1, Math.floor(q.h / 18));
    for (let i = 0; i < cols; i++) {
      for (let j = 0; j < rows; j++) {
        if ((i * 7 + j * 13 + q.alt * 5) % 4 !== 0) continue;
        ctx.fillRect(q.x + 7 + i * 18, q.y + 7 + j * 18, 4, 4);
      }
    }
  }
}

function desenharCenario(ctx: CanvasRenderingContext2D, pal: Paleta, luz: number) {
  garantirCache();

  ctx.fillStyle = pal.chao;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  for (const q of QUADRAS_EXTERNAS) quadraRet(ctx, q, pal, luz);

  ctx.fillStyle = pal.calcada;
  ctx.fill(cacheFaixas.calcadaFora!, "evenodd");
  ctx.fill(cacheFaixas.calcadaDentro!, "evenodd");

  ctx.fillStyle = pal.asfalto;
  ctx.fill(cacheFaixas.pista!, "evenodd");

  if (!cacheBaias) cacheBaias = PONTOS.map((p) => baiaPath(p.s));
  ctx.fillStyle = pal.asfalto;
  for (const b of cacheBaias) ctx.fill(b);

  for (const q of QUADRAS_INTERNAS) quadraRet(ctx, q, pal, luz);

  // Patio da garagem
  ctx.fillStyle = mix(pal.asfalto, pal.chao, 0.35);
  ctx.strokeStyle = pal.borda;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(PATIO.x, PATIO.y, PATIO.w, PATIO.h, 4);
  ctx.fill();
  ctx.stroke();
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = mix("#7FA8C9", pal.chao, 0.32);
    ctx.beginPath();
    ctx.roundRect(PATIO.x + 12 + i * 34, PATIO.y + 24, 22, 58, 4);
    ctx.fill();
  }

  // Marcacoes
  ctx.strokeStyle = pal.marca;
  ctx.lineWidth = 2;
  ctx.globalAlpha = 0.5;
  ctx.setLineDash([]);
  ctx.stroke(cacheFaixas.bordaFora!);
  ctx.stroke(cacheFaixas.bordaDentro!);
  ctx.globalAlpha = 0.72;
  ctx.setLineDash([16, 14]);
  ctx.lineWidth = 2;
  ctx.stroke(cacheFaixas.centro!);
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;

  // Travessias, no padrao de barras paralelas ao sentido da via
  for (const t of TRAVESSIAS) {
    ctx.fillStyle = pal.marca;
    ctx.globalAlpha = 0.85;
    for (let k = -5; k <= 5; k++) {
      const off = k * 9;
      if (Math.abs(off) > BORDA_PISTA - 5) continue;
      const a = pose(t.s - 17, off - 3.2);
      const b = pose(t.s + 17, off - 3.2);
      const c = pose(t.s + 17, off + 3.2);
      const d = pose(t.s - 17, off + 3.2);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.lineTo(c.x, c.y);
      ctx.lineTo(d.x, d.y);
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

function abrigo(ctx: CanvasRenderingContext2D, s: number, pal: Paleta) {
  const p = pose(s, OFFSET_BAIA + 30);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.ang);
  ctx.fillStyle = mix(pal.quadra, "#FFFFFF", 0.06);
  ctx.strokeStyle = pal.borda;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(-28, -9, 56, 18, 3);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = AMBAR;
  ctx.globalAlpha = 0.85;
  ctx.fillRect(-26, -7, 3, 14);
  ctx.globalAlpha = 1;
  ctx.restore();
}

function semaforo(ctx: CanvasRenderingContext2D, s: number, fase: string, pal: Paleta, ativo: boolean) {
  const p = pose(s - 34, BORDA_PISTA + 13);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.ang);
  ctx.fillStyle = mix(pal.quadra, "#000000", 0.25);
  ctx.beginPath();
  ctx.roundRect(-5, -13, 10, 26, 3);
  ctx.fill();
  const cores = ["#E05A4B", "#F5B32E", "#5FBF7F"];
  const idx = fase === "vermelho" ? 0 : fase === "amarelo" ? 1 : 2;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(0, -8 + i * 8, 2.6, 0, Math.PI * 2);
    ctx.fillStyle = ativo && i === idx ? cores[i] : mix(cores[i], "#0D131A", 0.82);
    ctx.fill();
  }
  ctx.restore();
}

function desenharMalha(ctx: CanvasRenderingContext2D, revelacao: number, t: number) {
  const total = Math.floor(via.total / ESPACO_NO_FAIXA);

  ctx.save();
  ctx.strokeStyle = AMBAR;
  ctx.globalAlpha = 0.28 * revelacao;
  ctx.lineWidth = 1.2;
  ctx.setLineDash([7, 9]);
  for (const off of OFFSET_FAIXA) ctx.stroke(linhaEm(off));
  ctx.setLineDash([]);

  ctx.globalAlpha = 0.85 * revelacao;
  ctx.fillStyle = AMBAR;
  for (let i = 0; i < total; i++) {
    if (i / total > revelacao) continue;
    for (const off of OFFSET_FAIXA) {
      const p = pose(i * ESPACO_NO_FAIXA, off);
      ctx.beginPath();
      ctx.arc(p.x, p.y, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  NOS_DECISAO.forEach((no, i) => {
    const aparece = Math.min(1, Math.max(0, revelacao * 1.25 - i / NOS_DECISAO.length));
    if (aparece <= 0) return;
    const p = pose(no.s, no.offset);
    const pulso = 1 + Math.sin(t * 2.2 + i) * 0.12;
    ctx.globalAlpha = 0.9 * aparece;
    ctx.strokeStyle = AMBAR;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 5.4 * pulso, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = AMBAR;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 2.1, 0, Math.PI * 2);
    ctx.fill();
  });

  // Contorno das baias, que e o dado que permite encostar sem parar na faixa
  ctx.globalAlpha = 0.55 * revelacao;
  ctx.strokeStyle = AMBAR;
  ctx.lineWidth = 1.4;
  ctx.setLineDash([5, 6]);
  if (cacheBaias) for (const b of cacheBaias) ctx.stroke(b);
  ctx.setLineDash([]);
  ctx.restore();
}

function veiculo(
  ctx: CanvasRenderingContext2D,
  v: Estado["veiculos"][number],
  pal: Paleta,
  luz: number,
  malha: boolean,
) {
  const p = pose(v.s, v.off);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.ang);

  const meio = v.comp / 2;
  const ehOnibus = v.tipo === "onibus" || v.tipo === "jogador";

  if (luz < 0.5) {
    // Farois: poligonos chapados, sem degrade
    const alpha = (0.5 - luz) * 0.34;
    ctx.fillStyle = `rgba(255,238,196,${alpha})`;
    ctx.beginPath();
    ctx.moveTo(meio, -v.larg / 2 + 2);
    ctx.lineTo(meio + 58, -v.larg / 2 - 12);
    ctx.lineTo(meio + 58, v.larg / 2 + 12);
    ctx.lineTo(meio, v.larg / 2 - 2);
    ctx.closePath();
    ctx.fill();
  }

  ctx.fillStyle = luz < 0.5 ? mix(v.cor, "#0D131A", 0.22) : v.cor;
  ctx.strokeStyle = mix(v.cor, "#000000", 0.45);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(-meio, -v.larg / 2, v.comp, v.larg, ehOnibus ? 3 : 4);
  ctx.fill();
  ctx.stroke();

  // Para-brisa e janelas
  ctx.fillStyle = mix(v.cor, "#0D131A", luz < 0.5 ? 0.62 : 0.4);
  if (ehOnibus) {
    ctx.fillRect(meio - 9, -v.larg / 2 + 2.5, 6, v.larg - 5);
    for (let i = 0; i < 5; i++) ctx.fillRect(meio - 20 - i * 9, -v.larg / 2 + 2.5, 6, v.larg - 5);
  } else {
    ctx.fillRect(meio - 9, -v.larg / 2 + 2, 6, v.larg - 4);
    ctx.fillRect(-meio + 4, -v.larg / 2 + 2, 5, v.larg - 4);
  }

  // Portas abertas do lado do ponto
  if (ehOnibus && v.portas > 0.05) {
    ctx.fillStyle = luz < 0.5 ? "#0D131A" : "#3A434E";
    const larguraPorta = 7 * v.portas;
    ctx.fillRect(meio - 22, v.larg / 2 - 1.5, larguraPorta, 3);
    ctx.fillRect(-meio + 8, v.larg / 2 - 1.5, larguraPorta, 3);
  }

  if (v.freando) {
    ctx.fillStyle = ALERTA;
    ctx.fillRect(-meio - 1, -v.larg / 2 + 1.5, 2.5, 3);
    ctx.fillRect(-meio - 1, v.larg / 2 - 4.5, 2.5, 3);
  }

  if (v.tipo === "jogador") {
    ctx.strokeStyle = COR_JOGADOR;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(-meio - 4, -v.larg / 2 - 4, v.comp + 8, v.larg + 8, 6);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  if (v.tipo === "jogador" && v.estado === "parado" && v.trocaTurno && !v.motorLigado) {
    ctx.fillStyle = ALERTA;
    ctx.beginPath();
    ctx.arc(meio - 4, 0, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();

  void malha;
}

function rotulo(ctx: CanvasRenderingContext2D, x: number, y: number, texto: string, cor: string, fonte: string, tam = 11.5, peso = 600) {
  ctx.font = `${peso} ${tam}px ${fonte}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const larg = ctx.measureText(texto).width;
  ctx.fillStyle = "rgba(10,15,20,0.72)";
  ctx.beginPath();
  ctx.roundRect(x - larg / 2 - 7, y - 9.5, larg + 14, 19, 9);
  ctx.fill();
  ctx.fillStyle = cor;
  ctx.fillText(texto, x, y + 0.5);
}

export type Ctx = {
  est: Estado;
  opc: Opcoes;
  revelacao: number;
  fonte: string;
  gotas: Array<{ x: number; y: number; v: number; c: number }>;
};

export function desenhar(ctx: CanvasRenderingContext2D, d: Ctx) {
  const { est, opc } = d;
  const pal = paleta(opc.hora);
  const luz = fatorDia(opc.hora);

  desenharCenario(ctx, pal, luz);

  // Postes de iluminacao: discos chapados de baixa opacidade, sem degrade
  if (luz < 0.6) {
    ctx.fillStyle = `rgba(245,179,46,${(0.6 - luz) * 0.11})`;
    for (let s = 0; s < via.total; s += 118) {
      const p = pose(s, BORDA_PISTA + 6);
      ctx.beginPath();
      ctx.arc(p.x, p.y, 36, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  for (const p of PONTOS) abrigo(ctx, p.s, pal);
  for (const t of TRAVESSIAS) if (t.comSemaforo) semaforo(ctx, t.s, faseSemaforo(est), pal, opc.malha);

  if (opc.verMalha && d.revelacao > 0) desenharMalha(ctx, d.revelacao, est.tempo);

  // Pedestres
  for (const p of est.pedestres) {
    const pt = pose(p.s, p.off);
    const balanco = p.estado === "atravessando" ? Math.sin(p.passo) * 0.9 : 0;
    ctx.fillStyle = p.estado === "esperando" ? mix("#E6ECF3", pal.chao, 0.28) : "#E6ECF3";
    ctx.beginPath();
    ctx.arc(pt.x + balanco, pt.y, 3.1, 0, Math.PI * 2);
    ctx.fill();
    if (p.estado === "esperando" && opc.malha) {
      ctx.strokeStyle = AMBAR;
      ctx.globalAlpha = 0.5;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 6.2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  for (const v of est.veiculos) veiculo(ctx, v, pal, luz, opc.malha);

  // Passageiros embarcando, saltando do abrigo para a porta
  for (const v of est.veiculos) {
    if (v.estado !== "parado" || v.embarcando <= 0) continue;
    for (let i = 0; i < Math.min(v.embarcando, 4); i++) {
      const avanco = (est.tempo * 1.6 + i * 0.5) % 1;
      const off = OFFSET_BAIA + 26 - avanco * 22;
      const pt = pose(v.s - 14 + i * 5, off);
      ctx.fillStyle = "#E6ECF3";
      ctx.beginPath();
      ctx.arc(pt.x, pt.y - Math.sin(avanco * Math.PI) * 2.2, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Rotulos do cenario
  const fonte = d.fonte;
  for (const p of PONTOS) {
    const pt = pose(p.s, OFFSET_BAIA + 52);
    rotulo(ctx, pt.x, pt.y, p.nome, "#E6ECF3", fonte, 11, 600);
  }
  for (const t of TRAVESSIAS) {
    const pt = pose(t.s, -BORDA_PISTA - 26);
    rotulo(ctx, pt.x, pt.y, t.comSemaforo ? "semáforo" : "sem sinalização", opc.malha ? "#E6ECF3" : ALERTA, fonte, 10, 500);
  }
  {
    const pt = pose(GARAGEM.s, OFFSET_BAIA + 46);
    rotulo(ctx, pt.x, pt.y, GARAGEM.nome, "#E6ECF3", fonte, 11, 600);
  }

  // Etiqueta do onibus do jogador
  const jog = est.veiculos.find((v) => v.tipo === "jogador");
  if (jog) {
    const pt = pose(jog.s, -BORDA_CALCADA - 18);
    const texto = jog.estado === "parado" ? (jog.trocaTurno ? "troca de turno" : `embarque · ${jog.passageiros}`) : "ônibus do jogador · Linha 01";
    rotulo(ctx, pt.x, pt.y, texto, COR_JOGADOR, fonte, 11, 600);
  }

  const outro = est.veiculos.find((v) => v.tipo === "onibus" && v.linha === "02");
  if (outro) {
    const pt = pose(outro.s, -BORDA_CALCADA - 18);
    rotulo(ctx, pt.x, pt.y, "IA · Linha 02", "#9FC2DC", fonte, 10, 500);
  }

  if (opc.chuva) {
    ctx.strokeStyle = "rgba(200,214,228,0.34)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (const g of d.gotas) {
      ctx.moveTo(g.x, g.y);
      ctx.lineTo(g.x - 2.5, g.y + g.c);
    }
    ctx.stroke();
    ctx.fillStyle = "rgba(18,28,38,0.16)";
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  }

  void indiceDe;
  void PASSO;
}
