import { vi, describe, it, expect, beforeEach } from 'vitest';

// Mock supabaseClient before importing api
vi.mock('./supabaseClient', () => ({
  supabase: {
    auth: {
      getSession: vi.fn(),
    },
  },
}));

import { supabase } from './supabaseClient';
const { api } = await import('./api');

// Helper to create a mock Response
function mockResponse(body, { status = 200, ok = true } = {}) {
  return {
    ok,
    status,
    statusText: 'OK',
    json: vi.fn().mockResolvedValue(body),
  };
}

describe('api module', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    global.fetch = vi.fn();
    supabase.auth.getSession.mockResolvedValue({
      data: { session: { access_token: 'test-token' } },
    });
  });

  // ─── health ────────────────────────────────────────────────────
  it('health() calls GET /api/health', async () => {
    const body = { ok: true, service: 'pdf-editor-server' };
    global.fetch.mockResolvedValue(mockResponse(body));

    const result = await api.health();

    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/api/health'),
      expect.objectContaining({ headers: expect.objectContaining({ Authorization: 'Bearer test-token' }) })
    );
    expect(result).toEqual(body);
  });

  // ─── listDocuments ─────────────────────────────────────────────
  it('listDocuments() calls GET /api/documents', async () => {
    const body = { documents: [] };
    global.fetch.mockResolvedValue(mockResponse(body));

    const result = await api.listDocuments();

    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/api/documents'),
      expect.any(Object)
    );
    expect(result).toEqual(body);
  });

  // ─── getDocument ───────────────────────────────────────────────
  it('getDocument(id) calls GET /api/documents/:id', async () => {
    const body = { document: { id: 'd1' }, url: 'https://signed.url' };
    global.fetch.mockResolvedValue(mockResponse(body));

    const result = await api.getDocument('d1');

    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/api/documents/d1'),
      expect.any(Object)
    );
    expect(result).toEqual(body);
  });

  // ─── uploadDocument ────────────────────────────────────────────
  it('uploadDocument() sends POST with FormData', async () => {
    const body = { document: { id: 'd1' } };
    global.fetch.mockResolvedValue(mockResponse(body, { status: 201 }));

    const file = new File(['pdf-data'], 'test.pdf', { type: 'application/pdf' });
    const result = await api.uploadDocument(file, 'My PDF');

    const [url, opts] = global.fetch.mock.calls[0];
    expect(url).toContain('/api/documents');
    expect(opts.method).toBe('POST');
    expect(opts.body).toBeInstanceOf(FormData);
    // FormData should NOT have Content-Type set (browser sets boundary)
    expect(opts.headers['Content-Type']).toBeUndefined();
    expect(result).toEqual(body);
  });

  // ─── deleteDocument ────────────────────────────────────────────
  it('deleteDocument(id) calls DELETE and returns null on 204', async () => {
    global.fetch.mockResolvedValue(mockResponse(null, { status: 204 }));

    const result = await api.deleteDocument('d1');

    const [url, opts] = global.fetch.mock.calls[0];
    expect(url).toContain('/api/documents/d1');
    expect(opts.method).toBe('DELETE');
    expect(result).toBeNull();
  });

  // ─── listAnnotations ──────────────────────────────────────────
  it('listAnnotations(docId) calls GET /api/documents/:docId/annotations', async () => {
    const body = { annotations: [{ id: 'a1' }] };
    global.fetch.mockResolvedValue(mockResponse(body));

    const result = await api.listAnnotations('d1');

    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/api/documents/d1/annotations'),
      expect.any(Object)
    );
    expect(result).toEqual(body);
  });

  // ─── createAnnotation ─────────────────────────────────────────
  it('createAnnotation() sends POST with JSON body', async () => {
    const body = { annotation: { id: 'a1' } };
    global.fetch.mockResolvedValue(mockResponse(body, { status: 201 }));

    const payload = { page: 1, tool: 'highlight', color: '#ff0' };
    const result = await api.createAnnotation('d1', payload);

    const [url, opts] = global.fetch.mock.calls[0];
    expect(url).toContain('/api/documents/d1/annotations');
    expect(opts.method).toBe('POST');
    expect(opts.headers['Content-Type']).toBe('application/json');
    expect(result).toEqual(body);
  });

  // ─── updateAnnotation ─────────────────────────────────────────
  it('updateAnnotation() sends PATCH with JSON body', async () => {
    const body = { annotation: { id: 'a1', color: '#00f' } };
    global.fetch.mockResolvedValue(mockResponse(body));

    const result = await api.updateAnnotation('a1', { color: '#00f' });

    const [url, opts] = global.fetch.mock.calls[0];
    expect(url).toContain('/api/annotations/a1');
    expect(opts.method).toBe('PATCH');
    expect(opts.headers['Content-Type']).toBe('application/json');
    expect(result).toEqual(body);
  });

  // ─── deleteAnnotation ─────────────────────────────────────────
  it('deleteAnnotation() sends DELETE and returns null on 204', async () => {
    global.fetch.mockResolvedValue(mockResponse(null, { status: 204 }));

    const result = await api.deleteAnnotation('a1');

    const [url, opts] = global.fetch.mock.calls[0];
    expect(url).toContain('/api/annotations/a1');
    expect(opts.method).toBe('DELETE');
    expect(result).toBeNull();
  });

  // ─── error handling ───────────────────────────────────────────
  it('throws on non-ok response with error message from body', async () => {
    global.fetch.mockResolvedValue({
      ok: false,
      status: 404,
      statusText: 'Not Found',
      json: vi.fn().mockResolvedValue({ error: 'Document not found' }),
    });

    await expect(api.getDocument('bad-id')).rejects.toThrow('404: Document not found');
  });

  it('throws with statusText when body parse fails', async () => {
    global.fetch.mockResolvedValue({
      ok: false,
      status: 500,
      statusText: 'Internal Server Error',
      json: vi.fn().mockRejectedValue(new Error('parse error')),
    });

    await expect(api.health()).rejects.toThrow('500: Internal Server Error');
  });
});
