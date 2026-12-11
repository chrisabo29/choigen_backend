const assert = require('node:assert/strict');
const { once } = require('node:events');
const jwt = require('jsonwebtoken');
const app = require('../server');
const db = require('../config/database');
const redis = require('../config/redis');
const { assertAuthConfig, ISSUER, AUDIENCE } = require('../config/auth');

const checks = [];

async function verify(base) {
    async function request(path, expectedStatus = 200, { method = 'GET', token, body } = {}) {
        const headers = {};
        if (token) headers.Authorization = `Bearer ${token}`;
        if (body !== undefined) headers['Content-Type'] = 'application/json';
        const response = await fetch(base + path, { method, headers, body: JSON.stringify(body), signal: AbortSignal.timeout(8000) });
        assert.equal(response.status, expectedStatus, `${method} ${path}`);
        const envelope = await response.json();
        assert.equal(envelope.success, response.ok, `${method} ${path}`);
        checks.push(`${method} ${path.split('?')[0]} → ${expectedStatus}`);
        return envelope.data;
    }

    const needed = ['users', 'brands', 'products', 'product_specs', 'brand_ads', 'product_ratings', 'comparison_history'];
    const [schema] = await db.execute('SELECT TABLE_NAME, COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE()');
    for (const table of needed) assert.ok(schema.some(row => row.TABLE_NAME === table), table);
    assert.ok(schema.some(row => row.TABLE_NAME === 'products' && row.COLUMN_NAME === 'sales_count'));

    await request('/health');
    const brands = await request('/brands?size=2');
    assert.ok(brands.items.length > 0);
    const brandId = brands.items[0].id;
    await request('/brands/advertised');
    await request(`/brands/${brandId}`);
    await request(`/brands/${brandId}/products`);
    await request(`/products/brands/${brandId}`);
    const listing = await request('/products?limit=2&sortBy=price&order=asc');
    assert.equal(listing.pagination.size, 2);
    await request('/products?sortBy=bad-sort', 400);
    const categories = await request('/products/top-selling-categories');
    assert.ok(categories.items.length <= 5 && categories.items.length > 0);
    const category = encodeURIComponent(categories.items[0].product_group);
    await request(`/products/top-selling-categories/${category}`);
    await request(`/products/search?keyword=${category}`);
    await request('/products/search', 400);
    await request('/products/248');
    await request('/products/248/specifications');
    await request('/products/248/ratings');
    const summary = await request('/products/248/ratings/summary');
    assert.ok(Object.hasOwn(summary, 'average_rating'));
    await request('/products/9223372036854775807', 404);
    await request('/ads?placement=PRODUCT_LIST_SIDEBAR');
    for (const placement of ['CatalogPage', 'ProductDetailPage']) {
        assert.ok(Array.isArray(await request(`/brand-ads?placement=${placement}`)));
    }
    await request('/brand-ads', 400);

    const post = body => ({ method: 'POST', body });
    const selection = { productIds: [248, 269] };
    await request('/comparisons/validate', 200, post(selection));
    await request('/comparisons/validate', 400, post({ productIds: [248, '248'] }));
    const comparison = await request('/comparisons', 200, post(selection));
    assert.deepEqual(Object.keys(comparison), ['products']);
    assert.deepEqual(comparison.products.map(item => item.id), selection.productIds);
    const recommendation = await request('/recommendations', 200, post(selection));
    assert.equal(recommendation.ranking.results.length, 2);
    assert.ok(recommendation.recommendedProductIds.length > 0);
    await request('/recommendations', 404, post({ productIds: [248, '9223372036854775807'] }));
    await request('/decisions', 401, post(selection));
    await request('/auth/me', 401);
    await request('/users/me/comparison-history', 401);
    await request('/not-an-endpoint', 404);

    const [[user]] = await db.query("SELECT id FROM users WHERE role = 'USER' ORDER BY id LIMIT 1");
    if (user) {
        const token = jwt.sign({}, process.env.JWT_ACCESS_SECRET, {
            issuer: ISSUER, audience: AUDIENCE, subject: String(user.id), expiresIn: 60
        });
        const profile = await request('/users/me', 200, { token });
        assert.ok(!Object.hasOwn(profile, 'password'));
        const history = await request('/users/me/comparison-history', 200, { token });
        assert.ok(Array.isArray(history.items));
        if (history.items[0]) await request(`/users/me/comparison-history/${history.items[0].id}`, 200, { token });
        await request('/users/me/comparison-history/9223372036854775807', 404, { token });
    }
}

async function main() {
    let server;
    try {
        assertAuthConfig();
        await db.query('SELECT 1');
        await redis.connect();
        assert.equal(await redis.ping(), 'PONG');
        server = app.listen(0, '127.0.0.1');
        await once(server, 'listening');
        await verify(`http://127.0.0.1:${server.address().port}/api/v1`);
        console.log(checks.join('\n'));
        console.log(`Passed ${checks.length} read-only HTTP checks with MySQL and Redis.`);
    } finally {
        if (server?.listening) await new Promise(resolve => server.close(resolve));
        if (redis.isOpen) redis.destroy();
        await db.end();
    }
}

main().catch(error => {
    console.error('Smoke check failed:', error.code === 'ERR_ASSERTION' ? error.message : error.code || error.name);
    process.exitCode = 1;
});
