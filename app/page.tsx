import Simulador from "../components/Simulador";
import { IconeOnibus } from "../components/Icones";

export default function Pagina() {
  return (
    <>
      <header className="topo">
        <div className="envolve">
          <div className="marca">
            <IconeOnibus className="ico-m" />
            <span>
              IBSU · Malha de Tráfego
              <small>Governador Valadares · fase beta</small>
            </span>
          </div>
          <span className="aba">corredor das Linhas 01 e 02</span>
        </div>
      </header>

      <main>
        <section className="abertura envolve">
          <h1>
            Na beta, a rua não é cenário. É <em>dado que o motorista da IA sabe ler</em>.
          </h1>
          <p>
            Carro que encosta no acostamento, ônibus que entra na baía, ônibus da IA que ultrapassa
            o do jogador, pedestre que espera o semáforo e pedestre que espera a brecha onde não há
            sinalização. Nenhum desses seis comportamentos mora no veículo. Todos moram na rua, e a
            rua só sabe alguma coisa se tiver sido desenhada como malha antes de virar modelo.
            Abaixo dá para desligar essa malha e ver o mesmo corredor sem ela.
          </p>

          <div className="pilares">
            <div className="pilar">
              <b>o que muda</b>
              <span>
                O cenário é idêntico nos dois modos. Some só o dado por baixo dele, e com ele somem
                os seis comportamentos do escopo.
              </span>
            </div>
            <div className="pilar">
              <b>o que dá para medir</b>
              <span>
                Fila atrás do ônibus parado, ultrapassagens que acontecem, frenagens bruscas por
                pedestre. Os números se movem sozinhos enquanto roda.
              </span>
            </div>
            <div className="pilar">
              <b>o que isso decide</b>
              <span>
                O tamanho da malha é contável em nós, baías e travessias, e é essa contagem que dá
                prazo ao cenário da beta.
              </span>
            </div>
          </div>
        </section>

        <div className="envolve">
          <Simulador />
        </div>

        <section className="fecha envolve">
          <h2>Três coisas que isso resolve antes do primeiro prédio subir</h2>
          <div className="razoes">
            <article className="razao">
              <span className="n">1</span>
              <h3>A malha vem antes do modelo</h3>
              <p>
                Se a rua for modelada primeiro e a malha vier depois, a geometria volta para a
                bancada quando a IA precisar de faixa vizinha, baía e linha de retenção. Modelar
                duas vezes o mesmo quarteirão é o jeito mais caro de descobrir isso.
              </p>
            </article>
            <article className="razao">
              <span className="n">2</span>
              <h3>Parte da cidade vira um número</h3>
              <p>
                As duas linhas da beta desenham o recorte: o corredor delas, a garagem e o ponto de
                troca. O que fica fora entra como fachada. Assim o cenário deixa de ser uma
                intenção e passa a ser uma contagem de nós que cabe num cronograma.
              </p>
            </article>
            <article className="razao">
              <span className="n">3</span>
              <h3>A escala é uma só</h3>
              <p>
                Os ônibus da IA e o do jogador leem a mesma tabela de horários. A troca de turno no
                JK é o mesmo evento visto de dois lugares, e é por isso que o jogador consegue
                assumir uma viagem que já estava rodando sem que nada se perca no caminho.
              </p>
            </article>
          </div>
        </section>
      </main>

      <footer className="rodape">
        <div className="envolve">
          <span className="aviso">
            Traçados, horários, nomes de ponto e contagens desta página são inventados para
            ilustrar o comportamento da malha. Não correspondem à operação real de Governador
            Valadares nem a qualquer valor de projeto.
          </span>
          <span>2026</span>
        </div>
      </footer>
    </>
  );
}
