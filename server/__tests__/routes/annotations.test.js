const request = require('supertest');
const { createApp } = require('../../app');

jest.mock('../../supabase');
jest.mock('../../middleware/auth', () => ({
  requireAuth: (req, _res, next) => {
    req.user = { id: 'user-123', email: 'test@example.com' };
    req.accessToken = 'test-token';
    next();
  },
}));

const { getUserClient } = require('../../supabase');

let app;

function mockChain(overrides = {}) {
  const chain = {
    select: jest.fn().mockReturnThis(),
    update: jest.fn().mockReturnThis(),
    delete: jest.fn().mockReturnThis(),
    eq: jest.fn().mockReturnThis(),
    single: jest.fn().mockResolvedValue({ data: null, error: null }),
    ...overrides,
  };
  return chain;
}

beforeAll(() => {
  process.env.NODE_ENV = 'test';
  app = createApp();
});

beforeEach(() => {
  jest.clearAllMocks();
});

// ─── PATCH /api/annotations/:id ──────────────────────────────────
describe('PATCH /api/annotations/:id', () => {
  it('updates an annotation', async () => {
    const updated = { id: 'a1', page: 2, tool: 'highlight', color: '#00f' };
    const chain = mockChain({
      single: jest.fn().mockResolvedValue({ data: updated, error: null }),
    });
    getUserClient.mockReturnValue({ from: jest.fn().mockReturnValue(chain) });

    const res = await request(app)
      .patch('/api/annotations/a1')
      .send({ page: 2, color: '#00f' });

    expect(res.status).toBe(200);
    expect(res.body.annotation).toEqual(updated);
  });

  it('returns 400 on Supabase update error', async () => {
    const chain = mockChain({
      single: jest.fn().mockResolvedValue({ data: null, error: { message: 'update failed' } }),
    });
    getUserClient.mockReturnValue({ from: jest.fn().mockReturnValue(chain) });

    const res = await request(app)
      .patch('/api/annotations/a1')
      .send({ tool: 'pen' });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('update failed');
  });
});

// ─── DELETE /api/annotations/:id ─────────────────────────────────
describe('DELETE /api/annotations/:id', () => {
  it('deletes an annotation', async () => {
    const chain = {
      delete: jest.fn().mockReturnThis(),
      eq: jest.fn().mockResolvedValue({ error: null }),
    };
    getUserClient.mockReturnValue({ from: jest.fn().mockReturnValue(chain) });

    const res = await request(app).delete('/api/annotations/a1');

    expect(res.status).toBe(204);
  });

  it('returns 400 on Supabase delete error', async () => {
    const chain = {
      delete: jest.fn().mockReturnThis(),
      eq: jest.fn().mockResolvedValue({ error: { message: 'delete failed' } }),
    };
    getUserClient.mockReturnValue({ from: jest.fn().mockReturnValue(chain) });

    const res = await request(app).delete('/api/annotations/a1');

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('delete failed');
  });
});
