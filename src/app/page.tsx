import './public-site.css';
import './story-spotlight.css';
import './teaching.css';
import SpartanPortrait from '@/components/spartan-portrait';
import ScrollEffectsControl from '@/components/scroll-effects-control';
import UniverseScene from '@/components/universe-scene';
import FightSection from '@/components/fight-section';
import TrainingSection from '@/components/training-section';
import ProfessorPanel from '@/components/professor-panel';
import CreditsLink from '@/components/credits-link';

export default function Home() {
  return (
    <div className="public-site">
      <a className="skip" href="#conteudo">
        Pular para o conteúdo
      </a>
      <header className="header">
        <a className="brand" href="/" aria-label="Felipe Trunks — voltar ao início">
          <span className="brand-logo">
            <img
              src="/assets/sparta-trunks-logo.jpeg"
              alt="Sparta Nenem Team — Felipe Trunks"
              width={738}
              height={1600}
            />
          </span>
          <span className="brand-sub">
            JOÃO
            <br />
            FELIPE /<br />
            MMA
          </span>
        </a>
        <nav aria-label="Principal">
          <a href="#historia">O atleta</a>
          <a href="#lutas">Lutas</a>
          <a href="#metodo">Ensino</a>
          <a href="#aulas">Aulas</a>
          <a href="#academia">Academia</a>
          <ProfessorPanel />
        </nav>
        <a
          className="nav-contact"
          href="https://www.instagram.com/jftrunks/"
          target="_blank"
          rel="noopener noreferrer"
        >
          FALE COM O TRUNKS <span>↗</span>
        </a>
      </header>
      <main id="conteudo">
        <section
          className="hero"
          id="inicio"
          aria-labelledby="hero-title"
          style={{ backgroundColor: '#060606', borderBottom: '1px solid rgb(255 255 255 / 10%)' }}
        >
          <div
            className="hero-photo"
            role="img"
            aria-label="João Felipe Trunks durante um combate profissional de MMA"
          />
          <div className="hero-content">
            <p className="small-name">JOÃO FELIPE</p>
            <h1 id="hero-title">
              TRUNKS<span className="period">.</span>
            </h1>
            <p className="hero-tagline">
              A vivência de quem luta.
              <br />
              <em>A precisão de quem ensina.</em>
            </p>
            <p className="hero-description">
              Lutador profissional e professor de boxe, muay thai e MMA. Experiência no cage,
              fundamentos no treino e técnica na formação de cada aluno.
            </p>
            <div className="actions">
              <a className="button red" href="#aulas">
                AGENDAR AULA
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="M5 12h14m-6-6 6 6-6 6" stroke="currentColor" strokeWidth="1.5" />
                </svg>
              </a>
              <a className="text-link" href="#metodo">
                CONHEÇA O ENSINO
              </a>
            </div>
          </div>
          <div className="hero-bottom" aria-label="Atuação e localização">
            <span>ATLETA &amp; PROFESSOR</span>
            <span className="blue">BOXE / MUAY THAI / MMA</span>
            <span>PORTO VELHO · RO</span>
          </div>
        </section>
        <div className="discipline-strip">
          <span>BOXE</span>
          <span>MUAY THAI</span>
          <span>MMA</span>
          <small>PORTO VELHO / RO</small>
        </div>
        <section className="story story-spotlight" id="historia" aria-labelledby="story-title">
          <SpartanPortrait />
          <div className="story-copy">
            <p className="story-index">01 / O ATLETA</p>
            <h2 id="story-title">
              Experiência no cage.
              <span className="muted">Compromisso no treino.</span>
            </h2>
            <p className="lead">João Felipe. Lutador e professor.</p>
            <p>
              Professor de boxe, muay thai e MMA, João Felipe começou no taekwondo aos nove anos. A
              paixão pelas artes marciais o levou ao MMA profissional e a representar Porto Velho em
              eventos pelo Brasil.
            </p>
            <dl className="story-milestones" aria-label="Marcos da trajetória">
              <div>
                <dt>Origem</dt>
                <dd>Taekwondo desde os 9 anos → MMA profissional</dd>
              </div>
              <div>
                <dt>Equipe &amp; mestre</dt>
                <dd>Sparta Neném Team · Henerson Neném</dd>
              </div>
              <div>
                <dt>Retorno</dt>
                <dd>
                  Vitória no BRTL 8<small>Ago/2025 · Finalização no primeiro round</small>
                </dd>
              </div>
            </dl>
            <p>
              Integrante da Sparta Neném Team, tem Henerson Neném como treinador em sua trajetória.
              Velocidade e volume de golpes são características que o próprio atleta destacou ao
              falar sobre seu estilo.
            </p>
            <p>
              Depois de um período marcado por lesões, voltou a vencer no BRTL 8, em agosto de 2025.
              Uma finalização no primeiro round para abrir outro capítulo.
            </p>
            <blockquote>
              “Eu treino todos os dias do ano.”<cite>FELIPE TRUNKS · AO GE, 2025</cite>
            </blockquote>
            <a
              className="story-press-link"
              href="https://ge.globo.com/ro/noticia/2025/09/02/oitava-edicao-do-brtl-fight-combat-agita-porto-velho-e-proxima-parada-ja-tem-data-27-de-setembro-no-acre.ghtml"
              target="_blank"
              rel="noopener noreferrer"
            >
              Leia sobre o retorno ↗
            </a>
          </div>
        </section>
        <FightSection />
        <section className="section teaching" id="metodo" aria-labelledby="teaching-title">
          <div className="teaching-intro">
            <h2 id="teaching-title">
              Da técnica
              <br />
              ao combate.
            </h2>
            <p>
              Boxe, muay thai e MMA. Conheça os fundamentos e as técnicas que fazem parte das aulas
              com João Felipe.
            </p>
          </div>
          <div>
            <dl className="teaching-topics">
              <div>
                <dt>
                  <span className="teaching-code" aria-hidden="true">
                    01 / BOXE
                  </span>
                  Fundamentos do boxe
                </dt>
                <dd>Guarda, movimentação e socos: a base técnica da luta com os punhos.</dd>
              </div>
              <div>
                <dt>
                  <span className="teaching-code" aria-hidden="true">
                    02 / MUAY THAI
                  </span>
                  Luta em pé no muay thai
                </dt>
                <dd>
                  Punhos, chutes, joelhos e cotovelos. As ferramentas da modalidade organizadas no
                  treino.
                </dd>
              </div>
              <div>
                <dt>
                  <span className="teaching-code" aria-hidden="true">
                    03 / MMA
                  </span>
                  Integração no MMA
                </dt>
                <dd>
                  Luta em pé, quedas e combate no solo. Técnicas que se encontram nas artes marciais
                  mistas.
                </dd>
              </div>
            </dl>
            <a className="text-link" href="#aulas">
              ESCOLHA SUA MODALIDADE ↗
            </a>
          </div>
        </section>
        <TrainingSection />
        <section className="universe" id="universo" aria-labelledby="universe-title">
          <div className="universe-stage">
            <UniverseScene />
          </div>
          <div className="universe-narrative">
            <article className="universe-step">
              <p className="universe-label">01 / A REFERÊNCIA</p>
              <ScrollEffectsControl />
              <h2 id="universe-title">O futuro exige preparo.</h2>
              <p>
                Em Dragon Ball, Trunks enfrenta um futuro marcado pela destruição. Para mudar esse
                destino, ele busca ajuda, treina e volta a enfrentar adversários que antes pareciam
                insuperáveis.
              </p>
              <p>A espada chama atenção. Mas é o aprendizado que permite a ele voltar diferente.</p>
              <a
                className="universe-source"
                href="https://en.dragon-ball-official.com/news/01_2350.html"
                target="_blank"
                rel="noopener noreferrer"
              >
                DRAGON BALL / A HISTÓRIA DO PERSONAGEM ↗
              </a>
            </article>
            <article className="universe-step">
              <p className="universe-label">02 / A TÉCNICA</p>
              <h2>Força precisa de técnica.</h2>
              <p>
                Trunks descobre que aumentar a força não basta quando isso custa velocidade. Evoluir
                também significa reconhecer limites e ajustar a maneira de lutar.
              </p>
              <p>
                No cage, João Felipe constrói sua própria resposta: volume de golpes, velocidade e
                preparação. Em entrevista ao ge, contou que treinava com atletas mais pesados pela
                dificuldade de encontrar parceiros da sua categoria em Rondônia.
              </p>
              <a
                className="universe-source"
                href="https://ge.globo.com/ro/noticia/e-uma-final-de-copa-do-mundo-diz-lutador-de-mma-de-ro-que-competira-no-pro-fight-mma.ghtml"
                target="_blank"
                rel="noopener noreferrer"
              >
                JOÃO FELIPE / AO GE, 2019 ↗
              </a>
            </article>
            <article className="universe-step">
              <p className="universe-label">03 / A FORMAÇÃO</p>
              <h2>Antes do lutador, existe o aluno.</h2>
              <p>
                O personagem evolui treinando com Vegeta. João Felipe começa no taekwondo aos nove
                anos e segue sua formação nas artes marciais, tendo Henerson Neném como treinador no
                MMA.
              </p>
              <p>
                A aproximação está no processo: aprender, repetir, corrigir e colocar a técnica à
                prova. O apelido vem da ficção. A formação acontece no treino.
              </p>
              <a
                className="universe-source"
                href="https://ge.globo.com/ro/noticia/a-gente-vai-chegar-forte-para-trazer-essa-vitoria-declara-felipe-trunks-que-disputara-campeonato-nacional-de-mma-em-sp.ghtml"
                target="_blank"
                rel="noopener noreferrer"
              >
                A ORIGEM NAS ARTES MARCIAIS / GE ↗
              </a>
            </article>
            <article className="universe-step">
              <p className="universe-label">04 / O RECOMEÇO</p>
              <h2>Voltar também é uma conquista.</h2>
              <p>
                A história de Trunks passa por enfrentar novamente aquilo que parecia ter vencido
                seu futuro.
              </p>
              <p>
                Na trajetória de João, o recomeço é real: depois de três anos enfrentando lesões,
                ele voltou a vencer no primeiro round do BRTL 8, em 2025.
              </p>
              <blockquote>
                “Eu treino todos os dias do ano.”<cite>FELIPE TRUNKS · AO GE, 2025</cite>
              </blockquote>
              <a
                className="universe-source"
                href="https://ge.globo.com/ro/noticia/2025/09/02/oitava-edicao-do-brtl-fight-combat-agita-porto-velho-e-proxima-parada-ja-tem-data-27-de-setembro-no-acre.ghtml"
                target="_blank"
                rel="noopener noreferrer"
              >
                LEIA SOBRE O RETORNO ↗
              </a>
            </article>
            <article className="universe-step">
              <p className="universe-label">05 / O PROFESSOR</p>
              <h2>A experiência continua no ensino.</h2>
              <p>
                Hoje, João Felipe também está do outro lado do aprendizado: como professor de boxe,
                muay thai e MMA.
              </p>
              <p>
                Guarda, movimentação, golpes, quedas e combate no solo. A experiência de quem
                compete encontra o trabalho de ensinar os fundamentos.
              </p>
              <p>
                Trunks é a referência que acompanha o nome. João Felipe é quem entra no cage, conduz
                o treino e constrói essa história.
              </p>
              <a className="universe-link" href="#aulas">
                TREINE COM JOÃO FELIPE ↗
              </a>
            </article>
          </div>
        </section>
        <section className="section journey">
          <div>
            <p className="eyebrow blue">04 / A TRAJETÓRIA</p>
            <h2>
              Construído
              <br />
              em cada round.
            </h2>
            <p className="journey-intro">
              Uma história que começa na infância e segue em movimento.
            </p>
          </div>
          <ol className="timeline">
            <li>
              <span>O COMEÇO</span>
              <h3>Taekwondo aos nove anos</h3>
              <p>O primeiro contato com as artes marciais e o início de uma paixão.</p>
            </li>
            <li>
              <span>2018</span>
              <h3>Primeiro passo no MMA profissional</h3>
              <p>Vitória por decisão unânime sobre Vitor Souza no FGC 4.</p>
            </li>
            <li>
              <span>2020 — 2021</span>
              <h3>Levando Rondônia mais longe</h3>
              <p>Passagens por Pro Fight MMA Brasil, NFC, BFS e IFL.</p>
            </li>
            <li>
              <span>2025</span>
              <h3>O retorno</h3>
              <p>Vitória por finalização no primeiro round do BRTL 8, em Porto Velho.</p>
            </li>
          </ol>
        </section>
        <section className="section gym" id="academia" aria-labelledby="gym-title">
          <div className="gym-copy">
            <p className="eyebrow blue">NA ACADEMIA</p>
            <h2 id="gym-title">
              Domingo é dia
              <br />
              de sparring.
            </h2>
            <p>Os sparrings acontecem na academia aos domingos, às 11h30.</p>
            <address>
              <strong>CT Sparta Nenem Team / TRUNKS</strong>
              <br />
              Ac. Do Linhao, 520 — Industrial
              <br />
              Porto Velho — RO · CEP 76821-202
            </address>
            <div className="sparring-schedule">
              <span>DOMINGOS</span>
              <strong>11h30</strong>
            </div>
            <a
              className="text-link"
              href="https://www.instagram.com/jftrunks/"
              target="_blank"
              rel="noopener noreferrer"
            >
              FALE COM O TRUNKS SOBRE OS SPARRINGS ↗
            </a>
          </div>
          <a
            className="gym-map"
            href="https://www.google.com/maps/search/?api=1&amp;query=CT%20Sparta%20Nenem%20Team%20TRUNKS&amp;query_place_id=ChIJo-NRmtZDMpIRIbXYONlt6rs"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Abrir a localização do CT Sparta Nenem Team / TRUNKS no Google Maps"
          >
            <iframe
              src="https://www.google.com/maps?q=-8.73184,-63.881504&amp;z=16&amp;output=embed"
              title="Mapa da localização do CT Sparta Nenem Team / TRUNKS"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              tabIndex={-1}
              aria-hidden="true"
            />
            <span className="gym-map-link">
              ABRIR NO GOOGLE MAPS <span aria-hidden="true">↗</span>
            </span>
          </a>
        </section>
        <section className="contact section" id="contato">
          <p className="eyebrow">05 / CONTATO</p>
          <h2>
            Vamos falar
            <br />
            sobre <span>treino.</span>
          </h2>
          <div className="contact-bottom">
            <p>
              Informações sobre aulas de boxe, muay thai e MMA.
              <br />
              Contato também para eventos e parcerias.
            </p>
          </div>
        </section>
      </main>
      <footer>
        <a className="brand" href="/">
          TRUNKS<span className="brand-sub">JOÃO FELIPE / MMA</span>
        </a>
        <p>PORTO VELHO · RONDÔNIA · BRASIL</p>
        <p className="author-credit">Feito e idealizado por Carlos Segundo</p>
        <CreditsLink />
      </footer>
      <details className="sources" id="fontes">
        <summary>Fontes e créditos</summary>
        <p>Feito e idealizado por Carlos Segundo</p>
        <p>
          Conceito de site para João Felipe Trunks, sujeito à revisão do atleta. Referências a
          Dragon Ball são uma homenagem ao personagem favorito e não indicam vínculo com a franquia.
          Fotos: arquivo pessoal, via ge. Atuação como professor de boxe, muay thai e MMA informada
          pelo responsável por este projeto. Conteúdo pesquisado em 11/11/2026.
        </p>
        <a
          href="https://www.sherdog.com/fighter/Joao-Felipe-294365"
          target="_blank"
          rel="noopener noreferrer"
        >
          Sherdog: resultados profissionais ↗
        </a>
        <a
          href="https://ge.globo.com/ro/noticia/a-gente-vai-chegar-forte-para-trazer-essa-vitoria-declara-felipe-trunks-que-disputara-campeonato-nacional-de-mma-em-sp.ghtml"
          target="_blank"
          rel="noopener noreferrer"
        >
          ge, 2020: início nas artes marciais e fotos ↗
        </a>
        <a
          href="https://ge.globo.com/ro/noticia/e-uma-final-de-copa-do-mundo-diz-lutador-de-mma-de-ro-que-competira-no-pro-fight-mma.ghtml"
          target="_blank"
          rel="noopener noreferrer"
        >
          ge, 2019: estilo e treinador ↗
        </a>
        <a
          href="https://ge.globo.com/ro/noticia/2025/09/02/oitava-edicao-do-brtl-fight-combat-agita-porto-velho-e-proxima-parada-ja-tem-data-27-de-setembro-no-acre.ghtml"
          target="_blank"
          rel="noopener noreferrer"
        >
          ge, 2025: retorno ao cage ↗
        </a>
      </details>
    </div>
  );
}
