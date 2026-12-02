import { useEffect, useMemo, useState } from 'react';
import AdminPanel from './AdminPainel';
function CompanyCard({ empresa }) {
  const [aberta, setAberta] = useState(false);
  const [avaliacoes, setAvaliacoes] = useState([]);
  const [carregandoAvaliacoes, setCarregandoAvaliacoes] = useState(false);
  const [autor, setAutor] = useState('');
  const [nota, setNota] = useState('5');
  const [comentario, setComentario] = useState('');
  const [mensagem, setMensagem] = useState('');
  const [erro, setErro] = useState('');


  useEffect(() => {
    if (!aberta) return;
    let ativa = true;
    setCarregandoAvaliacoes(true);
    fetch(`/api/empresas/${empresa.id}/avaliacoes`)
      .then((resposta) => {
        if (!resposta.ok) throw new Error('Não foi possível carregar as avaliações.');
        return resposta.json();
      })
      .then((resultado) => { if (ativa) setAvaliacoes(resultado.dados || []); })
      .catch((falha) => { if (ativa) setErro(falha.message); })
      .finally(() => { if (ativa) setCarregandoAvaliacoes(false); });
    return () => { ativa = false; };
  }, [aberta, empresa.id]);

  async function enviarAvaliacao(evento) {
    evento.preventDefault();
    setErro('');
    setMensagem('');
    try {
      const resposta = await fetch('/api/avaliacoes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ empresaId: empresa.id, autor, nota: Number(nota), comentario })
      });
      const resultado = await resposta.json();
      if (!resposta.ok) throw new Error(resultado.erro || 'Não foi possível enviar a avaliação.');
      setMensagem('Avaliação enviada! Ela ficará visível após a aprovação do administrador.');
      setAutor('');
      setNota('5');
      setComentario('');
    } catch (falha) {
      setErro(falha.message);
    }
  }

  return (
    <article className="uk-card uk-card-default uk-card-body company-card">
      <span className="company-type">{empresa.tipo_parceria || 'Parceria IFPE'}</span>
      <h2>{empresa.nome}</h2>
      {empresa.endereco && <p>{empresa.endereco}</p>}
      {empresa.email && <a href={'mailto:' + empresa.email}>{empresa.email}</a>}
      {empresa.quantidade_vagas > 0 && <p className="vacancies">{empresa.quantidade_vagas} vaga(s)</p>}
      {empresa.categorias?.length > 0 && <div className="tags">{empresa.categorias.map((categoria) => <span key={categoria.id}>{categoria.nome}</span>)}</div>}
      <button className="uk-button uk-button-default review-toggle" type="button" onClick={() => { setAberta(!aberta); setErro(''); }}>
        {aberta ? 'Fechar avaliações' : 'Ver avaliações e avaliar'}
      </button>
      {aberta && (
        <section className="review-area">
          <h3>Avaliações publicadas</h3>
          {carregandoAvaliacoes && <p>Carregando avaliações...</p>}
          {!carregandoAvaliacoes && avaliacoes.length === 0 && <p>Esta empresa ainda não possui avaliações publicadas.</p>}
          {avaliacoes.map((avaliacao) => (
            <article className="review-item" key={avaliacao.id}>
              <strong>{avaliacao.autor} · {avaliacao.nota}/5</strong>
              <p>{avaliacao.comentario}</p>
            </article>
          ))}
          <h3>Deixe sua avaliação</h3>
          <form onSubmit={enviarAvaliacao}>
            <label htmlFor={`autor-${empresa.id}`}>Seu nome</label>
            <input id={`autor-${empresa.id}`} className="uk-input" value={autor} onChange={(evento) => setAutor(evento.target.value)} minLength="2" maxLength="120" required />
            <label htmlFor={`nota-${empresa.id}`}>Nota</label>
            <select id={`nota-${empresa.id}`} className="uk-select" value={nota} onChange={(evento) => setNota(evento.target.value)}>
              <option value="5">5 - Excelente</option><option value="4">4 - Muito bom</option><option value="3">3 - Bom</option><option value="2">2 - Regular</option><option value="1">1 - Ruim</option>
            </select>
            <label htmlFor={`comentario-${empresa.id}`}>Comentário</label>
            <textarea id={`comentario-${empresa.id}`} className="uk-textarea" value={comentario} onChange={(evento) => setComentario(evento.target.value)} minLength="5" maxLength="2000" rows="3" required />
            <button className="uk-button uk-button-primary" type="submit">Enviar avaliação</button>
          </form>
          {mensagem && <p className="review-success" role="status">{mensagem}</p>}
          {erro && <p className="review-error" role="alert">{erro}</p>}
        </section>
      )}
    </article>
  );
}

