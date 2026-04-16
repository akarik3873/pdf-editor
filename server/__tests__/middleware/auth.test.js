const { requireAuth } = require('../../middleware/auth');
const { getAdminClient } = require('../../supabase');

jest.mock('../../supabase');

describe('requireAuth middleware', () => {
  let req, res, next;

  beforeEach(() => {
    req = { headers: {} };
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
    };
    next = jest.fn();
  });

  it('returns 401 when Authorization header is missing', async () => {
    await requireAuth(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ error: 'Missing bearer token' });
    expect(next).not.toHaveBeenCalled();
  });

  it('returns 401 when Authorization header has no Bearer prefix', async () => {
    req.headers.authorization = 'Token abc123';
    await requireAuth(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ error: 'Missing bearer token' });
    expect(next).not.toHaveBeenCalled();
  });

  it('returns 401 when token is invalid', async () => {
    req.headers.authorization = 'Bearer bad-token';
    getAdminClient.mockReturnValue({
      auth: {
        getUser: jest.fn().mockResolvedValue({
          data: null,
          error: { message: 'Invalid JWT' },
        }),
      },
    });

    await requireAuth(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ error: 'Invalid or expired token' });
    expect(next).not.toHaveBeenCalled();
  });

  it('returns 401 when getUser returns no user', async () => {
    req.headers.authorization = 'Bearer some-token';
    getAdminClient.mockReturnValue({
      auth: {
        getUser: jest.fn().mockResolvedValue({
          data: { user: null },
          error: null,
        }),
      },
    });

    await requireAuth(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ error: 'Invalid or expired token' });
    expect(next).not.toHaveBeenCalled();
  });

  it('attaches user and accessToken on valid token and calls next()', async () => {
    const fakeUser = { id: 'user-123', email: 'test@example.com' };
    req.headers.authorization = 'Bearer valid-token';
    getAdminClient.mockReturnValue({
      auth: {
        getUser: jest.fn().mockResolvedValue({
          data: { user: fakeUser },
          error: null,
        }),
      },
    });

    await requireAuth(req, res, next);

    expect(req.user).toEqual(fakeUser);
    expect(req.accessToken).toBe('valid-token');
    expect(next).toHaveBeenCalled();
    expect(res.status).not.toHaveBeenCalled();
  });

  it('returns 500 when an unexpected error is thrown', async () => {
    req.headers.authorization = 'Bearer crash-token';
    getAdminClient.mockImplementation(() => {
      throw new Error('Connection refused');
    });

    await requireAuth(req, res, next);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({ error: 'Connection refused' });
    expect(next).not.toHaveBeenCalled();
  });
});
