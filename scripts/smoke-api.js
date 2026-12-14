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

    async function verifyRelated({ id, product_group: group, brand_id: brandId }) {
        const [groupProducts] = await db.execute(
            `SELECT p.id, p.product_group, p.brand_id, p.sales_count, r.average_rating
             FROM products AS p LEFT JOIN product_ratings AS r ON r.product_id = p.id
             WHERE p.product_group = ?`,
            [group]
        );
        const sameBrand = item => Number(brandId != null && String(item.brand_id) === String(brandId));
        const expected = groupProducts
            .filter(item => item.product_group === group && String(item.id) !== String(id))
            .sort((left, right) => sameBrand(right) - sameBrand(left) ||
                right.sales_count - left.sales_count ||
                Number(right.average_rating ?? -1) - Number(left.average_rating ?? -1) ||
                (BigInt(left.id) < BigInt(right.id) ? 1 : -1));
        const first = await request(`/products/${id}/related`);
        const second = await request(`/products/${id}/related?page=1`);
        assert.deepEqual(first.pagination, { page: 0, size: 3, total: expected.length, totalPages: Math.ceil(expected.length / 3) });
        assert.equal(second.pagination.total, expected.length);
        assert.deepEqual(first.items.map(item => String(item.id)), expected.slice(0, 3).map(item => String(item.id)));
        assert.deepEqual(second.items.map(item => String(item.id)), expected.slice(3, 6).map(item => String(item.id)));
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
    const grouped = await request(`/products/search?keyword=${category}&size=2`);
    assert.equal(grouped.search.type, 'group');
    assert.equal(grouped.search.productGroup, categories.items[0].product_group);
    assert.ok(grouped.items.length > 0 && grouped.items.every(item => item.product_group === grouped.search.productGroup));
    await request('/products/search', 400);
    const product = await request('/products/248');
    await verifyRelated(product);
    const [[noBrandMatch]] = await db.execute(
        `SELECT p.id, p.product_group, p.brand_id FROM products AS p
         WHERE EXISTS (SELECT 1 FROM products AS peer
             WHERE peer.product_group = p.product_group AND peer.id <> p.id)
         AND NOT EXISTS (SELECT 1 FROM products AS peer
             WHERE peer.product_group = p.product_group AND peer.id <> p.id AND peer.brand_id = p.brand_id)
         ORDER BY p.id LIMIT 1`
    );
    if (noBrandMatch) await verifyRelated(noBrandMatch);
    await request('/products/248/related?size=0', 400);
    await request('/products/9223372036854775807/related', 404);
    const keyword = encodeURIComponent(product.name);
    const searched = await request(`/products/search?keyword=${keyword}&size=3`);
    assert.equal(searched.search.type, 'keyword');
    assert.equal(searched.search.productGroup, product.product_group);
    assert.equal(searched.items[0].name, product.name);
    assert.ok(searched.items.every(item => item.product_group === product.product_group));
    const filtered = await request(`/products/search?keyword=${keyword}&minPrice=0&maxPrice=9999999999999&minRating=4`);
    assert.equal(filtered.search.productGroup, searched.search.productGroup);
    assert.ok(filtered.items.every(item => item.product_group === filtered.search.productGroup && item.price !== null));
    await request(`/products/search?keyword=${keyword}&minPrice=20&maxPrice=10`, 400);
    const shopeePath = `/products/search?keyword=${encodeURIComponent(product.product_url)}`;
    const shopee = await request(`${shopeePath}&sortBy=sold&order=asc&size=3`);
    assert.equal(shopee.search.type, 'shopee');
    assert.equal(shopee.search.productGroup, product.product_group);
    assert.equal(shopee.search.matchedProductId, product.id);
    assert.equal(shopee.items[0].id, product.id);
    const nextShopeePage = await request(`${shopeePath}&sortBy=sold&order=asc&size=3&page=1`);
    const results = [...shopee.items, ...nextShopeePage.items];
    assert.ok(results.every(item => item.product_group === product.product_group));
    assert.equal(new Set(results.map(item => item.id)).size, results.length);
    assert.ok(results.slice(2).every((item, index) => item.sales_count >= results[index + 1].sales_count));
    const filteredShopee = await request(`${shopeePath}&minPrice=9999999999999.99`);
    assert.deepEqual(filteredShopee.items.map(item => item.id), [product.id]);
    assert.equal(filteredShopee.pagination.total, 1);
    await request(`/products/search?keyword=${encodeURIComponent('https://s.shopee.vn/choigen-test-unresolved')}`, 404);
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
    await request('/comparisons/validate', 400, post({ productIds: [248, 211] }));
    await request('/comparisons', 400, post({ productIds: [248, 211] }));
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
