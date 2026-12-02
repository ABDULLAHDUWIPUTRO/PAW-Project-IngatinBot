import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import app from '../fixtures/app';

describe('Integration: CRUD /api/produk', () => {
  beforeEach(() => {
    // Tidak ada mock; langsung menguji endpoint /api/produk
  });

  it('GET /api/produk mengembalikan daftar produk', async () => {
    const res = await request(app).get('/api/produk');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThan(0);
    expect(res.body[0]).toHaveProperty('id');
    expect(res.body[0]).toHaveProperty('nama');
    expect(res.body[0]).toHaveProperty('kategori');
    expect(res.body[0]).toHaveProperty('harga');
  });

  it('GET /api/produk/:id 404 jika tidak ada', async () => {
    const res = await request(app).get('/api/produk/999999');
    expect(res.status).toBe(404);
  });

  it('POST /api/produk membuat produk baru', async () => {
    const input = {
      nama: 'Paket Baru Test',
      kategori: 'Umum',
      deskripsi: 'Item untuk testing',
      harga: 10000
    };
    const res = await request(app).post('/api/produk').send(input);
    expect(res.status).toBe(201);

    const createdId = res.body?.id ?? res.body?.data?.id;
    if (createdId) {
      await request(app).delete(`/api/produk/${createdId}`);
    }
  });

  it('POST menolak data invalid', async () => {
    const res = await request(app).post('/api/produk').send({ nama: '', kategori: '' });
    expect(res.status).toBe(400);
  });

  it('DELETE /api/produk/:id berhasil', async () => {
    const created = await request(app).post('/api/produk').send({
      nama: 'Paket Hapus Test',
      kategori: 'Umum',
      deskripsi: 'Akan dihapus saat test',
      harga: 5000
    });
    expect(created.status).toBe(201);

    const id = created.body?.id ?? created.body?.data?.id;
    expect(id).toBeDefined();

    const res = await request(app).delete(`/api/produk/${id}`);
    expect(res.status).toBe(200);
  });
});