const { Op } = require('sequelize');
const bcrypt = require('bcrypt');
const sequelize = require('../config/bd');
const { Empresa, Usuario, Categoria } = require('../models');

async function listarPublicas(req, res, next) {
  try {
    const busca = String(req.query.busca || '').trim();
    const tipo = String(req.query.tipo || '').trim();
    const categoriaParam = String(req.query.categoria || '').trim();
    const categoriaId = /^\\d+$/.test(categoriaParam) && Number.isSafeInteger(Number(categoriaParam)) && Number(categoriaParam) > 0
      ? Number(categoriaParam)
      : null;
    const where = { status_empresa: 'aprovada' };
    if (busca) {
      where[Op.or] = ['nome', 'cnpj', 'email', 'contato'].map((campo) => ({
        [campo]: { [Op.like]: '%' + busca + '%' }
      }));
    }
    if (tipo) where.tipo_parceria = tipo;

    const consulta = {
      where,
      order: [['nome', 'ASC']]
    };
    if (categoriaId) {
      consulta.include = [{
        model: Categoria,
        as: 'categorias',
        attributes: [],
        through: { attributes: [] },
        where: { id: categoriaId },
        required: true
      }];
    }

    const [empresas, categorias] = await Promise.all([
      Empresa.findAll(consulta),
      Categoria.findAll({ order: [['nome', 'ASC']] })
    ]);
    res.render('index', {
      empresas,
      busca,
      tipo,
      categoria: categoriaId ? String(categoriaId) : '',
      categorias: categorias.map((item) => ({
        ...item.get({ plain: true }),
        selecionada: categoriaId === Number(item.id)
      }))
    });
  } catch (erro) { next(erro); }
}

function formularioCadastro(req, res) { res.render('cadastroempresa'); }

async function solicitarCadastro(req, res, next) {
  try {
    const nome = String(req.body.representante_nome || '').trim();
    const email = String(req.body.representante_email || '').trim().toLowerCase();
    const senha = String(req.body.representante_senha || '');
    const confirmacao = String(req.body.representante_confirmacao || '');

    if (!nome || !email || senha.length < 8 || senha !== confirmacao) {
      return res.status(400).render('cadastroempresa', {
        erro: 'Confira os dados do representante. A senha deve ter pelo menos 8 caracteres e as senhas precisam coincidir.'
      });
    }

    const existente = await Usuario.findOne({ where: { email } });
    if (existente) {
      return res.status(400).render('cadastroempresa', {
        erro: 'Este e-mail já está cadastrado como representante.'
      });
    }

    const senhaHash = await bcrypt.hash(senha, 12);
    await sequelize.transaction(async (transaction) => {
      const empresa = await Empresa.create(
        { ...dadosEmpresa(req.body), status_empresa: 'pendente' },
        { transaction }
      );
      await Usuario.create({
        nome, email, senha: senhaHash, empresaId: empresa.id, ativo: false
      }, { transaction });
    });
    res.render('cadastroconcluido');
  } catch (erro) { next(erro); }
}

async function listarAdmin(req, res, next) {
  try {
    const pendentes = await Empresa.findAll({ where: { status_empresa: 'pendente' }, order: [['nome', 'ASC']] });
    res.render('area-admin/pendentes', { pendentes });
  } catch (erro) { next(erro); }
}

async function listarAprovadas(req, res, next) {
  try {
    const aprovadas = await Empresa.findAll({ where: { status_empresa: 'aprovada' }, order: [['nome', 'ASC']] });
    res.render('area-admin/aprovadas', { aprovadas });
  } catch (erro) { next(erro); }
}

async function formularioAdmin(req, res, next) {
  try {
    res.render('cadastroempresaadmin', { categorias: await listarCategoriasFormulario() });
  } catch (erro) { next(erro); }
}

