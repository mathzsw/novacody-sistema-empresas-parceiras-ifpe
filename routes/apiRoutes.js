const router = require('express').Router();
const { exigirAdmin } = require('../middlewares/autenticacao');
const { Empresa, Categoria, Avaliacao, PerfilEmpresa, EmpresaCategoria } = require('../models');

router.get('/empresas', async (req, res, next) => {
  try {
    const empresas = await Empresa.findAll({
      where: { status_empresa: 'aprovada' },
      attributes: ['id', 'nome', 'email', 'telefone', 'endereco', 'tipo_parceria', 'website', 'quantidade_vagas'],
      include: [{ model: Categoria, as: 'categorias', attributes: ['id', 'nome'], through: { attributes: [] }, required: false }],
      order: [['nome', 'ASC']]
    });
    res.json({ dados: empresas });
  } catch (erro) { next(erro); }
});

router.get('/categorias', async (req, res, next) => {
  try { res.json({ dados: await Categoria.findAll({ order: [['nome', 'ASC']] }) }); }
  catch (erro) { next(erro); }
});

// Visitantes podem consultar somente avaliações já aprovadas.
router.get('/empresas/:id/avaliacoes', async (req, res, next) => {
  try {
    const empresa = await Empresa.findOne({ where: { id: req.params.id, status_empresa: 'aprovada' } });
    if (!empresa) return res.status(404).json({ erro: 'Empresa não encontrada.' });
    const avaliacoes = await Avaliacao.findAll({
      where: { empresaId: empresa.id, status: 'aprovada' },
      attributes: ['id', 'autor', 'nota', 'comentario', 'createdAt'],
      order: [['createdAt', 'DESC']]
    });
    res.json({ dados: avaliacoes });
  } catch (erro) { next(erro); }
});

// O envio é público, mas a avaliação fica pendente até a moderação do administrador.
router.post('/avaliacoes', async (req, res, next) => {
  try {
    const empresaId = Number(req.body.empresaId);
    const autor = String(req.body.autor || '').trim();
    const comentario = String(req.body.comentario || '').trim();
    const nota = Number(req.body.nota);
    const empresa = await Empresa.findOne({ where: { id: empresaId, status_empresa: 'aprovada' } });

    if (!empresa) return res.status(400).json({ erro: 'Selecione uma empresa válida.' });
    if (autor.length < 2 || autor.length > 120) {
      return res.status(400).json({ erro: 'Informe um nome entre 2 e 120 caracteres.' });
    }
    if (!Number.isInteger(nota) || nota < 1 || nota > 5) {
      return res.status(400).json({ erro: 'A nota deve ser um número inteiro de 1 a 5.' });
    }
    if (comentario.length < 5 || comentario.length > 2000) {
      return res.status(400).json({ erro: 'O comentário deve ter entre 5 e 2.000 caracteres.' });
    }

    const avaliacao = await Avaliacao.create({
      empresaId: empresa.id,
      autor,
      nota,
      comentario,
      status: 'pendente'
    });
    res.status(201).json({ mensagem: 'Avaliação enviada para análise.', dados: { id: avaliacao.id, status: avaliacao.status } });
  } catch (erro) { next(erro); }
});


const bcrypt = require('bcrypt');
const { Admin } = require('../models');

// Endpoints JSON consumidos pelo painel administrativo React.
router.get('/auth/me', (req, res) => {
  const usuario = req.session.usuario;
  if (!usuario || usuario.papel !== 'admin') {
    return res.status(200).json({ autenticado: false });
  }
  res.json({ autenticado: true, usuario: { id: usuario.id, nome: usuario.nome, email: usuario.email } });
});

