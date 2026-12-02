import { useEffect, useState } from 'react';

export default function AdminPanel({ aoAtualizarDadosPublicos }) {
  const [usuario, setUsuario] = useState(null);
  const [verificandoAuth, setVerificandoAuth] = useState(true);
  const [emailLogin, setEmailLogin] = useState('admin@ifpe.edu.br');
  const [senhaLogin, setSenhaLogin] = useState('');
  const [abaAtiva, setAbaAtiva] = useState('empresas');
  const [mensagem, setMensagem] = useState('');
  const [erro, setErro] = useState('');

  const [empresas, setEmpresas] = useState([]);
  const [editandoEmpresaId, setEditandoEmpresaId] = useState(null);
  const [formEmpresa, setFormEmpresa] = useState({
    nome: '', cnpj: '', email: '', telefone: '', endereco: '', tipo_parceria: 'Estágio', status: 'aprovada'
  });

  const [categorias, setCategorias] = useState([]);
  const [nomeCategoria, setNomeCategoria] = useState('');
  const [editandoCategoriaId, setEditandoCategoriaId] = useState(null);
  const [avaliacoes, setAvaliacoes] = useState([]);
  const [perfis, setPerfis] = useState([]);
  const [editandoPerfilId, setEditandoPerfilId] = useState(null);
  const [formPerfil, setFormPerfil] = useState({ empresaId: '', descricao: '', logotipo: '', horario_funcionamento: '' });
  const [editandoAvaliacaoId, setEditandoAvaliacaoId] = useState(null);
  const [formAvaliacao, setFormAvaliacao] = useState({ autor: '', nota: 5, comentario: '', status: 'pendente' });

  function limparAvisos() { setMensagem(''); setErro(''); }
  function limparFormularioEmpresa() {
    setEditandoEmpresaId(null);
    setFormEmpresa({ nome: '', cnpj: '', email: '', telefone: '', endereco: '', tipo_parceria: 'Estágio', status: 'aprovada' });
  }
  function limparFormularioCategoria() {
    setEditandoCategoriaId(null);
    setNomeCategoria('');
  }
  function limparFormularioPerfil() {
    setEditandoPerfilId(null);
    setFormPerfil({ empresaId: '', descricao: '', logotipo: '', horario_funcionamento: '' });
  }
  function limparFormularioAvaliacao() {
    setEditandoAvaliacaoId(null);
    setFormAvaliacao({ autor: '', nota: 5, comentario: '', status: 'pendente' });
  }

  async function checarSessao() {
    try {
      const res = await fetch('/api/auth/me', { credentials: 'include' });
      const data = await res.json();
      if (data.autenticado) { setUsuario(data.usuario); carregarTudo(); }
    } catch { setErro('Erro ao verificar sessão.'); }
    finally { setVerificandoAuth(false); }
  }

  async function carregarTudo() {
    const [resEmp, resCat, resAva, resPerfis] = await Promise.all([
      fetch('/api/admin/empresas', { credentials: 'include' }),
      fetch('/api/admin/categorias', { credentials: 'include' }),
      fetch('/api/admin/avaliacoes', { credentials: 'include' }),
      fetch('/api/admin/perfis', { credentials: 'include' })
    ]);
    if (resEmp.ok) setEmpresas((await resEmp.json()).dados || []);
    if (resCat.ok) setCategorias((await resCat.json()).dados || []);
    if (resAva.ok) setAvaliacoes((await resAva.json()).dados || []);
    if (resPerfis.ok) setPerfis((await resPerfis.json()).dados || []);
  }

  useEffect(() => { checarSessao(); }, []);

  async function fazerLogin(e) {
    e.preventDefault(); limparAvisos();
    const res = await fetch('/api/auth/login', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      credentials: 'include', body: JSON.stringify({ email: emailLogin, senha: senhaLogin })
    });
    const data = await res.json();
    if (!res.ok) return setErro(data.erro || 'Falha no login.');
    setUsuario(data.usuario); setSenhaLogin(''); setMensagem('Login realizado!'); carregarTudo();
  }

  async function fazerLogout() {
    const res = await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
    if (!res.ok) return setErro('Não foi possível encerrar a sessão.');
    setUsuario(null);
    limparAvisos();
  }

  async function salvarEmpresa(e) {
    e.preventDefault(); limparAvisos();
    const url = editandoEmpresaId ? `/api/admin/empresas/${editandoEmpresaId}` : '/api/admin/empresas';
    const res = await fetch(url, {
      method: editandoEmpresaId ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include', body: JSON.stringify(formEmpresa)
    });
    const data = await res.json();
    if (!res.ok) return setErro(data.erro || 'Erro ao salvar empresa.');
    setMensagem('Empresa salva com sucesso!');
    limparFormularioEmpresa();
    await carregarTudo();
    if (aoAtualizarDadosPublicos) aoAtualizarDadosPublicos();
  }

  async function alterarStatusEmpresa(id, status) {
    limparAvisos();
    const res = await fetch(`/api/admin/empresas/${id}`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      credentials: 'include', body: JSON.stringify({ status })
    });
    const data = res.status === 204 ? {} : await res.json();
    if (!res.ok) return setErro(data.erro || 'Não foi possível alterar o status.');
    setMensagem(`Status alterado para ${status}.`);
    await carregarTudo();
    if (aoAtualizarDadosPublicos) aoAtualizarDadosPublicos();
  }

  async function excluirEmpresa(id, nome) {
    if (!window.confirm(`Excluir ${nome}?`)) return;
    const res = await fetch(`/api/admin/empresas/${id}`, { method: 'DELETE', credentials: 'include' });
    if (!res.ok) { const data = await res.json(); return setErro(data.erro || 'Não foi possível excluir a empresa.'); }
    setMensagem('Empresa excluída.'); await carregarTudo();
    if (aoAtualizarDadosPublicos) aoAtualizarDadosPublicos();
  }

  async function salvarCategoria(e) {
    e.preventDefault(); limparAvisos();
    const url = editandoCategoriaId ? `/api/admin/categorias/${editandoCategoriaId}` : '/api/admin/categorias';
    const res = await fetch(url, {
      method: editandoCategoriaId ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include', body: JSON.stringify({ nome: nomeCategoria })
    });
    if (!res.ok) return setErro('Erro ao salvar categoria.');
    setMensagem('Categoria salva!'); limparFormularioCategoria(); carregarTudo();
  }

  async function excluirCategoria(id) {
    if (!window.confirm('Excluir categoria?')) return;
    const res = await fetch(`/api/admin/categorias/${id}`, { method: 'DELETE', credentials: 'include' });
    if (!res.ok) { const data = await res.json(); return setErro(data.erro || 'Não foi possível excluir a categoria.'); }
    setMensagem('Categoria excluída.'); carregarTudo();
  }

  async function moderarAvaliacao(id, status) {
    const res = await fetch(`/api/admin/avaliacoes/${id}`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      credentials: 'include', body: JSON.stringify({ status })
    });
    if (!res.ok) { const data = await res.json(); return setErro(data.erro || 'Não foi possível moderar a avaliação.'); }
    setMensagem(`Avaliação ${status}.`); carregarTudo();
  }

  async function salvarAvaliacao(e) {
    e.preventDefault(); limparAvisos();
    const res = await fetch(`/api/admin/avaliacoes/${editandoAvaliacaoId}`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      credentials: 'include', body: JSON.stringify(formAvaliacao)
    });
    const data = await res.json();
    if (!res.ok) return setErro(data.erro || 'Não foi possível atualizar a avaliação.');
    setMensagem('Avaliação atualizada.'); limparFormularioAvaliacao(); await carregarTudo();
  }

  async function excluirAvaliacao(id) {
    if (!window.confirm('Excluir avaliação?')) return;
    const res = await fetch(`/api/admin/avaliacoes/${id}`, { method: 'DELETE', credentials: 'include' });
    if (!res.ok) { const data = await res.json(); return setErro(data.erro || 'Não foi possível excluir a avaliação.'); }
    setMensagem('Avaliação excluída.'); await carregarTudo();
  }

  async function salvarPerfil(e) {
    e.preventDefault(); limparAvisos();
    const url = editandoPerfilId ? `/api/admin/perfis/${editandoPerfilId}` : '/api/admin/perfis';
    const res = await fetch(url, {
      method: editandoPerfilId ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include', body: JSON.stringify(formPerfil)
    });
    const data = await res.json();
    if (!res.ok) return setErro(data.erro || 'Não foi possível salvar o perfil.');
    setMensagem('Perfil salvo com sucesso!'); limparFormularioPerfil(); await carregarTudo();
  }

  async function excluirPerfil(id, nomeEmpresa) {
    if (!window.confirm(`Excluir o perfil de ${nomeEmpresa}?`)) return;
    const res = await fetch(`/api/admin/perfis/${id}`, { method: 'DELETE', credentials: 'include' });
    if (!res.ok) { const data = await res.json(); return setErro(data.erro || 'Não foi possível excluir o perfil.'); }
    setMensagem('Perfil excluído.'); await carregarTudo();
  }

  if (verificandoAuth) return <p role="status" aria-live="polite">Verificando sessão...</p>;

  if (!usuario) {
    return (
      <section className="uk-card uk-card-default uk-card-body uk-width-large uk-margin-auto" aria-labelledby="login-h2">
        <h2 id="login-h2" className="uk-card-title">Acesso Administrativo</h2>
        {erro && <div className="uk-alert-danger uk-padding-small uk-margin-bottom" role="alert">{erro}</div>}
        <form onSubmit={fazerLogin} className="uk-form-stacked">
          <div className="uk-margin">
            <label className="uk-form-label" htmlFor="adm-email">E-mail</label>
            <input id="adm-email" className="uk-input" type="email" required value={emailLogin} onChange={(e) => setEmailLogin(e.target.value)} />
          </div>
          <div className="uk-margin">
            <label className="uk-form-label" htmlFor="adm-senha">Senha</label>
            <input id="adm-senha" className="uk-input" type="password" required value={senhaLogin} onChange={(e) => setSenhaLogin(e.target.value)} />
          </div>
          <button type="submit" className="uk-button uk-button-primary uk-width-1-1">Entrar</button>
        </form>
      </section>
    );
  }

  return (
    <section aria-labelledby="painel-h2">
      <div className="uk-flex uk-flex-between uk-flex-middle uk-card uk-card-default uk-card-small uk-card-body uk-margin-bottom">
        <div>
          <h2 id="painel-h2" className="uk-margin-remove">Painel Administrativo</h2>
          <span className="uk-text-meta">{usuario.nome} ({usuario.email})</span>
        </div>
        <button type="button" className="uk-button uk-button-danger uk-button-small" onClick={fazerLogout} aria-label="Sair do painel">Sair</button>
      </div>

      <div aria-live="polite">
        {mensagem && <div className="uk-alert-success uk-padding-small uk-margin-bottom" role="status">{mensagem}</div>}
        {erro && <div className="uk-alert-danger uk-padding-small uk-margin-bottom" role="alert">{erro}</div>}
      </div>

      <ul className="uk-tab" role="tablist">
        <li className={abaAtiva === 'empresas' ? 'uk-active' : ''}><a href="#emp" role="tab" aria-selected={abaAtiva === 'empresas'} onClick={(e) => { e.preventDefault(); setAbaAtiva('empresas'); }}>Empresas ({empresas.length})</a></li>
        <li className={abaAtiva === 'categorias' ? 'uk-active' : ''}><a href="#cat" role="tab" aria-selected={abaAtiva === 'categorias'} onClick={(e) => { e.preventDefault(); setAbaAtiva('categorias'); }}>Categorias ({categorias.length})</a></li>
        <li className={abaAtiva === 'avaliacoes' ? 'uk-active' : ''}><a href="#ava" role="tab" aria-selected={abaAtiva === 'avaliacoes'} onClick={(e) => { e.preventDefault(); setAbaAtiva('avaliacoes'); }}>Avaliações ({avaliacoes.length})</a></li>
        <li className={abaAtiva === 'perfis' ? 'uk-active' : ''}><a href="#perfis" role="tab" aria-selected={abaAtiva === 'perfis'} onClick={(e) => { e.preventDefault(); setAbaAtiva('perfis'); }}>Perfis ({perfis.length})</a></li>
      </ul>

      {abaAtiva === 'empresas' && (
        <div role="tabpanel">
          <form onSubmit={salvarEmpresa} className="uk-card uk-card-default uk-card-body uk-margin-bottom uk-grid-small uk-form-stacked" data-uk-grid="">
            <div className="uk-width-1-2@s">
              <label className="uk-form-label" htmlFor="e-nome">Nome *</label>
              <input id="e-nome" className="uk-input" required value={formEmpresa.nome} onChange={(e) => setFormEmpresa({ ...formEmpresa, nome: e.target.value })} />
            </div>
            <div className="uk-width-1-2@s">
              <label className="uk-form-label" htmlFor="e-email">E-mail *</label>
              <input id="e-email" className="uk-input" type="email" required value={formEmpresa.email} onChange={(e) => setFormEmpresa({ ...formEmpresa, email: e.target.value })} />
            </div>
            <div className="uk-width-1-3@s uk-margin-small-top">
              <label className="uk-form-label" htmlFor="e-cnpj">CNPJ</label>
              <input id="e-cnpj" className="uk-input" value={formEmpresa.cnpj} onChange={(e) => setFormEmpresa({ ...formEmpresa, cnpj: e.target.value })} />
            </div>
            <div className="uk-width-1-3@s uk-margin-small-top">
              <label className="uk-form-label" htmlFor="e-tipo">Parceria</label>
              <select id="e-tipo" className="uk-select" value={formEmpresa.tipo_parceria} onChange={(e) => setFormEmpresa({ ...formEmpresa, tipo_parceria: e.target.value })}>
                <option value="Estágio">Estágio</option>
                <option value="Pesquisa e Extensão">Pesquisa e Extensão</option>
                <option value="Empregabilidade">Empregabilidade</option>
              </select>
            </div>
            <div className="uk-width-1-3@s uk-margin-small-top">
              <label className="uk-form-label" htmlFor="e-status">Status</label>
              <select id="e-status" className="uk-select" value={formEmpresa.status} onChange={(e) => setFormEmpresa({ ...formEmpresa, status: e.target.value })}>
                <option value="aprovada">Aprovada</option>
                <option value="pendente">Pendente</option>
                <option value="rejeitada">Rejeitada</option>
              </select>
            </div>
            <div className="uk-width-1-1 uk-margin-top">
              <button type="submit" className="uk-button uk-button-primary uk-margin-small-right">{editandoEmpresaId ? 'Atualizar' : 'Cadastrar'}</button>
              {editandoEmpresaId && <button type="button" className="uk-button uk-button-default" onClick={limparFormularioEmpresa}>Cancelar</button>}
            </div>
          </form>

          <table className="uk-table uk-table-divider uk-card uk-card-default" aria-label="Empresas">
            <thead><tr><th>Nome</th><th>E-mail</th><th>Status</th><th>Ações</th></tr></thead>
            <tbody>
              {empresas.map((emp) => (
                <tr key={emp.id}>
                  <td>{emp.nome}</td><td>{emp.email}</td><td><span className="uk-badge">{emp.status}</span></td>
                  <td>
                    {emp.status !== 'aprovada' && <button type="button" className="uk-button uk-button-primary uk-button-small uk-margin-small-right" onClick={() => alterarStatusEmpresa(emp.id, 'aprovada')} aria-label={`Aprovar ${emp.nome}`}>Aprovar</button>}
                    <button type="button" className="uk-button uk-button-default uk-button-small uk-margin-small-right" onClick={() => { setEditandoEmpresaId(emp.id); setFormEmpresa(emp); }} aria-label={`Editar ${emp.nome}`}>Editar</button>
                    <button type="button" className="uk-button uk-button-danger uk-button-small" onClick={() => excluirEmpresa(emp.id, emp.nome)} aria-label={`Excluir ${emp.nome}`}>Excluir</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {abaAtiva === 'categorias' && (
        <div role="tabpanel">
          <form onSubmit={salvarCategoria} className="uk-card uk-card-default uk-card-body uk-margin-bottom uk-flex uk-grid-small">
            <input aria-label="Nome da categoria" className="uk-input" required placeholder="Nome da categoria" value={nomeCategoria} onChange={(e) => setNomeCategoria(e.target.value)} />
            <button type="submit" className="uk-button uk-button-primary">{editandoCategoriaId ? 'Salvar' : 'Adicionar'}</button>
          </form>
          <table className="uk-table uk-table-divider uk-card uk-card-default" aria-label="Categorias">
            <thead><tr><th>Nome</th><th>Ações</th></tr></thead>
            <tbody>
              {categorias.map((c) => (
                <tr key={c.id}>
                  <td>{c.nome}</td>
                  <td>
                    <button type="button" className="uk-button uk-button-default uk-button-small uk-margin-small-right" onClick={() => { setEditandoCategoriaId(c.id); setNomeCategoria(c.nome); }} aria-label={`Editar ${c.nome}`}>Editar</button>
                    <button type="button" className="uk-button uk-button-danger uk-button-small" onClick={() => excluirCategoria(c.id)} aria-label={`Excluir ${c.nome}`}>Excluir</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {abaAtiva === 'perfis' && (
        <div role="tabpanel">
          <form onSubmit={salvarPerfil} className="uk-card uk-card-default uk-card-body uk-margin-bottom uk-grid-small uk-form-stacked" data-uk-grid="">
            <div className="uk-width-1-2@s">
              <label className="uk-form-label" htmlFor="p-empresa">Empresa *</label>
              <select id="p-empresa" className="uk-select" required disabled={Boolean(editandoPerfilId)} value={formPerfil.empresaId} onChange={(e) => setFormPerfil({ ...formPerfil, empresaId: e.target.value })}>
                <option value="">Selecione uma empresa</option>
                {empresas.map((empresa) => <option key={empresa.id} value={empresa.id}>{empresa.nome}</option>)}
              </select>
            </div>
            <div className="uk-width-1-2@s">
              <label className="uk-form-label" htmlFor="p-logo">Logotipo (URL)</label>
              <input id="p-logo" className="uk-input" type="url" value={formPerfil.logotipo} onChange={(e) => setFormPerfil({ ...formPerfil, logotipo: e.target.value })} />
            </div>
            <div className="uk-width-1-2@s">
              <label className="uk-form-label" htmlFor="p-horario">Horário de funcionamento</label>
              <input id="p-horario" className="uk-input" value={formPerfil.horario_funcionamento} onChange={(e) => setFormPerfil({ ...formPerfil, horario_funcionamento: e.target.value })} maxLength="160" />
            </div>
            <div className="uk-width-1-1">
              <label className="uk-form-label" htmlFor="p-descricao">Descrição</label>
              <textarea id="p-descricao" className="uk-textarea" rows="3" value={formPerfil.descricao} onChange={(e) => setFormPerfil({ ...formPerfil, descricao: e.target.value })} />
            </div>
            <div className="uk-width-1-1">
              <button type="submit" className="uk-button uk-button-primary uk-margin-small-right">{editandoPerfilId ? 'Atualizar perfil' : 'Cadastrar perfil'}</button>
              {editandoPerfilId && <button type="button" className="uk-button uk-button-default" onClick={limparFormularioPerfil}>Cancelar</button>}
            </div>
          </form>
          <table className="uk-table uk-table-divider uk-card uk-card-default" aria-label="Perfis de empresas">
            <thead><tr><th>Empresa</th><th>Descrição</th><th>Horário</th><th>Ações</th></tr></thead>
            <tbody>
              {perfis.map((perfil) => (
                <tr key={perfil.id}>
                  <td>{perfil.empresa?.nome || `Empresa #${perfil.empresaId}`}</td>
                  <td>{perfil.descricao || '—'}</td><td>{perfil.horario_funcionamento || '—'}</td>
                  <td>
                    <button type="button" className="uk-button uk-button-default uk-button-small uk-margin-small-right" onClick={() => { setEditandoPerfilId(perfil.id); setFormPerfil({ empresaId: String(perfil.empresaId), descricao: perfil.descricao || '', logotipo: perfil.logotipo || '', horario_funcionamento: perfil.horario_funcionamento || '' }); }}>Editar</button>
                    <button type="button" className="uk-button uk-button-danger uk-button-small" onClick={() => excluirPerfil(perfil.id, perfil.empresa?.nome || 'esta empresa')}>Excluir</button>
                  </td>
                </tr>
              ))}
              {perfis.length === 0 && <tr><td colSpan="4">Nenhum perfil cadastrado.</td></tr>}
            </tbody>
          </table>
        </div>
      )}

      {abaAtiva === 'avaliacoes' && (
        <div role="tabpanel">
          {editandoAvaliacaoId && (
            <form onSubmit={salvarAvaliacao} className="uk-card uk-card-default uk-card-body uk-margin-bottom uk-form-stacked">
              <h3>Editar avaliação #{editandoAvaliacaoId}</h3>
              <div className="uk-margin">
                <label className="uk-form-label" htmlFor="a-autor">Autor *</label>
                <input id="a-autor" className="uk-input" required minLength="2" maxLength="120" value={formAvaliacao.autor} onChange={(e) => setFormAvaliacao({ ...formAvaliacao, autor: e.target.value })} />
              </div>
              <div className="uk-margin">
                <label className="uk-form-label" htmlFor="a-nota">Nota *</label>
                <select id="a-nota" className="uk-select" value={formAvaliacao.nota} onChange={(e) => setFormAvaliacao({ ...formAvaliacao, nota: Number(e.target.value) })}>
                  {[1, 2, 3, 4, 5].map((nota) => <option key={nota} value={nota}>{nota}/5</option>)}
                </select>
              </div>
              <div className="uk-margin">
                <label className="uk-form-label" htmlFor="a-comentario">Comentário *</label>
                <textarea id="a-comentario" className="uk-textarea" required minLength="5" maxLength="2000" rows="3" value={formAvaliacao.comentario} onChange={(e) => setFormAvaliacao({ ...formAvaliacao, comentario: e.target.value })} />
              </div>
              <div className="uk-margin">
                <label className="uk-form-label" htmlFor="a-status">Status</label>
                <select id="a-status" className="uk-select" value={formAvaliacao.status} onChange={(e) => setFormAvaliacao({ ...formAvaliacao, status: e.target.value })}>
                  <option value="pendente">Pendente</option><option value="aprovada">Aprovada</option><option value="rejeitada">Rejeitada</option>
                </select>
              </div>
              <button type="submit" className="uk-button uk-button-primary uk-margin-small-right">Salvar alterações</button>
              <button type="button" className="uk-button uk-button-default" onClick={limparFormularioAvaliacao}>Cancelar</button>
            </form>
          )}
          <table className="uk-table uk-table-divider uk-card uk-card-default" aria-label="Avaliações">
            <thead><tr><th>Autor</th><th>Nota</th><th>Comentário</th><th>Status</th><th>Ações</th></tr></thead>
            <tbody>
              {avaliacoes.map((a) => (
                <tr key={a.id}>
                  <td>{a.autor}</td><td>{a.nota}/5</td><td>{a.comentario}</td><td><span className="uk-badge">{a.status}</span></td>
                  <td>
                    {a.status !== 'aprovada' && <button type="button" className="uk-button uk-button-primary uk-button-small uk-margin-small-right" onClick={() => moderarAvaliacao(a.id, 'aprovada')} aria-label="Aprovar avaliação">Aprovar</button>}
                    <button type="button" className="uk-button uk-button-default uk-button-small uk-margin-small-right" onClick={() => { setEditandoAvaliacaoId(a.id); setFormAvaliacao({ autor: a.autor, nota: a.nota, comentario: a.comentario, status: a.status }); }}>Editar</button>
                    <button type="button" className="uk-button uk-button-danger uk-button-small" onClick={() => excluirAvaliacao(a.id)} aria-label="Excluir avaliação">Excluir</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