async function criarPeloAdmin(req, res, next) {
  try {
    const idsCategoria = lerIdsCategoria(req.body.categorias);
    const categoriasFormulario = await listarCategoriasFormulario(idsCategoria || []);
    if (idsCategoria === null) {
      return res.status(400).render('cadastroempresaadmin', {
        categorias: categoriasFormulario,
        erro: 'Selecione categorias válidas.'
      });
    }
    const categoriasSelecionadas = await Categoria.findAll({ where: { id: { [Op.in]: idsCategoria } } });
    if (categoriasSelecionadas.length !== idsCategoria.length) {
      return res.status(400).render('cadastroempresaadmin', {
        categorias: categoriasFormulario,
        erro: 'Uma das categorias selecionadas não existe mais. Atualize a página e tente novamente.'
      });
    }

    const representante = dadosRepresentante(req.body);
    const informouRepresentante = Boolean(representante.nome || representante.email || representante.senha);
    if (informouRepresentante && (!representante.nome || !representante.email || representante.senha.length < 8)) {
      return res.status(400).render('cadastroempresaadmin', {
        categorias: categoriasFormulario,
        erro: 'Para cadastrar o representante, informe nome, e-mail e senha com pelo menos 8 caracteres.'
      });
    }
    if (informouRepresentante && await Usuario.findOne({ where: { email: representante.email } })) {
      return res.status(400).render('cadastroempresaadmin', {
        categorias: categoriasFormulario,
        erro: 'Este e-mail já está cadastrado como representante.'
      });
    }

    await sequelize.transaction(async (transaction) => {
      const empresa = await Empresa.create({ ...dadosEmpresa(req.body), status_empresa: 'aprovada' }, { transaction });
      if (categoriasSelecionadas.length) {
        await empresa.setCategorias(categoriasSelecionadas, { transaction });
      }
      if (informouRepresentante) {
        await Usuario.create({
          nome: representante.nome,
          email: representante.email,
          senha: await bcrypt.hash(representante.senha, 12),
          empresaId: empresa.id,
          ativo: true
        }, { transaction });
      }
    });
    res.redirect('/area-admin/aprovadas');
  } catch (erro) { next(erro); }
}

async function formularioEdicao(req, res, next) {
  try {
    const empresa = await Empresa.findByPk(req.params.id);
    if (!empresa) return res.status(404).render('erros/404');

    const representante = await Usuario.findOne({
      where: { empresaId: empresa.id },
      attributes: ['id', 'nome', 'email', 'ativo']
    });
    const categoriasAtuais = await empresa.getCategorias({ attributes: ['id'] });
    return res.render('editarempresa', {
      empresa: empresa.get({ plain: true }),
      representante: representante ? representante.get({ plain: true }) : null,
      categorias: await listarCategoriasFormulario(categoriasAtuais.map((categoria) => categoria.id))
    });
  } catch (erro) { next(erro); }
}

async function atualizar(req, res, next) {
  try {
    const empresa = await Empresa.findByPk(req.params.id);
    if (!empresa) return res.status(404).render('erros/404');

    const idsCategoria = lerIdsCategoria(req.body.categorias);
    const categoriasFormulario = await listarCategoriasFormulario(idsCategoria || []);
    const representante = dadosRepresentante(req.body);
    const atual = await Usuario.findOne({
      where: { empresaId: empresa.id },
      attributes: ['id', 'nome', 'email', 'ativo']
    });

    const dadosEdicao = {
      empresa: empresa.get({ plain: true }),
      representante: atual ? atual.get({ plain: true }) : null,
      categorias: categoriasFormulario
    };

    if (idsCategoria === null) {
      return res.status(400).render('editarempresa', {
        ...dadosEdicao,
        erro: 'Selecione categorias válidas.'
      });
    }
    const categoriasSelecionadas = await Categoria.findAll({ where: { id: { [Op.in]: idsCategoria } } });
    if (categoriasSelecionadas.length !== idsCategoria.length) {
      return res.status(400).render('editarempresa', {
        ...dadosEdicao,
        erro: 'Uma das categorias selecionadas não existe mais. Atualize a página e tente novamente.'
      });
    }

    const informouRepresentante = Boolean(representante.nome || representante.email || representante.senha);
    if (informouRepresentante) {
      if (!representante.nome || !representante.email || (!atual && representante.senha.length < 8) || (representante.senha && representante.senha.length < 8)) {
        return res.status(400).render('editarempresa', {
          ...dadosEdicao,
          erro: 'Informe nome e e-mail do representante. Para novo acesso, a senha deve ter pelo menos 8 caracteres.'
        });
      }

      const duplicado = await Usuario.findOne({
        where: {
          email: representante.email,
          ...(atual ? { id: { [Op.ne]: atual.id } } : {})
        }
      });
      if (duplicado) {
        return res.status(400).render('editarempresa', {
          ...dadosEdicao,
          erro: 'Este e-mail já está sendo utilizado por outro representante.'
        });
      }
    }

    await sequelize.transaction(async (transaction) => {
      await empresa.update(dadosEmpresa(req.body), { transaction });
      await empresa.setCategorias(categoriasSelecionadas, { transaction });
      if (informouRepresentante) {
        const dados = { nome: representante.nome, email: representante.email };
        if (representante.senha) dados.senha = await bcrypt.hash(representante.senha, 12);
        if (atual) {
          await atual.update(dados, { transaction });
        } else {
          await Usuario.create({
            ...dados,
            senha: await bcrypt.hash(representante.senha, 12),
            empresaId: empresa.id,
            ativo: empresa.status_empresa === 'aprovada'
          }, { transaction });
        }
      }
    });

    res.redirect(empresa.status_empresa === 'pendente' ? '/area-admin/pendentes' : '/area-admin/aprovadas');
  } catch (erro) { next(erro); }
}

