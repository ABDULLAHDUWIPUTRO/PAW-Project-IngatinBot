const config = require('../config/config');

function renderHome(req, res) {
  res.render('index', { appName: config.appName });
}

// Halaman uji HTML escaping (Week 12)
function renderUjiEscape(req, res) {
  const input = typeof req.query.input === 'string' ? req.query.input : '';
  res.render('uji-escape', { input });
}

module.exports = { renderHome, renderUjiEscape };