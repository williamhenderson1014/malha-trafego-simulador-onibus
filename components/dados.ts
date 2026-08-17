// Dados do corredor. Tudo aqui e inventado para ilustrar o comportamento da malha:
// tracados, horarios, nomes de ponto e contagens nao correspondem a operacao real.

import { via, BORDA_CALCADA, OFFSET_BAIA } from "./corredor";

export type Ponto = {
  id: string;
  nome: string;
  s: number;
  trocaDeTurno: boolean;
  linhas: string[];
};

export type Travessia = {
  id: string;
  s: number;
  comSemaforo: boolean;
  rotulo: string;
};

export const PONTOS: Ponto[] = [
  { id: "jk", nome: "Ponto JK", s: 190, trocaDeTurno: true, linhas: ["01", "02"] },
  { id: "centro", nome: "Ponto Centro", s: 1180, trocaDeTurno: false, linhas: ["01", "02"] },
];

export const TRAVESSIAS: Travessia[] = [
  { id: "tv-semaforo", s: 430, comSemaforo: true, rotulo: "Travessia com semáforo" },
  { id: "tv-livre", s: 1420, comSemaforo: false, rotulo: "Travessia sem sinalização" },
];

export const GARAGEM = { s: 1755, nome: "Garagem e pátio" };

export const LINHAS = [
  { id: "01", nome: "Linha 01", cor: "#F5B32E", trecho: "Garagem · JK · Centro" },
  { id: "02", nome: "Linha 02", cor: "#7FA8C9", trecho: "JK · Centro · Garagem" },
];

export type NoDecisao = {
  id: string;
  s: number;
  offset: number;
  tipo: string;
  rotulo: string;
};

function nosDosPontos(): NoDecisao[] {
  const out: NoDecisao[] = [];
  for (const p of PONTOS) {
    out.push({ id: `${p.id}-aprox`, s: p.s - 150, offset: 13.5, tipo: "aproximação", rotulo: "reduz e sinaliza" });
    out.push({ id: `${p.id}-entrada`, s: p.s - 74, offset: OFFSET_BAIA, tipo: "entrada de baía", rotulo: "encosta" });
    out.push({ id: `${p.id}-parada`, s: p.s, offset: OFFSET_BAIA, tipo: p.trocaDeTurno ? "troca de turno" : "embarque", rotulo: p.nome });
    out.push({ id: `${p.id}-retomada`, s: p.s + 78, offset: OFFSET_BAIA, tipo: "retomada de faixa", rotulo: "procura brecha" });
  }
  return out;
}

function nosDasTravessias(): NoDecisao[] {
  const out: NoDecisao[] = [];
  for (const t of TRAVESSIAS) {
    out.push({ id: `${t.id}-retencao`, s: t.s - 34, offset: 0, tipo: "linha de retenção", rotulo: t.comSemaforo ? "para no vermelho" : "cede passagem" });
    out.push({ id: `${t.id}-espera-fora`, s: t.s, offset: BORDA_CALCADA - 6, tipo: "espera de pedestre", rotulo: "calçada externa" });
    out.push({ id: `${t.id}-espera-dentro`, s: t.s, offset: -BORDA_CALCADA + 6, tipo: "espera de pedestre", rotulo: "calçada interna" });
  }
  return out;
}

function nosDeUltrapassagem(): NoDecisao[] {
  return [90, 520, 1300, 1700].map((s, i) => ({
    id: `ultra-${i}`,
    s,
    offset: -13.5,
    tipo: "zona de ultrapassagem",
    rotulo: "faixa livre para desvio",
  }));
}

function nosDaGaragem(): NoDecisao[] {
  return [
    { id: "gar-entrada", s: GARAGEM.s - 40, offset: OFFSET_BAIA, tipo: "entrada da garagem", rotulo: "fim de escala" },
    { id: "gar-saida", s: GARAGEM.s + 40, offset: OFFSET_BAIA, tipo: "saída da garagem", rotulo: "início de escala" },
  ];
}

export const NOS_DECISAO: NoDecisao[] = [
  ...nosDosPontos(),
  ...nosDasTravessias(),
  ...nosDeUltrapassagem(),
  ...nosDaGaragem(),
];

// Nos de faixa: a espinha que os veiculos seguem. Sao eles que fazem o cenario
// virar dado navegavel em vez de geometria.
export const ESPACO_NO_FAIXA = 46;
export const NOS_FAIXA = Math.floor(via.total / ESPACO_NO_FAIXA) * 2;