async function aprovar(req, res, next) {
  try {
    const empresa = await Empresa.findByPk(req.params.id);
    if (!empresa) return res.status(404).render('erros/404');
    await sequelize.transaction(async (transaction) => {
      await empresa.update({ status_empresa: 'aprovada' }, { transaction });
      await Usuario.update({ ativo: true }, { where: { empresaId: empresa.id }, transaction });
    });
    res.redirect('/area-admin/pendentes');
  } catch (erro) { next(erro); }
}

async function excluir(req, res, next) {
  try {
    const empresa = await Empresa.findByPk(req.params.id);
    if (!empresa) return res.status(404).render('erros/404');
    const destino = empresa.status_empresa === 'pendente' ? '/area-admin/pendentes' : '/area-admin/aprovadas';
    await empresa.destroy();
    res.redirect(destino);
  } catch (erro) { next(erro); }
}

function lerIdsCategoria(valor) {
  if (valor == null || valor === '') return [];
  const valores = Array.isArray(valor) ? valor : [valor];
  const ids = valores.map((item) => {
    const texto = String(item);
    return /^\d+$/.test(texto) ? Number(texto) : NaN;
  });
  if (ids.some((id) => !Number.isSafeInteger(id) || id <= 0)) return null;
  return [...new Set(ids)];
}

async function listarCategoriasFormulario(idsSelecionados = []) {
  const selecionados = new Set(idsSelecionados.map(Number));
  const categorias = await Categoria.findAll({ order: [['nome', 'ASC']] });
  return categorias.map((categoria) => ({
    ...categoria.get({ plain: true }),
    selecionada: selecionados.has(Number(categoria.id))
  }));
}

function dadosRepresentante(body) {
  return {
    nome: String(body.representante_nome || '').trim(),
    email: String(body.representante_email || '').trim().toLowerCase(),
    senha: String(body.representante_senha || '')
  };
}

function dadosEmpresa(body) {
  return {
    nome: String(body.nome || '').trim(),
    cnpj: String(body.cnpj || '').trim() || null,
    email: String(body.email || '').trim().toLowerCase() || null,
    telefone: body.telefone || null,
    contato: body.contato || null,
    endereco: body.endereco || null,
    tipo_parceria: body.tipo_parceria || null,
    website: body.website || null,
    quantidade_vagas: body.quantidade_vagas === '' || body.quantidade_vagas == null ? null : Number(body.quantidade_vagas),
    descricao_vagas: body.descricao_vagas || null,
    aceita_estagiario: body.aceita_estagiario === 'on' || body.aceita_estagiario === true,
    observacoes: body.observacoes || null
  };
}

module.exports = { listarPublicas, formularioCadastro, solicitarCadastro, listarAdmin, listarAprovadas, formularioAdmin, criarPeloAdmin, formularioEdicao, atualizar, aprovar, excluir };
