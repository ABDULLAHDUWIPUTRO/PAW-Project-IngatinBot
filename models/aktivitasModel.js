// Model Aktivitas (tabel "aktivitas"). Seluruh query database ke tabel ini ada di sini.
const { DataTypes, Op } = require('sequelize');
const sequelize = require('../config/database');

const Aktivitas = sequelize.define('Aktivitas', {
  judul: { type: DataTypes.STRING(150), allowNull: false },
  tanggal: { type: DataTypes.DATEONLY, allowNull: false },
  jam: { type: DataTypes.STRING(5), allowNull: false },
  selesai: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
  pengingatMenit: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 15 },   // ingatkan N menit sebelum jadwal
  chatId: { type: DataTypes.STRING(32), allowNull: true },                            // akun Telegram tujuan pengingat
  ingatkanPada: { type: DataTypes.DATE, allowNull: true },                            // kapan pengingat dikirim
  pengingatTerkirim: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false }
}, { tableName: 'aktivitas', timestamps: false });

const getAll = () => Aktivitas.findAll({ order: [['tanggal', 'ASC'], ['jam', 'ASC']] });

const getById = (id) => Aktivitas.findByPk(id);

const create = (data) => Aktivitas.create(data);

async function update(id, data) {
  const item = await Aktivitas.findByPk(id);
  if (!item) return null;
  return item.update(data);
}

async function remove(id) {
  const item = await Aktivitas.findByPk(id);
  if (!item) return false;
  await item.destroy();
  return true;
}

// Aktivitas yang pengingatnya sudah waktunya dikirim
const ambilJatuhTempo = (sekarang) => Aktivitas.findAll({
  where: {
    selesai: false,
    pengingatTerkirim: false,
    chatId: { [Op.ne]: null },
    ingatkanPada: { [Op.lte]: sekarang }
  },
  order: [['ingatkanPada', 'ASC']]
});

const tandaiTerkirim = (id) => update(id, { pengingatTerkirim: true });

const setSelesai = (id) => update(id, { selesai: true });

// Tunda: pengingat dikirim ulang N menit dari sekarang
const tunda = (id, menit) => update(id, {
  ingatkanPada: new Date(Date.now() + menit * 60000),
  pengingatTerkirim: false
});

module.exports = { Aktivitas, getAll, getById, create, update, remove, ambilJatuhTempo, tandaiTerkirim, setSelesai, tunda };
