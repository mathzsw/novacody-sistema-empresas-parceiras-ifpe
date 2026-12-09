const { Categoria, EmpresaCategoria } = require('../models');

async function listar(req, res, next) {
  try {
    const categorias = await Categoria.findAll({ order: [['nome', 'ASC']] });
    res.render('area-admin/categorias', {
      categorias,
      erro: req.query.erro || '',
      mensagem: req.query.mensagem || ''
    });
  } catch (erro) {
    next(erro);
  }
}

function voltarComErro(res, mensagem) {
  return res.redirect('/area-admin/categorias?erro=' + encodeURIComponent(mensagem));
}

async function criar(req, res, next) {
  const nome = String(req.body.nome || '').trim();
  if (!nome) return voltarComErro(res, 'Informe o nome da categoria.');
  if (nome.length > 80) return voltarComErro(res, 'O nome deve ter no máximo 80 caracteres.');

  try {
    await Categoria.create({ nome });
    res.redirect('/area-admin/categorias?mensagem=' + encodeURIComponent('Categoria cadastrada com sucesso.'));
  } catch (erro) {
    if (erro.name === 'SequelizeUniqueConstraintError') {
      return voltarComErro(res, 'Já existe uma categoria com esse nome.');
    }
    next(erro);
  }
}

async function atualizar(req, res, next) {
  const nome = String(req.body.nome || '').trim();
  if (!nome) return voltarComErro(res, 'Informe o nome da categoria.');
  if (nome.length > 80) return voltarComErro(res, 'O nome deve ter no máximo 80 caracteres.');

  try {
    const categoria = await Categoria.findByPk(req.params.id);
    if (!categoria) return res.status(404).render('erros/404');
    await categoria.update({ nome });
    res.redirect('/area-admin/categorias?mensagem=' + encodeURIComponent('Categoria atualizada com sucesso.'));
  } catch (erro) {
    if (erro.name === 'SequelizeUniqueConstraintError') {
      return voltarComErro(res, 'Já existe outra categoria com esse nome.');
    }
    next(erro);
  }
}

async function excluir(req, res, next) {
  try {
    const categoria = await Categoria.findByPk(req.params.id);
    if (!categoria) return res.status(404).render('erros/404');

    const vinculadas = await EmpresaCategoria.count({ where: { categoriaId: categoria.id } });
    if (vinculadas > 0) {
      return voltarComErro(res, 'Esta categoria está vinculada a uma ou mais empresas e não pode ser excluída.');
    }

    await categoria.destroy();
    res.redirect('/area-admin/categorias?mensagem=' + encodeURIComponent('Categoria excluída com sucesso.'));
  } catch (erro) {
    next(erro);
  }
}

module.exports = { listar, criar, atualizar, excluir };
