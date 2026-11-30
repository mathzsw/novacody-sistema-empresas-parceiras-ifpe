const { Avaliacao, Empresa } = require('../models');

async function listar(req, res, next) {
  try {
    const avaliacoes = await Avaliacao.findAll({
      include: [{ model: Empresa, as: 'empresa', attributes: ['id', 'nome'] }],
      order: [['createdAt', 'DESC']]
    });
    res.render('area-admin/avaliacoes', { avaliacoes });
  } catch (erro) { next(erro); }
}

async function atualizarStatus(req, res, next) {
  try {
    const status = String(req.body.status || '');
    if (!['pendente', 'aprovada', 'rejeitada'].includes(status)) {
      return res.redirect('/avaliacoes?mensagem=Status+inválido');
    }
    const avaliacao = await Avaliacao.findByPk(req.params.id);
    if (!avaliacao) return res.status(404).render('erros/404');
    await avaliacao.update({ status });
    res.redirect('/avaliacoes?mensagem=Avaliação+atualizada');
  } catch (erro) { next(erro); }
}

async function excluir(req, res, next) {
  try {
    const avaliacao = await Avaliacao.findByPk(req.params.id);
    if (!avaliacao) return res.status(404).render('erros/404');
    await avaliacao.destroy();
    res.redirect('/avaliacoes?mensagem=Avaliação+excluída');
  } catch (erro) { next(erro); }
}

module.exports = { listar, atualizarStatus, excluir };
