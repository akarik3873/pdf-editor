const request = require('supertest');
const { createApp } = require('../../app');

// Mock supabase before requiring routes
jest.mock('../../supabase');
jest.mock('../../middleware/auth', () => ({
  requireAuth: (req, _res, next) => {
    req.user = { id: 'user-123', email: 'test@example.com' };
    req.accessToken = 'test-token';
    next();
  },
}));

const { getAdminClient, getUserClient } = require('../../supabase');

let app;

// Helpers to build chainable Supabase mocks
function mockChain(overrides = {}) {
  const chain = {
    select: jest.fn().mockReturnThis(),
    insert: jest.fn().mockReturnThis(),
    update: jest.fn().mockReturnThis(),
    delete: jest.fn().mockReturnThis(),
    eq: jest.fn().mockReturnThis(),
    order: jest.fn().mockReturnThis(),
    single: jest.fn().mockResolvedValue({ data: null, error: null }),
    ...overrides,
  };
  return chain;
}

function mockUserClient(fromChain) {
  getUserClient.mockReturnValue({
    from: jest.fn().mockReturnValue(fromChain),
  });
}

function mockAdminClient({ storageReturn, fromChain } = {}) {
  const storage = {
    from: jest.fn().mockReturnValue({
      upload: jest.fn().mockResolvedValue(storageReturn || { error: null }),
      remove: jest.fn().mockResolvedValue({ error: null }),
      createSignedUrl: jest.fn().mockResolvedValue({
        data: { signedUrl: 'https://example.com/signed' },
        error: null,
      }),
    }),
  };
  const admin = { storage, from: fromChain ? jest.fn().mockReturnValue(fromChain) : jest.fn() };
  getAdminClient.mockReturnValue(admin);
  return admin;
}

beforeAll(() => {
  process.env.NODE_ENV = 'test';
  app = createApp();
});

beforeEach(() => {
  jest.clearAllMocks();
});

// ─── GET /api/documents ──────────────────────────────────────────
describe('GET /api/documents', () => {
  it('returns a list of documents', async () => {
    const docs = [{ id: 'd1', title: 'Test.pdf' }];
    const chain = mockChain({
      order: jest.fn().mockResolvedValue({ data: docs, error: null }),
    });
    mockUserClient(chain);

    const res = await request(app).get('/api/documents');

    expect(res.status).toBe(200);
    expect(res.body.documents).toEqual(docs);
  });

  it('returns 400 on Supabase error', async () => {
    const chain = mockChain({
      order: jest.fn().mockResolvedValue({ data: null, error: { message: 'bad query' } }),
    });
    mockUserClient(chain);

    const res = await request(app).get('/api/documents');

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('bad query');
  });
});

// ─── POST /api/documents ─────────────────────────────────────────
describe('POST /api/documents', () => {
  it('uploads a PDF and creates a document', async () => {
    const doc = { id: 'd1', title: 'Upload.pdf', storage_path: 'user-123/test.pdf' };
    mockAdminClient();
    const chain = mockChain({
      single: jest.fn().mockResolvedValue({ data: doc, error: null }),
    });
    mockUserClient(chain);

    const res = await request(app)
      .post('/api/documents')
      .attach('file', Buffer.from('fake-pdf'), 'Upload.pdf')
      .field('title', 'Upload.pdf');

    expect(res.status).toBe(201);
    expect(res.body.document).toEqual(doc);
  });

  it('returns 400 when no file is provided', async () => {
    const res = await request(app).post('/api/documents').send({});

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('No file uploaded');
  });

  it('returns 400 when storage upload fails', async () => {
    mockAdminClient({ storageReturn: { error: { message: 'Storage full' } } });

    const res = await request(app)
      .post('/api/documents')
      .attach('file', Buffer.from('fake-pdf'), 'test.pdf');

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Storage full');
  });

  it('cleans up storage when DB insert fails', async () => {
    const admin = mockAdminClient();
    const chain = mockChain({
      single: jest.fn().mockResolvedValue({ data: null, error: { message: 'DB error' } }),
    });
    mockUserClient(chain);

    const res = await request(app)
      .post('/api/documents')
      .attach('file', Buffer.from('fake-pdf'), 'test.pdf');

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('DB error');
    // Verify cleanup was attempted
    expect(admin.storage.from).toHaveBeenCalledWith('pdfs');
  });
});

