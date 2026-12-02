const express = require('express');
const path = require('path');
const logger = require('../../middlewares/logger');
const errorHandler = require('../../middlewares/errorHandler');
const apiRoutes = require('../../routes/apiRoutes');
const pageRoutes = require('../../routes/pageRoutes');

const app = express();
app.disable('etag');
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, '../../views'));
app.use(logger);
app.use(express.json());
app.use('/api', apiRoutes);
app.use('/', pageRoutes);
app.use((req, res) => {
  res.status(404).json({ status: 'error', message: 'Endpoint tidak ditemukan' });
});
app.use(errorHandler);

module.exports = app;