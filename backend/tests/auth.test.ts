import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import { createTestContext, type TestContext } from './helpers/testApp';

describe('Authentication API (/api/auth)', () => {
  let ctx: TestContext;

  beforeEach(() => {
    ctx = createTestContext();
  });

  afterEach(() => {
    ctx.cleanup();
  });

  describe('POST /api/auth/register', () => {
    it('registers a new user and returns a JWT without exposing passwordHash', async () => {
      const res = await request(ctx.app).post('/api/auth/register').send({
        name: 'Alice Johnson',
        email: 'alice@example.com',
        password: 'password123'
      });

      expect(res.status).toBe(201);
      expect(res.body.token).toBeTypeOf('string');
      expect(res.body.user).toMatchObject({
        name: 'Alice Johnson',
        email: 'alice@example.com',
        role: 'user'
      });
      expect(res.body.user.id).toBeTypeOf('string');
      expect(res.body.user.passwordHash).toBeUndefined();
      expect(res.body.user.password).toBeUndefined();
    });

    it('always assigns regular user role even if role=admin is passed in payload', async () => {
      const res = await request(ctx.app).post('/api/auth/register').send({
        name: 'Sneaky User',
        email: 'sneaky@example.com',
        password: 'password123',
        role: 'admin'
      });

      expect(res.status).toBe(201);
      expect(res.body.user.role).toBe('user');
    });

    it('rejects duplicate email registration case-insensitively with 409', async () => {
      await request(ctx.app).post('/api/auth/register').send({
        name: 'Alice',
        email: 'Alice@Example.com',
        password: 'password123'
      });

      const res = await request(ctx.app).post('/api/auth/register').send({
        name: 'Alice Two',
        email: 'alice@example.com',
        password: 'password456'
      });

      expect(res.status).toBe(409);
      expect(res.body.error).toMatch(/already exists/i);
    });

    it('rejects invalid email, short password, or missing name with 400', async () => {
      const invalidEmail = await request(ctx.app).post('/api/auth/register').send({
        name: 'Bob',
        email: 'not-an-email',
        password: 'password123'
      });
      expect(invalidEmail.status).toBe(400);

      const shortPass = await request(ctx.app).post('/api/auth/register').send({
        name: 'Bob',
        email: 'bob@example.com',
        password: '123'
      });
      expect(shortPass.status).toBe(400);

      const emptyName = await request(ctx.app).post('/api/auth/register').send({
        name: '',
        email: 'bob@example.com',
        password: 'password123'
      });
      expect(emptyName.status).toBe(400);
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      await request(ctx.app).post('/api/auth/register').send({
        name: 'Charlie',
        email: 'charlie@example.com',
        password: 'secretPassword1'
      });
    });

    it('logs in an existing user with valid credentials and returns a JWT', async () => {
      const res = await request(ctx.app).post('/api/auth/login').send({
        email: 'CHARLIE@example.com',
        password: 'secretPassword1'
      });

      expect(res.status).toBe(200);
      expect(res.body.token).toBeTypeOf('string');
      expect(res.body.user).toMatchObject({
        name: 'Charlie',
        email: 'charlie@example.com',
        role: 'user'
      });
    });

    it('rejects invalid password or unknown email with 401', async () => {
      const wrongPass = await request(ctx.app).post('/api/auth/login').send({
        email: 'charlie@example.com',
        password: 'wrongPassword'
      });
      expect(wrongPass.status).toBe(401);

      const unknownEmail = await request(ctx.app).post('/api/auth/login').send({
        email: 'nobody@example.com',
        password: 'secretPassword1'
      });
      expect(unknownEmail.status).toBe(401);
    });

    it('validates login request body fields', async () => {
      const res = await request(ctx.app).post('/api/auth/login').send({
        email: 'bad-email',
        password: ''
      });
      expect(res.status).toBe(400);
    });
  });
});
