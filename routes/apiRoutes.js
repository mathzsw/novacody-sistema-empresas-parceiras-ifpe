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

router.use('/admin', exigirAdmin);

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
    if (!empresa) return res.status(400).json({ erro: 'Empresa inválida.' });
    const avaliacao = await Avaliacao.create({
      empresaId: empresa.id,
      autor: String(req.body.autor || '').trim(),
      nota: Number(req.body.nota),
      comentario: String(req.body.comentario || '').trim(),
      status: 'pendente'
    });
    res.status(201).json({ dados: avaliacao });
  } catch (erro) { next(erro); }
});
router.put('/admin/avaliacoes/:id', async (req, res, next) => {
  try {
    const avaliacao = await Avaliacao.findByPk(req.params.id);
    if (!avaliacao) return res.status(404).json({ erro: 'Avaliação não encontrada.' });
    const status = req.body.status ?? avaliacao.status;
    if (!['pendente', 'aprovada', 'rejeitada'].includes(status)) {
      return res.status(400).json({ erro: 'Status de avaliação inválido.' });
    }
    await avaliacao.update({
      autor: req.body.autor ?? avaliacao.autor,
      nota: req.body.nota == null ? avaliacao.nota : Number(req.body.nota),
      comentario: req.body.comentario ?? avaliacao.comentario,
      status
    });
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
    if (!empresa) return res.status(400).json({ erro: 'Empresa inválida.' });
    const [perfil, criado] = await PerfilEmpresa.findOrCreate({
      where: { empresaId: empresa.id },
      defaults: { descricao: req.body.descricao || null, logotipo: req.body.logotipo || null, horario_funcionamento: req.body.horario_funcionamento || null }
    });
    if (!criado) return res.status(409).json({ erro: 'A empresa já possui um perfil.' });
    res.status(201).json({ dados: perfil });
  } catch (erro) { next(erro); }
});
router.put('/admin/perfis/:id', async (req, res, next) => {
  try {
    const perfil = await PerfilEmpresa.findByPk(req.params.id);
    if (!perfil) return res.status(404).json({ erro: 'Perfil não encontrado.' });
    await perfil.update({
      descricao: req.body.descricao ?? perfil.descricao,
      logotipo: req.body.logotipo ?? perfil.logotipo,
      horario_funcionamento: req.body.horario_funcionamento ?? perfil.horario_funcionamento
    });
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



const bcrypt = require('bcrypt');
const { Admin } = require('../models');


router.get('/auth/me', (req, res) => {
  if (req.session && req.session.usuario && req.session.usuario.tipo === 'admin') {
    return res.json({ autenticado: true, usuario: req.session.usuario });
  }
  return res.json({ autenticado: false });
});


router.post('/auth/login', async (req, res, next) => {
  try {
  const email = String(req.body.email || '').trim().toLowerCase();
const senha = String(req.body.senha || '');

const admin = await Admin.findOne({ where: { email } });
const hashSalvo = admin ? (admin.senha_hash || admin.senhaHash || admin.senha) : null;

if (!admin || !hashSalvo || !(await bcrypt.compare(senha, hashSalvo))) {
  return res.status(401).json({ erro: 'E-mail ou senha inválidos.' });
}

req.session.usuario = { id: admin.id, nome: admin.nome, email: admin.email, tipo: 'admin' };
return res.json({ autenticado: true, usuario: req.session.usuario });
  } catch (erro) { next(erro); }
});


router.post('/auth/logout', (req, res) => {
  req.session.destroy(() => {
    res.clearCookie('novacody.sid');
    res.json({ ok: true });
  });
});


router.get('/admin/empresas', exigirAdmin, async (req, res, next) => {
  try {
    const empresas = await Empresa.findAll({
      include: [{ model: Categoria, as: 'categorias', attributes: ['id', 'nome'] }],
      order: [['createdAt', 'DESC']]
    });
    res.json({ dados: empresas });
  } catch (err) {
    next(err);
  }
});


router.post('/admin/empresas', exigirAdmin, async (req, res, next) => {
  try {
    const { nome, cnpj, email, telefone, endereco, tipo_parceria, status } = req.body;
    if (!nome || !email) {
      return res.status(400).json({ erro: 'Nome e e-mail são obrigatórios.' });
    }
    const empresa = await Empresa.create({
      nome: String(nome).trim(),
      cnpj: cnpj ? String(cnpj).trim() : null,
      email: String(email).trim(),
      telefone: telefone ? String(telefone).trim() : null,
      endereco: endereco ? String(endereco).trim() : null,
      tipo_parceria: tipo_parceria || 'Estágio',
      status: status || 'aprovada'
    });
    res.status(201).json({ dados: empresa });
  } catch (err) {
    next(err);
  }
});


router.put('/admin/empresas/:id', exigirAdmin, async (req, res, next) => {
  try {
    const empresa = await Empresa.findByPk(req.params.id);
    if (!empresa) return res.status(404).json({ erro: 'Empresa não encontrada.' });

    const { nome, cnpj, email, telefone, endereco, tipo_parceria, status } = req.body;
    await empresa.update({
      nome: nome ?? empresa.nome,
      cnpj: cnpj ?? empresa.cnpj,
      email: email ?? empresa.email,
      telefone: telefone ?? empresa.telefone,
      endereco: endereco ?? empresa.endereco,
      tipo_parceria: tipo_parceria ?? empresa.tipo_parceria,
      status: status ?? empresa.status
    });
    res.json({ dados: empresa });
  } catch (err) {
    next(err);
  }
});


router.delete('/admin/empresas/:id', exigirAdmin, async (req, res, next) => {
  try {
    const empresa = await Empresa.findByPk(req.params.id);
    if (!empresa) return res.status(404).json({ erro: 'Empresa não encontrada.' });
    await empresa.destroy();
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

module.exports = router;