export const CONTAGEM_MALHA = [
  { rotulo: "nós de faixa", valor: NOS_FAIXA },
  { rotulo: "pontos de decisão", valor: NOS_DECISAO.length },
  { rotulo: "baías de ponto", valor: PONTOS.length },
  { rotulo: "travessias", valor: TRAVESSIAS.length },
  { rotulo: "semáforos", valor: TRAVESSIAS.filter((t) => t.comSemaforo).length },
];

export type Comportamento = {
  id: string;
  texto: string;
  origem: string;
};

// Os seis comportamentos pedidos no escopo, cada um com o dado de que depende.
export const COMPORTAMENTOS: Comportamento[] = [
  { id: "desvio", texto: "Carros mudam de faixa para desviar do ônibus parado", origem: "faixas paralelas + zona de ultrapassagem" },
  { id: "baia", texto: "Ônibus encosta na baía e depois retoma a faixa", origem: "baía + nó de retomada" },
  { id: "ultrapassa", texto: "Ônibus da IA ultrapassa o veículo do jogador", origem: "zona de ultrapassagem no ponto" },
  { id: "semaforo", texto: "Pedestres respeitam o semáforo", origem: "travessia vinculada ao semáforo" },
  { id: "brecha", texto: "Pedestres esperam a passagem onde não há sinalização", origem: "travessia sem semáforo + leitura de brecha" },
  { id: "turno", texto: "Ônibus para no ponto de troca de turno", origem: "ponto marcado como troca de motorista" },
];

// Quadras e edificacoes, desenhadas em planta. Coordenadas fixas para que o
// cenario seja sempre o mesmo a cada carregamento.
export type Quadra = { x: number; y: number; w: number; h: number; alt: number };

export const QUADRAS_INTERNAS: Quadra[] = [
  { x: 240, y: 226, w: 118, h: 66, alt: 3 },
  { x: 374, y: 224, w: 88, h: 68, alt: 6 },
  { x: 478, y: 226, w: 136, h: 50, alt: 2 },
  { x: 630, y: 224, w: 100, h: 68, alt: 4 },
  { x: 746, y: 228, w: 46, h: 64, alt: 7 },
  { x: 240, y: 308, w: 96, h: 64, alt: 5 },
  { x: 352, y: 306, w: 128, h: 66, alt: 3 },
  { x: 496, y: 292, w: 114, h: 80, alt: 9 },
  { x: 630, y: 308, w: 100, h: 64, alt: 4 },
  { x: 746, y: 306, w: 46, h: 66, alt: 2 },
];

export const QUADRAS_EXTERNAS: Quadra[] = [
  { x: 96, y: -26, w: 120, h: 80, alt: 4 },
  { x: 240, y: -34, w: 94, h: 86, alt: 7 },
  { x: 358, y: -22, w: 148, h: 76, alt: 3 },
  { x: 530, y: -30, w: 106, h: 82, alt: 5 },
  { x: 660, y: -24, w: 124, h: 74, alt: 2 },
  { x: 808, y: -30, w: 96, h: 80, alt: 6 },
  { x: -28, y: 140, w: 88, h: 104, alt: 3 },
  { x: -28, y: 268, w: 88, h: 88, alt: 5 },
  { x: 120, y: 544, w: 124, h: 72, alt: 4 },
  { x: 268, y: 548, w: 92, h: 68, alt: 2 },
  { x: 384, y: 542, w: 138, h: 74, alt: 6 },
  { x: 546, y: 550, w: 100, h: 66, alt: 3 },
  { x: 670, y: 544, w: 126, h: 72, alt: 5 },
  { x: 968, y: 92, w: 116, h: 96, alt: 8 },
];

export const PATIO = { x: 966, y: 292, w: 116, h: 148 };

export const ESCALA = [
  { hora: "05:10", linha: "01", evento: "saída da garagem" },
  { hora: "06:48", linha: "01", evento: "troca de turno no JK" },
  { hora: "07:32", linha: "02", evento: "saída da garagem" },
  { hora: "12:15", linha: "02", evento: "troca de turno no JK" },
  { hora: "18:40", linha: "01", evento: "troca de turno no JK" },
  { hora: "23:05", linha: "01", evento: "recolhe à garagem" },
];