export default function App() {
  const [empresas, setEmpresas] = useState([]);
  const [busca, setBusca] = useState('');
  const [tipo, setTipo] = useState('');
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [modoAdmin, setModoAdmin] = useState(false);

  function carregarEmpresas(signal) {
    setCarregando(true);
    fetch('/api/empresas', signal ? { signal } : undefined)
      .then((resposta) => {
        if (!resposta.ok) throw new Error('Não foi possível carregar as empresas.');
        return resposta.json();
      })
      .then((resultado) => {
        setEmpresas(resultado.dados || []);
        setErro('');
      })
      .catch((falha) => {
        if (falha.name !== 'AbortError') setErro(falha.message);
      })
      .finally(() => setCarregando(false));
  }

  useEffect(() => {
    const controller = new AbortController();
    carregarEmpresas(controller.signal);
    return () => controller.abort();
  }, []);

  const filtradas = useMemo(() => empresas.filter((empresa) => {
    const termo = busca.toLocaleLowerCase('pt-BR');
    const correspondeBusca = [empresa.nome, empresa.email, empresa.endereco]
      .some((valor) => String(valor || '').toLocaleLowerCase('pt-BR').includes(termo));
    return correspondeBusca && (!tipo || empresa.tipo_parceria === tipo);
  }), [empresas, busca, tipo]);

  return (
    <main id="conteudo-principal" className="uk-container uk-container-large app-shell">
      <header className="topbar">
        <div>
          <span className="eyebrow">IFPE · Jaboatão</span>
          <h1>Novacody</h1>
          <p>Empresas parceiras e oportunidades</p>
        </div>
        <nav aria-label="Navegação principal" className="uk-flex uk-flex-middle uk-grid-small">
          <button
            type="button"
            className="uk-button uk-button-primary"
            onClick={() => setModoAdmin(!modoAdmin)}
            aria-pressed={modoAdmin}
          >
            {modoAdmin ? 'Voltar para Vitrine' : 'Área Administrativa (CRUD)'}
          </button>
          <a className="uk-button uk-button-default" href="http://localhost:3000/loginempresa">
            Área da Empresa
          </a>
          <a className="uk-button uk-button-default" href="http://localhost:3000/cadastroempresa">
            Solicitar Cadastro
          </a>
        </nav>
      </header>

      {modoAdmin ? (
        <AdminPanel aoAtualizarDadosPublicos={() => carregarEmpresas()} />
      ) : (
        <>
          <section className="toolbar uk-card uk-card-default uk-card-body" aria-label="Filtros de empresas">
            <div>
              <label className="uk-form-label" htmlFor="busca">Buscar empresa</label>
              <input
                id="busca"
                className="uk-input"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Nome, e-mail ou endereço"
              />
            </div>
            <div>
              <label className="uk-form-label" htmlFor="tipo">Tipo de parceria</label>
              <select
                id="tipo"
                className="uk-select"
                value={tipo}
                onChange={(e) => setTipo(e.target.value)}
              >
                <option value="">Todas as modalidades</option>
                <option>Estágio</option>
                <option>Emprego</option>
                <option>Projeto de Extensão</option>
              </select>
            </div>
            <span className="result-count" aria-live="polite">
              {filtradas.length} empresa(s)
            </span>
          </section>

          {carregando && (
            <p className="state-message" role="status" aria-live="polite">
              Carregando empresas...
            </p>
          )}
          {erro && <div className="uk-alert-danger uk-padding-small" role="alert">{erro}</div>}
          {!carregando && !erro && filtradas.length === 0 && (
            <p className="state-message" role="status">Nenhuma empresa encontrada.</p>
          )}

          <section className="company-grid" aria-label="Lista de empresas parceiras">
            {filtradas.map((empresa) => <CompanyCard empresa={empresa} key={empresa.id} />)}
          </section>
        </>
      )}
    </main>
  );
}
