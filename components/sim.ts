// Simulacao do trafego sobre a malha. Toda decisao de IA aqui le a malha:
// faixas, baias, linhas de retencao e travessias. Sem esses dados o veiculo so
// sabe seguir reto e frear, que e exatamente o que o modo sem malha mostra.

import { via, adiante, normalizar, OFFSET_FAIXA, OFFSET_BAIA, BORDA_PISTA } from "./corredor";
import { PONTOS, TRAVESSIAS } from "./dados";

export type Tipo = "carro" | "caminhao" | "onibus" | "jogador";
export type EstadoVeiculo = "rodando" | "encostando" | "parado" | "retomando";

export type Veiculo = {
  id: number;
  tipo: Tipo;
  s: number;
  off: number;
  alvoOff: number;
  faixa: 0 | 1;
  v: number;
  vMax: number;
  comp: number;
  larg: number;
  cor: string;
  linha: string;
  estado: EstadoVeiculo;
  pontoAtivo: number;
  espera: number;
  portas: number;
  passageiros: number;
  embarcando: number;
  proximoEmbarque: number;
  trocaTurno: boolean;
  motorLigado: boolean;
  visitas: number;
  ultrapassando: boolean;
  bloqueadoPor: number;
  freando: boolean;
  freandoPorPedestre: boolean;
};

export type Pedestre = {
  id: number;
  travessia: number;
  s: number;
  off: number;
  lado: 1 | -1;
  estado: "esperando" | "atravessando" | "concluido";
  espera: number;
  passo: number;
};

export type Opcoes = {
  malha: boolean;
  densidade: number;
  hora: number;
  chuva: boolean;
  verMalha: boolean;
};

export type Estado = {
  veiculos: Veiculo[];
  pedestres: Pedestre[];
  tempo: number;
  ciclo: number;
  ultrapassagens: number;
  frenagens: number;
  proxId: number;
  ajuste: number;
};

const CICLO = 17;
const VERDE = 10.5;
const AMARELO = 12.5;

const ACEL = 52;
const OLHAR = 260;
const GAP_MIN = 13;

export const CORES_VEICULO = ["#C8D2DC", "#9BA8B7", "#E6ECF3", "#8A97A6", "#B4C0CC"];
export const COR_JOGADOR = "#F5B32E";
export const COR_ONIBUS_IA = "#7FA8C9";
export const COR_CAMINHAO = "#6E7B8A";

let semente = 20271104;
function rnd(): number {
  semente = (semente * 1664525 + 1013904223) % 4294967296;
  return semente / 4294967296;
}

function perfil(tipo: Tipo) {
  switch (tipo) {
    case "carro":
      return { vMax: 116 + rnd() * 22, comp: 30, larg: 15 };
    case "caminhao":
      return { vMax: 84 + rnd() * 10, comp: 52, larg: 18 };
    case "onibus":
      return { vMax: 96, comp: 60, larg: 19 };
    case "jogador":
      return { vMax: 100, comp: 60, larg: 19 };
  }
}

function pontoMaisProximo(s: number): number {
  let idx = 0;
  let melhor = Infinity;
  for (let i = 0; i < PONTOS.length; i++) {
    const d = adiante(s, PONTOS[i].s);
    if (d < melhor) {
      melhor = d;
      idx = i;
    }
  }
  return idx;
}