// ─── GET /api/documents/:id ──────────────────────────────────────
describe('GET /api/documents/:id', () => {
  it('returns document with signed URL', async () => {
    const doc = { id: 'd1', title: 'Doc.pdf', storage_path: 'user-123/doc.pdf' };
    const chain = mockChain({
      single: jest.fn().mockResolvedValue({ data: doc, error: null }),
    });
    mockUserClient(chain);
    mockAdminClient();

    const res = await request(app).get('/api/documents/d1');

    expect(res.status).toBe(200);
    expect(res.body.document).toEqual(doc);
    expect(res.body.url).toBe('https://example.com/signed');
  });

  it('returns 404 when document not found', async () => {
    const chain = mockChain({
      single: jest.fn().mockResolvedValue({ data: null, error: { message: 'Not found' } }),
    });
    mockUserClient(chain);

    const res = await request(app).get('/api/documents/nonexistent');

    expect(res.status).toBe(404);
    expect(res.body.error).toBe('Not found');
  });
});

// ─── DELETE /api/documents/:id ───────────────────────────────────
describe('DELETE /api/documents/:id', () => {
  it('deletes document row and storage file', async () => {
    const doc = { id: 'd1', storage_path: 'user-123/doc.pdf' };
    // First call: select to find doc. Second call: delete.
    const fromFn = jest.fn();
    // select call
    const selectChain = {
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      single: jest.fn().mockResolvedValue({ data: doc, error: null }),
    };
    // delete call
    const deleteChain = {
      delete: jest.fn().mockReturnThis(),
      eq: jest.fn().mockResolvedValue({ error: null }),
    };
    fromFn.mockReturnValueOnce(selectChain).mockReturnValueOnce(deleteChain);
    getUserClient.mockReturnValue({ from: fromFn });
    mockAdminClient();

    const res = await request(app).delete('/api/documents/d1');

    expect(res.status).toBe(204);
  });

  it('returns 404 when document to delete is not found', async () => {
    const chain = mockChain({
      single: jest.fn().mockResolvedValue({ data: null, error: { message: 'Not found' } }),
    });
    mockUserClient(chain);

    const res = await request(app).delete('/api/documents/nonexistent');

    expect(res.status).toBe(404);
  });
});

// ─── GET /api/documents/:id/annotations ──────────────────────────
describe('GET /api/documents/:id/annotations', () => {
  it('returns annotations for a document', async () => {
    const annotations = [{ id: 'a1', tool: 'highlight' }];
    const chain = mockChain({
      order: jest.fn().mockResolvedValue({ data: annotations, error: null }),
    });
    mockUserClient(chain);

    const res = await request(app).get('/api/documents/d1/annotations');

    expect(res.status).toBe(200);
    expect(res.body.annotations).toEqual(annotations);
  });

  it('returns 400 on error', async () => {
    const chain = mockChain({
      order: jest.fn().mockResolvedValue({ data: null, error: { message: 'query error' } }),
    });
    mockUserClient(chain);

    const res = await request(app).get('/api/documents/d1/annotations');

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('query error');
  });
});

// ─── POST /api/documents/:id/annotations ─────────────────────────
describe('POST /api/documents/:id/annotations', () => {
  it('creates an annotation', async () => {
    const annotation = { id: 'a1', page: 1, tool: 'highlight', color: '#ff0' };
    const chain = mockChain({
      single: jest.fn().mockResolvedValue({ data: annotation, error: null }),
    });
    mockUserClient(chain);

    const res = await request(app)
      .post('/api/documents/d1/annotations')
      .send({ page: 1, tool: 'highlight', color: '#ff0' });

    expect(res.status).toBe(201);
    expect(res.body.annotation).toEqual(annotation);
  });

  it('returns 400 when page or tool is missing', async () => {
    const res = await request(app)
      .post('/api/documents/d1/annotations')
      .send({ page: 1 });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('page and tool are required');
  });

  it('returns 400 on Supabase insert error', async () => {
    const chain = mockChain({
      single: jest.fn().mockResolvedValue({ data: null, error: { message: 'insert error' } }),
    });
    mockUserClient(chain);

    const res = await request(app)
      .post('/api/documents/d1/annotations')
      .send({ page: 1, tool: 'pen' });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('insert error');
  });
});
