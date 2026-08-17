"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CANVAS_W, CANVAS_H } from "./corredor";
import { criarEstado, passo, metricas, Estado, Opcoes, Metricas } from "./sim";
import { desenhar, fatorDia } from "./desenho";
import { COMPORTAMENTOS, CONTAGEM_MALHA, ESCALA } from "./dados";
import { IconeChuva, IconeCheque, IconeCruz, IconeMalha, IconeOnibus, IconeRelogio, IconeFluxo } from "./Icones";

function horaTexto(h: number): string {
  const hh = Math.floor(h);
  const mm = Math.round((h - hh) * 60);
  return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
}

const VAZIO: Metricas = {
  fila: 0,
  pedestresEsperando: 0,
  onibusNaBaia: 0,
  onibusNaFaixa: 0,
  ultrapassagens: 0,
  velMedia: 0,
  veiculos: 0,
};

export default function Simulador() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const estadoRef = useRef<Estado | null>(null);
  const revelacaoRef = useRef(0);
  const gotasRef = useRef<Array<{ x: number; y: number; v: number; c: number }>>([]);

  const [malha, setMalha] = useState(true);
  const [verMalha, setVerMalha] = useState(false);
  const [densidade, setDensidade] = useState(0.55);
  const [hora, setHora] = useState(8);
  const [chuva, setChuva] = useState(false);
  const [med, setMed] = useState<Metricas>(VAZIO);
  const [frenagens, setFrenagens] = useState(0);

  const opcRef = useRef<Opcoes>({ malha: true, densidade: 0.55, hora: 8, chuva: false, verMalha: false });
  opcRef.current = { malha, densidade, hora, chuva, verMalha };

  const trocarModo = useCallback((valor: boolean) => {
    setMalha(valor);
    const est = estadoRef.current;
    if (est) {
      est.ultrapassagens = 0;
      est.frenagens = 0;
      for (const v of est.veiculos) {
        v.ultrapassando = false;
        v.bloqueadoPor = -1;
      }
    }
    setFrenagens(0);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = CANVAS_W * dpr;
    canvas.height = CANVAS_H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const fonte = getComputedStyle(document.body).fontFamily || "sans-serif";

    estadoRef.current = criarEstado();
    gotasRef.current = Array.from({ length: 150 }, () => ({
      x: Math.random() * CANVAS_W,
      y: Math.random() * CANVAS_H,
      v: 620 + Math.random() * 420,
      c: 8 + Math.random() * 10,
    }));

    let anterior = performance.now();
    let acumuladoUI = 0;
    let vivo = true;
    let frame = 0;

    const laco = (agora: number) => {
      if (!vivo) return;
      const dt = Math.min(0.05, (agora - anterior) / 1000);
      anterior = agora;
      const opc = opcRef.current;
      const est = estadoRef.current!;

      passo(est, opc, dt);

      const alvoRev = opc.verMalha ? 1 : 0;
      revelacaoRef.current += (alvoRev - revelacaoRef.current) * Math.min(1, dt * 3.2);
      if (Math.abs(alvoRev - revelacaoRef.current) < 0.004) revelacaoRef.current = alvoRev;

      if (opc.chuva) {
        for (const g of gotasRef.current) {
          g.y += g.v * dt;
          g.x -= g.v * dt * 0.18;
          if (g.y > CANVAS_H) {
            g.y = -12;
            g.x = Math.random() * (CANVAS_W + 200);
          }
        }
      }

      desenhar(ctx, { est, opc, revelacao: revelacaoRef.current, fonte, gotas: gotasRef.current });

      acumuladoUI += dt;
      if (acumuladoUI > 0.2) {
        acumuladoUI = 0;
        setMed(metricas(est));
        setFrenagens(est.frenagens);
      }

      frame = requestAnimationFrame(laco);
    };

    frame = requestAnimationFrame(laco);
    return () => {
      vivo = false;
      cancelAnimationFrame(frame);
    };
  }, []);

  const luz = fatorDia(hora);
  const periodo = luz > 0.75 ? "dia" : luz > 0.15 ? "entardecer" : "noite";

  return (
    <section className="sim" id="corredor">
      <div className="sim-topo">
        <div>
          <h2>O corredor das Linhas 01 e 02</h2>
          <p className="sub">
            O mesmo trecho, desenhado do mesmo jeito nos dois modos. O que muda é se as ruas
            carregam faixas, baías, linhas de retenção e travessias como dado, ou se são só
            geometria bonita por baixo dos veículos.
          </p>
        </div>
        <div className="modo" role="group" aria-label="Modo do cenário">
          <button
            type="button"
            data-testid="modo-com-malha"
            className={malha ? "modo-btn ativo" : "modo-btn"}
            onClick={() => trocarModo(true)}
            aria-pressed={malha}
          >
            Cenário com malha
          </button>
          <button
            type="button"
            data-testid="modo-sem-malha"
            className={!malha ? "modo-btn ativo alerta" : "modo-btn"}
            onClick={() => trocarModo(false)}
            aria-pressed={!malha}
          >
            Cenário sem malha
          </button>
        </div>
      </div>

      <div className="palco">
        <canvas ref={canvasRef} style={{ aspectRatio: `${CANVAS_W} / ${CANVAS_H}` }} aria-label="Vista em planta do corredor com o tráfego em movimento" />
        <div className="selo" data-testid="selo-modo">
          {malha ? "malha carregada" : "sem malha, só geometria"}
        </div>
      </div>

      <div className="controles">
        <button
          type="button"
          data-testid="btn-ver-malha"
          className={verMalha ? "chip ativo" : "chip"}
          onClick={() => setVerMalha((s) => !s)}
          aria-pressed={verMalha}
          disabled={!malha}
        >
          <IconeMalha className="ico" />
          {verMalha ? "Escondendo a malha" : "Ver a malha por cima"}
        </button>

        <label className="faixa">
          <span className="rotulo">
            <IconeOnibus className="ico" />
            Densidade de veículos
          </span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={densidade}
            data-testid="range-densidade"
            onChange={(e) => setDensidade(Number(e.target.value))}
          />
          <span className="valor" data-testid="valor-veiculos">
            {med.veiculos} na tela
          </span>
        </label>

        <label className="faixa">
          <span className="rotulo">
            <IconeRelogio className="ico" />
            Hora do dia
          </span>
          <input
            type="range"
            min={0}
            max={23.5}
            step={0.5}
            value={hora}
            data-testid="range-hora"
            onChange={(e) => setHora(Number(e.target.value))}
          />
          <span className="valor" data-testid="valor-hora">
            {horaTexto(hora)} · {periodo}
          </span>
        </label>

        <button
          type="button"
          data-testid="btn-chuva"
          className={chuva ? "chip ativo" : "chip"}
          onClick={() => setChuva((s) => !s)}
          aria-pressed={chuva}
        >
          <IconeChuva className="ico" />
          {chuva ? "Chuva ligada" : "Chuva desligada"}
        </button>
      </div>

      <div className="leitura">
        <div className="cartao">
          <span className="num" data-testid="m-fila">{med.fila}</span>
          <span className="cap">veículos parados atrás do ônibus no ponto</span>
        </div>
        <div className="cartao">
          <span className="num" data-testid="m-ultrapassagens">{med.ultrapassagens}</span>
          <span className="cap">ultrapassagens concluídas</span>
        </div>
        <div className="cartao">
          <span className="num" data-testid="m-baia">
            {med.onibusNaBaia}/{med.onibusNaFaixa}
          </span>
          <span className="cap">ônibus parados na baía / na faixa</span>
        </div>
        <div className="cartao">
          <span className="num" data-testid="m-pedestres">{med.pedestresEsperando}</span>
          <span className="cap">pedestres esperando para atravessar</span>
        </div>
        <div className={frenagens > 0 ? "cartao ruim" : "cartao"}>
          <span className="num" data-testid="m-frenagens">{frenagens}</span>
          <span className="cap">frenagens bruscas por pedestre na pista</span>
        </div>
        <div className="cartao">
          <span className="num" data-testid="m-velocidade">{Math.round(med.velMedia)}</span>
          <span className="cap">velocidade média do fluxo</span>
        </div>
      </div>

      <div className="colunas">
        <div className="bloco">
          <h3>
            <IconeFluxo className="ico-t" />
            Os comportamentos pedidos no escopo
          </h3>
          <ul className="comportamentos" data-testid="lista-comportamentos">
            {COMPORTAMENTOS.map((c) => (
              <li key={c.id} className={malha ? "ok" : "off"}>
                <span className="marca">{malha ? <IconeCheque className="ico-s" /> : <IconeCruz className="ico-s" />}</span>
                <span className="txt">
                  {c.texto}
                  <em>{malha ? c.origem : "sem o dado, não há o que decidir"}</em>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="bloco">
          <h3>
            <IconeMalha className="ico-t" />
            O que a malha deste trecho carrega
          </h3>
          <ul className="contagem">
            {CONTAGEM_MALHA.map((c) => (
              <li key={c.rotulo}>
                <span>{c.rotulo}</span>
                <b>{c.valor}</b>
              </li>
            ))}
          </ul>
          <p className="nota">
            Um trecho. É esse número que multiplica quando a área modelada cresce, e é ele que
            decide prazo e custo do cenário, não a quantidade de prédios.
          </p>

          <h3 className="mt">
            <IconeRelogio className="ico-t" />
            Escala do dia, como a IA e o jogador leem
          </h3>
          <ul className="escala">
            {ESCALA.map((e) => (
              <li key={e.hora + e.linha}>
                <b>{e.hora}</b>
                <span>Linha {e.linha}</span>
                <em>{e.evento}</em>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