function criar(id: number, tipo: Tipo, s: number, faixa: 0 | 1, linha = ""): Veiculo {
  const p = perfil(tipo);
  const cor =
    tipo === "jogador"
      ? COR_JOGADOR
      : tipo === "onibus"
        ? COR_ONIBUS_IA
        : tipo === "caminhao"
          ? COR_CAMINHAO
          : CORES_VEICULO[Math.floor(rnd() * CORES_VEICULO.length)];
  return {
    id,
    tipo,
    s: normalizar(s),
    off: OFFSET_FAIXA[faixa],
    alvoOff: OFFSET_FAIXA[faixa],
    faixa,
    v: p.vMax * 0.7,
    vMax: p.vMax,
    comp: p.comp,
    larg: p.larg,
    cor,
    linha,
    estado: "rodando",
    pontoAtivo: pontoMaisProximo(s),
    espera: 0,
    portas: 0,
    passageiros: tipo === "jogador" ? 11 : 8 + Math.floor(rnd() * 14),
    embarcando: 0,
    proximoEmbarque: 0,
    trocaTurno: false,
    motorLigado: true,
    visitas: 0,
    ultrapassando: false,
    bloqueadoPor: -1,
    freando: false,
    freandoPorPedestre: false,
  };
}

export function criarEstado(): Estado {
  const veiculos: Veiculo[] = [];
  let id = 1;

  veiculos.push(criar(id++, "jogador", 980, 1, "01"));
  veiculos.push(criar(id++, "onibus", 1560, 1, "02"));
  veiculos.push(criar(id++, "onibus", 640, 1, "01"));

  for (let i = 0; i < 18; i++) {
    const tipo: Tipo = rnd() < 0.18 ? "caminhao" : "carro";
    const faixa: 0 | 1 = rnd() < 0.42 ? 0 : 1;
    veiculos.push(criar(id++, tipo, rnd() * via.total, faixa));
  }

  const pedestres: Pedestre[] = [];
  let pid = 1;
  for (let t = 0; t < TRAVESSIAS.length; t++) {
    const quantos = t === 0 ? 4 : 3;
    for (let i = 0; i < quantos; i++) {
      const lado: 1 | -1 = i % 2 === 0 ? 1 : -1;
      pedestres.push({
        id: pid++,
        travessia: t,
        s: TRAVESSIAS[t].s + (i - quantos / 2) * 9,
        off: lado * (BORDA_PISTA + 14),
        lado,
        estado: "esperando",
        espera: rnd() * 5,
        passo: rnd() * Math.PI * 2,
      });
    }
  }

  return { veiculos, pedestres, tempo: 0, ciclo: 3, ultrapassagens: 0, frenagens: 0, proxId: id, ajuste: 0 };
}

export function faseSemaforo(est: Estado): "verde" | "amarelo" | "vermelho" {
  if (est.ciclo < VERDE) return "verde";
  if (est.ciclo < AMARELO) return "amarelo";
  return "vermelho";
}

function distanciaAssinada(de: number, ate: number): number {
  const d = adiante(de, ate);
  return d > via.total / 2 ? d - via.total : d;
}

function faixaLivre(est: Estado, v: Veiculo, faixa: 0 | 1): boolean {
  const alvo = OFFSET_FAIXA[faixa];
  for (const w of est.veiculos) {
    if (w.id === v.id) continue;
    if (Math.abs(w.off - alvo) > 17) continue;
    const frente = adiante(v.s, w.s);
    const tras = adiante(w.s, v.s);
    if (frente < 96 || tras < 74) return false;
  }
  return true;
}

function encontrarLider(est: Estado, v: Veiculo): { alvo: Veiculo | null; d: number } {
  let alvo: Veiculo | null = null;
  let melhor = Infinity;
  for (const w of est.veiculos) {
    if (w.id === v.id) continue;
    if (Math.abs(w.off - v.off) > 17) continue;
    const d = adiante(v.s, w.s) - (v.comp + w.comp) / 2;
    if (d >= -8 && d < melhor && d < OLHAR) {
      melhor = d;
      alvo = w;
    }
  }
  return { alvo, d: melhor };
}

function velocidadeParaParar(d: number): number {
  return Math.sqrt(Math.max(0, d) * 2 * 74);
}

