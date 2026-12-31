import { afterAll, expect, it, vi } from 'vitest';
import request from 'supertest';
import { testDatabase } from './database.js';

const origin = 'https://campus-care-hub.vercel.app';
const previous = 'https://room-bot-service.vercel.app';
const url = new URL(testDatabase());
url.searchParams.set('sslmode', 'require');
vi.stubEnv('NODE_ENV', 'test');
vi.stubEnv('RENDER', 'true');
vi.stubEnv('DATABASE_URL', url.href);
vi.stubEnv('CLIENT_URL', previous);
vi.stubEnv('JWT_SECRET', 'isolated-test-only-placeholder-not-for-deployment');

const { app } = await import('../src/app.js');
const { prisma } = await import('../src/config/prisma.js');

afterAll(async () => {
  vi.unstubAllEnvs();
  await prisma.$disconnect();
});

it('allows CampusCare login preflight even with a stale Render CLIENT_URL', async () => {
  const response = await request(app).options('/api/v1/auth/login')
    .set('Origin', origin)
    .set('Access-Control-Request-Method', 'POST')
    .set('Access-Control-Request-Headers', 'authorization,content-type')
    .expect(204);
  expect(response.headers['access-control-allow-origin']).toBe(origin);
  expect(response.headers['access-control-allow-methods']).toContain('POST');
  expect(response.headers['access-control-allow-headers']).toMatch(/authorization/i);
  expect(response.headers['access-control-allow-headers']).toMatch(/content-type/i);
});

it('allows responses to the new frontend', async () => {
  await request(app).get('/api/v1/health').set('Origin', origin)
    .expect('Access-Control-Allow-Origin', origin).expect(200);
});

it.each([previous, 'http://localhost:5173', 'https://another-app.vercel.app'])
  ('does not trust %s on Render', async other => {
    const response = await request(app).options('/api/v1/auth/login')
      .set('Origin', other).set('Access-Control-Request-Method', 'POST').expect(403);
    expect(response.headers['access-control-allow-origin']).toBeUndefined();
  });