router.post('/auth/login', async (req, res, next) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const senha = String(req.body.senha || '');
    if (!email || !senha) return res.status(400).json({ erro: 'Informe e-mail e senha.' });
    const admin = await Admin.findOne({ where: { email } });
    if (!admin) return res.status(401).json({ erro: 'E-mail ou senha inválidos.' });

    const senhaSalva = admin.senha || '';
    let valida = /^\$2[aby]\$/.test(senhaSalva)
      ? await bcrypt.compare(senha, senhaSalva)
      : senhaSalva === senha;
    if (!valida) return res.status(401).json({ erro: 'E-mail ou senha inválidos.' });

    if (!/^\$2[aby]\$/.test(senhaSalva)) {
      admin.senha = await bcrypt.hash(senha, 12);
      await admin.save();
    }

    req.session.regenerate((erro) => {
      if (erro) return next(erro);
      req.session.usuario = { id: admin.id, nome: admin.nome, email: admin.email, papel: 'admin', tipo: admin.tipo };
      req.session.save((falha) => {
        if (falha) return next(falha);
        res.json({ usuario: { id: admin.id, nome: admin.nome, email: admin.email } });
      });
    });
  } catch (erro) { next(erro); }
});

router.post('/auth/logout', (req, res, next) => {
  req.session.destroy((erro) => {
    if (erro) return next(erro);
    res.clearCookie('novacody.sid');
    res.status(204).end();
  });
});

router.use('/admin', exigirAdmin);


router.get('/admin/empresas', async (req, res, next) => {
  try {
    const empresas = await Empresa.findAll({
      include: [{ model: Categoria, as: 'categorias', attributes: ['id', 'nome'], through: { attributes: [] }, required: false }],
      order: [['nome', 'ASC']]
    });
    res.json({ dados: empresas.map((empresa) => {
      const dado = empresa.get({ plain: true });
      return { ...dado, status: dado.status_empresa };
    }) });
  } catch (erro) { next(erro); }
});

