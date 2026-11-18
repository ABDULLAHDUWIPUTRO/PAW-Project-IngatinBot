// Model akun Telegram yang sudah menekan /start di bot (tabel "telegram_user").
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const TelegramUser = sequelize.define('TelegramUser', {
  chatId: { type: DataTypes.STRING(32), allowNull: false },
  nama: { type: DataTypes.STRING(100), allowNull: false, defaultValue: '' },
  username: { type: DataTypes.STRING(100), allowNull: true }
}, {
  tableName: 'telegram_user',
  timestamps: false,
  indexes: [{ unique: true, fields: ['chatId'] }]
});

const getAll = () => TelegramUser.findAll({ order: [['id', 'ASC']] });

const getByChatId = (chatId) => TelegramUser.findOne({ where: { chatId: String(chatId) } });

async function simpan({ chatId, nama, username }) {
  const ada = await getByChatId(chatId);
  if (ada) return ada.update({ nama, username });
  return TelegramUser.create({ chatId: String(chatId), nama, username });
}

module.exports = { TelegramUser, getAll, getByChatId, simpan };