function logicaDePonto(est: Estado, v: Veiculo, opc: Opcoes, dt: number): number | null {
  if (v.tipo !== "onibus" && v.tipo !== "jogador") return null;
  const ponto = PONTOS[v.pontoAtivo];
  const sd = distanciaAssinada(v.s, ponto.s);

  if (v.estado === "rodando") {
    if (sd > 0 && sd < 175) {
      v.estado = "encostando";
      if (opc.malha) {
        v.alvoOff = OFFSET_BAIA;
      } else {
        v.faixa = 1;
        v.alvoOff = OFFSET_FAIXA[1];
      }
      v.ultrapassando = false;
    }
    return null;
  }

  if (v.estado === "encostando") {
    if (sd <= 1.5) {
      v.estado = "parado";
      v.v = 0;
      v.visitas++;
      v.trocaTurno = ponto.trocaDeTurno && v.visitas % 2 === 1;
      v.espera = v.trocaTurno ? 5.4 : 3.4;
      if (!v.trocaTurno) {
        v.embarcando = 2 + Math.floor(rnd() * 5);
        v.proximoEmbarque = 0.5;
      }
      return 0;
    }
    return Math.min(v.vMax, velocidadeParaParar(sd - 1));
  }

  if (v.estado === "parado") {
    // Se o modo mudar com o onibus ja no ponto, ele se corrige na hora:
    // com malha encosta na baia, sem malha nao tem para onde encostar.
    v.alvoOff = opc.malha ? OFFSET_BAIA : OFFSET_FAIXA[1];
    v.espera -= dt;
    v.portas = Math.min(1, v.portas + dt * 3);
    if (v.trocaTurno) {
      v.motorLigado = !(v.espera < 4.1 && v.espera > 1.5);
    }
    if (v.embarcando > 0) {
      v.proximoEmbarque -= dt;
      if (v.proximoEmbarque <= 0) {
        v.embarcando--;
        v.passageiros++;
        v.proximoEmbarque = 0.42;
      }
    }
    if (v.espera <= 0) {
      const podeSair = opc.malha ? faixaLivre(est, v, 1) : true;
      if (podeSair) {
        v.estado = "retomando";
        v.faixa = 1;
        v.alvoOff = OFFSET_FAIXA[1];
        v.motorLigado = true;
        v.trocaTurno = false;
      }
    }
    return 0;
  }

  // retomando
  v.portas = Math.max(0, v.portas - dt * 3);
  if (Math.abs(v.off - OFFSET_FAIXA[1]) < 2 && distanciaAssinada(v.s, ponto.s) < -140) {
    v.estado = "rodando";
    v.pontoAtivo = pontoMaisProximo(v.s);
  }
  return null;
}

function logicaSemaforo(est: Estado, v: Veiculo, opc: Opcoes): number | null {
  if (!opc.malha) return null;
  const fase = faseSemaforo(est);
  if (fase === "verde") return null;
  let limite: number | null = null;
  for (const t of TRAVESSIAS) {
    if (!t.comSemaforo) continue;
    const sd = distanciaAssinada(v.s, t.s - 34) - v.comp / 2;
    if (sd < -2 || sd > 190) continue;
    if (fase === "amarelo" && sd < 46) continue;
    limite = Math.min(limite ?? Infinity, velocidadeParaParar(sd));
  }
  return limite;
}

function logicaPedestreNaPista(est: Estado, v: Veiculo): number | null {
  let limite: number | null = null;
  for (const p of est.pedestres) {
    if (p.estado !== "atravessando") continue;
    if (Math.abs(p.off) > BORDA_PISTA + 6) continue;
    if (Math.abs(p.off - v.off) > 26) continue;
    const sd = distanciaAssinada(v.s, p.s) - v.comp / 2;
    if (sd < -4 || sd > 210) continue;
    limite = Math.min(limite ?? Infinity, velocidadeParaParar(Math.max(0, sd - 12)));
  }
  return limite;
}

