const express = require('express');
const { renderHome, renderUjiEscape } = require('../controllers/pageController');

const router = express.Router();

router.get('/', renderHome);

// Halaman uji keamanan (Week 12), hanya aktif di luar production
if (process.env.NODE_ENV !== 'production') {
  router.get('/uji-escape', renderUjiEscape);
}

module.exports = router;