router.post('/admin/empresas', async (req, res, next) => {
  try {
    const nome = String(req.body.nome || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const status = String(req.body.status || 'pendente');
    if (!nome || !email) return res.status(400).json({ erro: 'Nome e e-mail são obrigatórios.' });
    if (!['pendente', 'aprovada', 'rejeitada'].includes(status)) return res.status(400).json({ erro: 'Status inválido.' });
    const empresa = await Empresa.create({
      nome, email, cnpj: String(req.body.cnpj || '').trim() || null,
      telefone: req.body.telefone || null, endereco: req.body.endereco || null,
      tipo_parceria: req.body.tipo_parceria || null, status_empresa: status
    });
    res.status(201).json({ dados: { ...empresa.get({ plain: true }), status: empresa.status_empresa } });
  } catch (erro) {
    if (erro.name === 'SequelizeUniqueConstraintError') return res.status(409).json({ erro: 'Já existe uma empresa com esse CNPJ.' });
    next(erro);
  }
});

router.put('/admin/empresas/:id', async (req, res, next) => {
  try {
    const empresa = await Empresa.findByPk(req.params.id);
    if (!empresa) return res.status(404).json({ erro: 'Empresa não encontrada.' });
    const atualizacao = {};
    for (const campo of ['nome', 'cnpj', 'email', 'telefone', 'endereco', 'tipo_parceria']) {
      if (Object.hasOwn(req.body, campo)) atualizacao[campo] = req.body[campo];
    }
    if (Object.hasOwn(req.body, 'status')) {
      if (!['pendente', 'aprovada', 'rejeitada'].includes(req.body.status)) return res.status(400).json({ erro: 'Status inválido.' });
      atualizacao.status_empresa = req.body.status;
    }
    if (atualizacao.nome !== undefined) atualizacao.nome = String(atualizacao.nome).trim();
    if (atualizacao.email !== undefined) atualizacao.email = String(atualizacao.email).trim().toLowerCase();
    if (atualizacao.cnpj !== undefined) atualizacao.cnpj = String(atualizacao.cnpj || '').trim() || null;
    await empresa.update(atualizacao);
    res.json({ dados: { ...empresa.get({ plain: true }), status: empresa.status_empresa } });
  } catch (erro) {
    if (erro.name === 'SequelizeUniqueConstraintError') return res.status(409).json({ erro: 'Já existe uma empresa com esse CNPJ.' });
    next(erro);
  }
});

router.delete('/admin/empresas/:id', async (req, res, next) => {
  try {
    const empresa = await Empresa.findByPk(req.params.id);
    if (!empresa) return res.status(404).json({ erro: 'Empresa não encontrada.' });
    await empresa.destroy();
    res.status(204).end();
  } catch (erro) { next(erro); }
});

router.get('/admin/categorias', async (req, res, next) => {
  try { res.json({ dados: await Categoria.findAll({ order: [['nome', 'ASC']] }) }); }
  catch (erro) { next(erro); }
});
router.post('/admin/categorias', async (req, res, next) => {
  try {
    const categoria = await Categoria.create({ nome: String(req.body.nome || '').trim(), descricao: req.body.descricao || null });
    res.status(201).json({ dados: categoria });
  } catch (erro) { next(erro); }
});
router.put('/admin/categorias/:id', async (req, res, next) => {
  try {
    const categoria = await Categoria.findByPk(req.params.id);
    if (!categoria) return res.status(404).json({ erro: 'Categoria não encontrada.' });
    await categoria.update({ nome: String(req.body.nome || categoria.nome).trim(), descricao: req.body.descricao ?? categoria.descricao });
    res.json({ dados: categoria });
  } catch (erro) { next(erro); }
});
router.delete('/admin/categorias/:id', async (req, res, next) => {
  try {
    const categoria = await Categoria.findByPk(req.params.id);
    if (!categoria) return res.status(404).json({ erro: 'Categoria não encontrada.' });
    await categoria.destroy();
    res.status(204).end();
  } catch (erro) { next(erro); }
});

router.get('/admin/avaliacoes', async (req, res, next) => {
  try {
    const avaliacoes = await Avaliacao.findAll({ include: [{ model: Empresa, as: 'empresa', attributes: ['id', 'nome'] }], order: [['createdAt', 'DESC']] });
    res.json({ dados: avaliacoes });
  } catch (erro) { next(erro); }
});
router.post('/admin/avaliacoes', async (req, res, next) => {
  try {
    const empresa = await Empresa.findByPk(req.body.empresaId);
    const autor = String(req.body.autor || '').trim();
    const nota = Number(req.body.nota);
    const comentario = String(req.body.comentario || '').trim();
    if (!empresa) return res.status(400).json({ erro: 'Empresa inválida.' });
    if (autor.length < 2 || autor.length > 120) return res.status(400).json({ erro: 'O autor deve ter entre 2 e 120 caracteres.' });
    if (!Number.isInteger(nota) || nota < 1 || nota > 5) return res.status(400).json({ erro: 'A nota deve ser um número inteiro de 1 a 5.' });
    if (comentario.length < 5 || comentario.length > 2000) return res.status(400).json({ erro: 'O comentário deve ter entre 5 e 2.000 caracteres.' });
    const avaliacao = await Avaliacao.create({ empresaId: empresa.id, autor, nota, comentario, status: 'pendente' });
    res.status(201).json({ dados: avaliacao });
  } catch (erro) { next(erro); }
});
router.put('/admin/avaliacoes/:id', async (req, res, next) => {
  try {
    const avaliacao = await Avaliacao.findByPk(req.params.id);
    if (!avaliacao) return res.status(404).json({ erro: 'Avaliação não encontrada.' });
    const status = req.body.status ?? avaliacao.status;
    const autor = String(req.body.autor ?? avaliacao.autor).trim();
    const nota = req.body.nota == null ? avaliacao.nota : Number(req.body.nota);
    const comentario = String(req.body.comentario ?? avaliacao.comentario).trim();
    if (!['pendente', 'aprovada', 'rejeitada'].includes(status)) return res.status(400).json({ erro: 'Status de avaliação inválido.' });
    if (autor.length < 2 || autor.length > 120) return res.status(400).json({ erro: 'O autor deve ter entre 2 e 120 caracteres.' });
    if (!Number.isInteger(nota) || nota < 1 || nota > 5) return res.status(400).json({ erro: 'A nota deve ser um número inteiro de 1 a 5.' });
    if (comentario.length < 5 || comentario.length > 2000) return res.status(400).json({ erro: 'O comentário deve ter entre 5 e 2.000 caracteres.' });
    await avaliacao.update({ autor, nota, comentario, status });
    res.json({ dados: avaliacao });
  } catch (erro) { next(erro); }
});
router.delete('/admin/avaliacoes/:id', async (req, res, next) => {
  try {
    const avaliacao = await Avaliacao.findByPk(req.params.id);
    if (!avaliacao) return res.status(404).json({ erro: 'Avaliação não encontrada.' });
    await avaliacao.destroy();
    res.status(204).end();
  } catch (erro) { next(erro); }
});

router.get('/admin/perfis', async (req, res, next) => {
  try {
    res.json({ dados: await PerfilEmpresa.findAll({ include: [{ model: Empresa, as: 'empresa', attributes: ['id', 'nome'] }] }) });
  } catch (erro) { next(erro); }
});
router.post('/admin/perfis', async (req, res, next) => {
  try {
    const empresa = await Empresa.findByPk(req.body.empresaId);
    const descricao = String(req.body.descricao || '').trim();
    const logotipo = String(req.body.logotipo || '').trim();
    const horario_funcionamento = String(req.body.horario_funcionamento || '').trim();
    if (!empresa) return res.status(400).json({ erro: 'Empresa inválida.' });
    if (descricao.length > 5000 || logotipo.length > 255 || horario_funcionamento.length > 160) {
      return res.status(400).json({ erro: 'Confira os limites dos campos do perfil.' });
    }
    if (logotipo && !/^https?:\/\//i.test(logotipo)) return res.status(400).json({ erro: 'O logotipo deve ser uma URL HTTP ou HTTPS.' });
    const [perfil, criado] = await PerfilEmpresa.findOrCreate({
      where: { empresaId: empresa.id },
      defaults: { descricao: descricao || null, logotipo: logotipo || null, horario_funcionamento: horario_funcionamento || null }
    });
    if (!criado) return res.status(409).json({ erro: 'A empresa já possui um perfil.' });
    res.status(201).json({ dados: perfil });
  } catch (erro) { next(erro); }
});
router.put('/admin/perfis/:id', async (req, res, next) => {
  try {
    const perfil = await PerfilEmpresa.findByPk(req.params.id);
    if (!perfil) return res.status(404).json({ erro: 'Perfil não encontrado.' });
    const descricao = String(req.body.descricao ?? perfil.descricao ?? '').trim();
    const logotipo = String(req.body.logotipo ?? perfil.logotipo ?? '').trim();
    const horario_funcionamento = String(req.body.horario_funcionamento ?? perfil.horario_funcionamento ?? '').trim();
    if (descricao.length > 5000 || logotipo.length > 255 || horario_funcionamento.length > 160) {
      return res.status(400).json({ erro: 'Confira os limites dos campos do perfil.' });
    }
    if (logotipo && !/^https?:\/\//i.test(logotipo)) return res.status(400).json({ erro: 'O logotipo deve ser uma URL HTTP ou HTTPS.' });
    await perfil.update({ descricao: descricao || null, logotipo: logotipo || null, horario_funcionamento: horario_funcionamento || null });
    res.json({ dados: perfil });
  } catch (erro) { next(erro); }
});
router.delete('/admin/perfis/:id', async (req, res, next) => {
  try {
    const perfil = await PerfilEmpresa.findByPk(req.params.id);
    if (!perfil) return res.status(404).json({ erro: 'Perfil não encontrado.' });
    await perfil.destroy();
    res.status(204).end();
  } catch (erro) { next(erro); }
});

router.post('/admin/empresa-categorias', async (req, res, next) => {
  try {
    const empresa = await Empresa.findByPk(req.body.empresaId);
    const categoria = await Categoria.findByPk(req.body.categoriaId);
    if (!empresa || !categoria) return res.status(400).json({ erro: 'Empresa ou categoria inválida.' });
    const [vinculo, criado] = await EmpresaCategoria.findOrCreate({
      where: { empresaId: empresa.id, categoriaId: categoria.id }
    });
    if (!criado) return res.status(409).json({ erro: 'Esse vínculo já existe.' });
    res.status(201).json({ dados: vinculo });
  } catch (erro) { next(erro); }
});
router.delete('/admin/empresa-categorias', async (req, res, next) => {
  try {
    const removidos = await EmpresaCategoria.destroy({ where: { empresaId: req.body.empresaId, categoriaId: req.body.categoriaId } });
    if (!removidos) return res.status(404).json({ erro: 'Vínculo não encontrado.' });
    res.status(204).end();
  } catch (erro) { next(erro); }
});

module.exports = router;