function ajustarPopulacao(est: Estado, opc: Opcoes, dt: number) {
  est.ajuste -= dt;
  if (est.ajuste > 0) return;
  est.ajuste = 0.3;

  const comuns = est.veiculos.filter((v) => v.tipo === "carro" || v.tipo === "caminhao");
  const alvo = 7 + Math.round(opc.densidade * 27);

  if (comuns.length < alvo) {
    for (let tentativa = 0; tentativa < 14; tentativa++) {
      const s = rnd() * via.total;
      const faixa: 0 | 1 = rnd() < 0.42 ? 0 : 1;
      // Nunca aparecer em cima de quem ja esta atravessando.
      const emCimaDeAlguem = est.pedestres.some(
        (p) => p.estado === "atravessando" && adiante(s, p.s) < 340,
      );
      if (emCimaDeAlguem) continue;
      const livre = est.veiculos.every((w) => {
        if (Math.abs(w.off - OFFSET_FAIXA[faixa]) > 17) return true;
        return adiante(s, w.s) > 78 && adiante(w.s, s) > 78;
      });
      if (livre) {
        const tipo: Tipo = rnd() < 0.18 ? "caminhao" : "carro";
        est.veiculos.push(criar(est.proxId++, tipo, s, faixa));
        return;
      }
    }
    return;
  }

  if (comuns.length > alvo) {
    const candidato = comuns.find((v) => {
      const atras = est.veiculos.some((w) => w.id !== v.id && adiante(w.s, v.s) < 90 && Math.abs(w.off - v.off) < 17);
      return !atras;
    });
    const alvoRemocao = candidato ?? comuns[0];
    est.veiculos = est.veiculos.filter((v) => v.id !== alvoRemocao.id);
  }
}

function atualizarPedestres(est: Estado, opc: Opcoes, dt: number) {
  const fase = faseSemaforo(est);
  for (const p of est.pedestres) {
    p.passo += dt * 6;
    const t = TRAVESSIAS[p.travessia];

    if (p.estado === "esperando") {
      if (opc.malha) {
        if (t.comSemaforo) {
          // Vermelho ja firmado, tempo de sobra para sair da faixa, e ninguem
          // que ja tenha passado da linha de retencao ainda rolando.
          const comprometido = est.veiculos.some((v) => {
            const sd = distanciaAssinada(v.s, t.s);
            return sd > -80 && sd < 40 && v.v > 4;
          });
          if (fase === "vermelho" && est.ciclo > AMARELO + 0.7 && est.ciclo < CICLO - 2 && !comprometido) {
            p.estado = "atravessando";
          }
        } else {
          // Sem semaforo a decisao e a brecha: nada chegando, nem parado que va
          // arrancar em cima da travessia.
          const brecha = !est.veiculos.some((v) => {
            const sd = distanciaAssinada(v.s, t.s);
            return sd > -45 && sd < 290;
          });
          if (brecha) p.estado = "atravessando";
        }
      } else {
        p.espera -= dt;
        if (p.espera <= 0) p.estado = "atravessando";
      }
      continue;
    }

    if (p.estado === "atravessando") {
      const destino = -p.lado * (BORDA_PISTA + 16);
      p.off += Math.sign(destino - p.off) * 56 * dt;
      if (Math.abs(destino - p.off) < 3) {
        p.off = destino;
        p.lado = (p.lado * -1) as 1 | -1;
        p.estado = "concluido";
        p.espera = 1.4 + rnd() * 3.6;
      }
      continue;
    }

    p.espera -= dt;
    if (p.espera <= 0) {
      p.estado = "esperando";
      p.espera = 2 + rnd() * 5;
    }
  }
}

