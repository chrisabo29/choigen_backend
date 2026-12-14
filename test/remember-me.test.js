const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');
const { once } = require('node:events');
const { test } = require('node:test');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { AUDIENCE, ISSUER, REFRESH_SECONDS } = require('../config/auth');
const app = require('../server');
const redis = require('../config/redis');
const UserModel = require('../models/user.model');

test('remember me preserves cookie mode and the original session deadline through refresh and logout', async t => {
    const sessions = new Map();
    function session(key) {
        const entry = sessions.get(key);
        return entry && entry.expiresAt > Date.now() ? entry : undefined;
    }
    t.mock.method(redis, 'get', async key => session(key)?.value ?? null);
    t.mock.method(redis, 'exists', async key => Number(Boolean(session(key))));
    t.mock.method(redis, 'del', async key => Number(sessions.delete(key)));
    t.mock.method(redis, 'set', async (key, value, { expiration }) => {
        assert.deepEqual(expiration, { type: 'EX', value: REFRESH_SECONDS });
        sessions.set(key, { value, expiresAt: Date.now() + expiration.value * 1000 });
    });
    t.mock.method(redis, 'eval', async (_script, { keys: [key], arguments: [expected, next] }) => {
        if (next === undefined) return 1; // Rate limiter
        const current = session(key);
        if (!current || current.value !== expected) return 0;
        if (next === '') return redis.del(key);
        current.value = next;
        return current.expiresAt - Date.now();
    });

    for (const name of ['JWT_ACCESS_SECRET', 'AUTH_HMAC_SECRET']) {
        const previous = process.env[name];
        process.env[name] = randomBytes(32).toString('hex');
        t.after(() => {
            if (previous === undefined) delete process.env[name];
            else process.env[name] = previous;
        });
    }
    const email = 'remember-me@example.test';
    const password = 'Test-only password';
    const user = { id: 8, email, full_name: 'Remember Me', role: 'USER' };
    const hash = await bcrypt.hash(password, 4);
    t.mock.method(UserModel, 'findByEmailWithPassword', async () => ({ ...user, password: hash }));
    t.mock.method(UserModel, 'findByIdWithPassword', async () => ({ ...user, password: hash }));
    t.mock.method(UserModel, 'findById', async () => user);

    const server = app.listen(0, '127.0.0.1');
    t.after(() => new Promise(resolve => server.close(resolve)));
    await once(server, 'listening');
    const base = `http://127.0.0.1:${server.address().port}/api/v1/auth`;

    async function call(path, status, { body, cookie, accessToken } = {}) {
        const headers = {};
        if (body !== undefined) headers['Content-Type'] = 'application/json';
        if (cookie) headers.Cookie = cookie;
        if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
        const response = await fetch(`${base}/${path}`, {
            method: path === 'me' ? 'GET' : 'POST', headers, body: JSON.stringify(body)
        });
        assert.equal(response.status, status, path);
        const setCookie = response.headers.get('set-cookie');
        const { data } = await response.json();
        if (data) assert.equal(data.refreshToken, undefined);
        return { setCookie, cookie: setCookie?.split(';')[0], accessToken: data?.accessToken };
    }

    const login = remember => call('login', 200, { body: { email, password, ...remember } });
    await call('login', 400, { body: { email, password, rememberMe: 'true' } });

    const remembered = await login({ rememberMe: true });
    const browserOnly = await login({ rememberMe: false });
    const omitted = await login({});
    assert.match(remembered.setCookie, /Max-Age=604800/);
    assert.match(remembered.setCookie, /Expires=/);
    for (const result of [remembered, browserOnly, omitted]) {
        assert.match(result.setCookie, /HttpOnly/);
        assert.match(result.setCookie, /SameSite=Lax/);
        assert.match(result.setCookie, /Path=\/api\/v1\/auth/);
    }
    assert.doesNotMatch(browserOnly.setCookie, /Max-Age|Expires/);
    assert.doesNotMatch(omitted.setCookie, /Max-Age|Expires/);

    const { sid } = jwt.decode(remembered.accessToken);
    const deadline = sessions.get(`choigen:auth:session:${sid}`);
    deadline.expiresAt -= 60_000;
    const expiredAccess = jwt.sign({ sid }, process.env.JWT_ACCESS_SECRET, {
        subject: String(user.id), audience: AUDIENCE, issuer: ISSUER, expiresIn: -1
    });
    await call('me', 401, { accessToken: expiredAccess });
    const restored = await call('refresh-token', 200, remembered);
    assert.notEqual(restored.cookie, remembered.cookie);
    assert.ok(Number(/Max-Age=(\d+)/.exec(restored.setCookie)[1]) <= REFRESH_SECONDS - 60);
    await call('me', 200, restored);
    await call('refresh-token', 401, remembered);

    const browserReload = await call('refresh-token', 200, browserOnly);
    assert.doesNotMatch(browserReload.setCookie, /Max-Age|Expires/);
    await call('me', 200, browserReload);

    const loggedOut = await call('logout', 200, restored);
    assert.match(loggedOut.setCookie, /^choigen_refresh=;/);
    assert.match(loggedOut.setCookie, /Expires=Thu, 01 Jan 1970/);
    await call('me', 401, restored);
    await call('refresh-token', 401, restored);
    await call('me', 200, browserReload);

    const otherSessionId = jwt.decode(browserReload.accessToken).sid;
    sessions.get(`choigen:auth:session:${otherSessionId}`).expiresAt = Date.now();
    await call('me', 401, browserReload);
    await call('refresh-token', 401, browserReload);
});
