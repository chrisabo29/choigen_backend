const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');
const { once } = require('node:events');
const { test } = require('node:test');
const { assertAuthConfig } = require('../config/auth');
const { setRefreshCookie } = require('../utils/refresh-cookie');

const frontendOrigin = 'https://choigen.example.test';

test('production auth config permits HTTPS and rejects invalid origins and shared secrets', () => {
    const jwtSecret = randomBytes(32).toString('hex');
    const hmacSecret = randomBytes(32).toString('hex');
    const env = { NODE_ENV: 'production', JWT_ACCESS_SECRET: jwtSecret, AUTH_HMAC_SECRET: hmacSecret };
    assert.doesNotThrow(() => assertAuthConfig(env));
    assert.doesNotThrow(() => assertAuthConfig({ ...env, FRONTEND_ORIGIN: frontendOrigin }));
    assert.throws(() => assertAuthConfig({ ...env, FRONTEND_ORIGIN: 'http://choigen.example.test' }), /HTTPS/);
    for (const origin of ['not a URL', `${frontendOrigin}/`, 'ftp://choigen.example.test', 'null']) {
        assert.throws(() => assertAuthConfig({ ...env, FRONTEND_ORIGIN: origin }), /exact HTTP or HTTPS origin/);
    }
    assert.throws(() => assertAuthConfig({ ...env, AUTH_HMAC_SECRET: jwtSecret }), /distinct auth secrets/);
});

test('production refresh cookie remains HttpOnly, Secure and scoped to auth', () => {
    const previous = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    try {
        const baseOptions = { httpOnly: true, secure: true, sameSite: 'lax', path: '/api/v1/auth' };
        for (const [maxAge, expected] of [[undefined, baseOptions], [1000, { ...baseOptions, maxAge: 1000 }]]) {
            setRefreshCookie({ cookie(name, value, options) {
                assert.equal(name, 'choigen_refresh');
                assert.equal(value, 'fixture');
                assert.deepEqual(options, expected);
            } }, 'fixture', maxAge);
        }
    } finally {
        if (previous === undefined) delete process.env.NODE_ENV;
        else process.env.NODE_ENV = previous;
    }
});

test('HTTP headers, trusted frontend preflight and unwanted auth origins', async t => {
    const previous = process.env.FRONTEND_ORIGIN;
    process.env.FRONTEND_ORIGIN = frontendOrigin;
    const app = require('../server');
    const server = app.listen(0, '127.0.0.1');
    t.after(async () => {
        if (previous === undefined) delete process.env.FRONTEND_ORIGIN;
        else process.env.FRONTEND_ORIGIN = previous;
        await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
    });
    await once(server, 'listening');
    const base = `http://127.0.0.1:${server.address().port}/api/v1`;

    const health = await fetch(`${base}/health`, { headers: { Origin: frontendOrigin } });
    assert.equal(health.status, 200);
    assert.equal(health.headers.get('x-powered-by'), null);
    assert.equal(health.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(health.headers.get('access-control-expose-headers'), 'Retry-After');
    assert.equal(health.headers.get('access-control-allow-origin'), frontendOrigin);
    assert.equal(health.headers.get('access-control-allow-credentials'), 'true');
    await health.json();

    const preflight = await fetch(`${base}/auth/login`, {
        method: 'OPTIONS', headers: { Origin: frontendOrigin, 'Access-Control-Request-Method': 'POST' }
    });
    assert.equal(preflight.status, 204);
    assert.equal(preflight.headers.get('access-control-allow-origin'), frontendOrigin);

    const blocked = await fetch(`${base}/auth/logout`, {
        method: 'POST', headers: { Origin: 'https://untrusted.example.test' }
    });
    assert.equal(blocked.status, 403);
    assert.equal(blocked.headers.get('cache-control'), 'no-store');
    assert.equal(blocked.headers.get('access-control-allow-origin'), null);
    assert.equal((await blocked.json()).success, false);
});