export function passo(est: Estado, opc: Opcoes, dt: number) {
  est.tempo += dt;
  est.ciclo = (est.ciclo + dt) % CICLO;
  ajustarPopulacao(est, opc, dt);

  const fatorChuva = opc.chuva ? 0.82 : 1;

  for (const v of est.veiculos) {
    let desejada = v.vMax * fatorChuva;
    const daParada = logicaDePonto(est, v, opc, dt);
    if (daParada !== null) desejada = Math.min(desejada, daParada);

    const doSemaforo = logicaSemaforo(est, v, opc);
    if (doSemaforo !== null) desejada = Math.min(desejada, doSemaforo);

    const doPedestre = logicaPedestreNaPista(est, v);
    if (doPedestre !== null) desejada = Math.min(desejada, doPedestre);

    const { alvo: lider, d } = encontrarLider(est, v);
    if (lider) {
      const seg = (opc.chuva ? 34 : 22) + v.v * (opc.chuva ? 0.5 : 0.34);
      if (d < seg) desejada = Math.min(desejada, Math.max(0, lider.v * (d / Math.max(seg, 1))));
      if (d < GAP_MIN) desejada = 0;
    }

    // Decisao de ultrapassagem: so existe porque ha faixa vizinha e zona marcada.
    if (opc.malha && v.estado === "rodando") {
      if (!v.ultrapassando && v.faixa === 1 && lider && d < 125 && lider.v < v.vMax * 0.74) {
        if (faixaLivre(est, v, 0)) {
          v.faixa = 0;
          v.alvoOff = OFFSET_FAIXA[0];
          v.ultrapassando = true;
          v.bloqueadoPor = lider.id;
        }
      } else if (v.ultrapassando) {
        const bloq = est.veiculos.find((w) => w.id === v.bloqueadoPor);
        const passou = !bloq || adiante(bloq.s, v.s) > 52;
        if (passou && faixaLivre(est, v, 1)) {
          v.faixa = 1;
          v.alvoOff = OFFSET_FAIXA[1];
          v.ultrapassando = false;
          est.ultrapassagens++;
        }
      }
    }

    const antes = v.v;
    if (desejada > v.v) v.v = Math.min(desejada, v.v + ACEL * dt);
    else v.v = Math.max(desejada, v.v - 150 * dt);
    v.freando = v.v < antes - 30 * dt;

    // Frenagem brusca por pedestre na pista: o pedestre entrou sem ler o semaforo
    // nem a brecha, entao quem corrige e a fisica do veiculo, tarde demais.
    // Vale quando o limite exigido despenca em relacao a velocidade atual, e nao
    // quando o veiculo apenas reduz de forma suave. Contada uma vez por evento.
    const brusca = doPedestre !== null && antes > 45 && doPedestre < antes * 0.6;
    if (brusca && !v.freandoPorPedestre) est.frenagens++;
    v.freandoPorPedestre = brusca;

    v.off += (v.alvoOff - v.off) * Math.min(1, dt * 3.4);
    v.s = normalizar(v.s + v.v * dt);
  }

  atualizarPedestres(est, opc, dt);
}

export type Metricas = {
  fila: number;
  pedestresEsperando: number;
  onibusNaBaia: number;
  onibusNaFaixa: number;
  ultrapassagens: number;
  velMedia: number;
  veiculos: number;
};

export function metricas(est: Estado): Metricas {
  let fila = 0;
  let velSoma = 0;
  let onibusNaBaia = 0;
  let onibusNaFaixa = 0;

  const noPonto = est.veiculos.filter((v) => v.estado === "parado");
  for (const v of est.veiculos) {
    velSoma += v.v;
    if (v.estado === "parado") {
      if (v.alvoOff > BORDA_PISTA * 0.8) onibusNaBaia++;
      else onibusNaFaixa++;
      continue;
    }
    // Fila e so quem esta parado atras de um onibus no ponto, que e o efeito
    // que a baia existe para evitar.
    if (v.v > 9) continue;
    for (const b of noPonto) {
      if (Math.abs(b.off - v.off) > 20) continue;
      const d = adiante(v.s, b.s);
      if (d > 0 && d < 265) {
        fila++;
        break;
      }
    }
  }
  return {
    fila,
    pedestresEsperando: est.pedestres.filter((p) => p.estado === "esperando").length,
    onibusNaBaia,
    onibusNaFaixa,
    ultrapassagens: est.ultrapassagens,
    velMedia: est.veiculos.length ? velSoma / est.veiculos.length : 0,
    veiculos: est.veiculos.length,
  };
}
