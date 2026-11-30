const { Op } = require('sequelize');
const bcrypt = require('bcrypt');
const sequelize = require('../config/bd');
const { Empresa, Usuario } = require('../models');

async function listarPublicas(req, res, next) {
  try {
    const busca = String(req.query.busca || '').trim();
    const tipo = String(req.query.tipo || '').trim();
    const where = { status_empresa: 'aprovada' };
    if (busca) {
      where[Op.or] = ['nome', 'cnpj', 'email', 'contato'].map((campo) => ({
        [campo]: { [Op.like]: '%' + busca + '%' }
      }));
    }
    if (tipo) where.tipo_parceria = tipo;
    const empresas = await Empresa.findAll({ where, order: [['nome', 'ASC']] });
    res.render('index', { empresas, busca, tipo });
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

function formularioAdmin(req, res) { res.render('cadastroempresaadmin'); }

async function criarPeloAdmin(req, res, next) {
  try {
    const representante = dadosRepresentante(req.body);
    const informouRepresentante = Boolean(representante.nome || representante.email || representante.senha);
    if (informouRepresentante && (!representante.nome || !representante.email || representante.senha.length < 8)) {
      return res.status(400).render('cadastroempresaadmin', {
        erro: 'Para cadastrar o representante, informe nome, e-mail e senha com pelo menos 8 caracteres.'
      });
    }
    if (informouRepresentante && await Usuario.findOne({ where: { email: representante.email } })) {
      return res.status(400).render('cadastroempresaadmin', { erro: 'Este e-mail já está cadastrado como representante.' });
    }

    await sequelize.transaction(async (transaction) => {
      const empresa = await Empresa.create({ ...dadosEmpresa(req.body), status_empresa: 'aprovada' }, { transaction });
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

    // Busca separadamente para não depender do include/alias da associação.
    const representante = await Usuario.findOne({
      where: { empresaId: empresa.id },
      attributes: ['id', 'nome', 'email', 'ativo']
    });

    console.log('[EDIÇÃO EMPRESA] representante encontrado:', representante ? representante.get({ plain: true }) : null);

    res.render('editarempresa', {
      empresa: empresa.get({ plain: true }),
      representante: representante ? representante.get({ plain: true }) : null
    });
  } catch (erro) { next(erro); }
}

async function atualizar(req, res, next) {
  try {
    const empresa = await Empresa.findByPk(req.params.id);
    if (!empresa) return res.status(404).render('erros/404');

    const representante = dadosRepresentante(req.body);
    const informouRepresentante = Boolean(representante.nome || representante.email || representante.senha);
    const atual = await Usuario.findOne({
      where: { empresaId: empresa.id },
      attributes: ['id', 'nome', 'email', 'ativo']
    });

    if (informouRepresentante) {
      if (!representante.nome || !representante.email || (!atual && representante.senha.length < 8) || (representante.senha && representante.senha.length < 8)) {
        return res.status(400).render('editarempresa', {
          empresa: empresa.get({ plain: true }),
          representante: atual ? atual.get({ plain: true }) : null,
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
          empresa: empresa.get({ plain: true }),
          representante: atual ? atual.get({ plain: true }) : null,
          erro: 'Este e-mail já está sendo utilizado por outro representante.'
        });
      }
    }

    await sequelize.transaction(async (transaction) => {
      await empresa.update(dadosEmpresa(req.body), { transaction });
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
