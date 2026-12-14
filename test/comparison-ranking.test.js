const assert = require('node:assert/strict');
const { test } = require('node:test');
const { randomBytes } = require('node:crypto');
const jwt = require('jsonwebtoken');
const app = require('../server');
const { ISSUER, AUDIENCE } = require('../config/auth');
const ProductModel = require('../models/product.model');
const ProductSpecModel = require('../models/productSpec.model');
const UserModel = require('../models/user.model');
const ComparisonHistoryModel = require('../models/comparisonHistory.model');

test('comparison is read-only and ranking runs through recommendations', async t => {
    function product(id, group = 'Áo', price = 100) {
        return { id, product_group: group, name: `Test ${id}`, price, sales_count: 5, average_rating: 4, total_reviews: 20 };
    }
    const group = [product(1), product(2, 'Áo', 200), product(3), product(4), product(9, 'Áo', 400)];
    const empty = [21, 22].map(id => ({
        ...product(id, 'Thiếu dữ liệu', null), sales_count: null, average_rating: null, total_reviews: null
    }));
    const catalog = [...group, ...empty, product(20, 'Quần')];
    t.mock.method(ProductModel, 'findById', async id => catalog.find(item => String(item.id) === String(id)) ?? null);
    let changedGroup = false;
    const reference = t.mock.method(ProductModel, 'findScoringGroup',
        async name => catalog.filter(item => item.product_group === name && !(changedGroup && item.id === 1)));
    const rawSpecs = { 'Chất liệu': '100% Cotton', 'Ứng dụng': ['Chạy bộ'] };
    t.mock.method(ProductSpecModel, 'findByProductId',
        async id => Number(id) === 1 ? { product_id: 1, specifications: rawSpecs } : null);
    t.mock.method(UserModel, 'findById', async () => ({ id: 8, role: 'USER' }));
    let history;
    t.mock.method(ComparisonHistoryModel, 'create', async fields => {
        history = { ...fields, id: 19 };
        return history;
    });
    t.mock.method(ComparisonHistoryModel, 'findByUserId', async userId => history?.user_id === userId ? [history] : []);
    t.mock.method(ComparisonHistoryModel, 'countByUserId', async userId => Number(history?.user_id === userId));
    const server = app.listen(0, '127.0.0.1');
    await new Promise((resolve, reject) => {
        server.once('listening', resolve);
        server.once('error', reject);
    });
    t.after(() => new Promise(resolve => server.close(resolve)));
    const api = `http://127.0.0.1:${server.address().port}/api/v1`;
    async function post(body, status, endpoint = '/comparisons') {
        const response = await fetch(api + endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
        });
        assert.equal(response.status, status);
        return response.json();
    }
    const recommend = (body, status) => post(body, status, '/recommendations');

    const regular = await post({ productIds: [2, 1] }, 200);
    assert.deepEqual(Object.keys(regular.data), ['products']);
    assert.deepEqual(regular.data.products.map(item => item.id), [2, 1]);
    assert.deepEqual(regular.data.products[1].specifications, rawSpecs);
    await post({ productIds: [20, 1] }, 400);
    await post({ productIds: [20, 1] }, 400, '/comparisons/validate');
    assert.equal(reference.mock.callCount(), 0);
    const validation = await post({ productIds: [2, 1] }, 200, '/comparisons/validate');
    assert.deepEqual(validation.data, { valid: true, productIds: [2, 1] });
    await post({ productIds: [1, 2], includeRanking: true }, 400);
    assert.equal(reference.mock.callCount(), 0);
    await recommend({ productIds: [20, 1] }, 400);
    await recommend({ productIds: [1, '1'] }, 400);
    const absent = await recommend({ productIds: [1, 999] }, 404);
    assert.deepEqual(absent.errors, { missingProductIds: [999] });

    const ranked = await recommend({ productIds: [2, 1] }, 200);
    assert.deepEqual(ranked.data.products.map(item => item.id), [2, 1]);
    assert.deepEqual(ranked.data.ranking.results.map(row => [row.productId, row.rank]), [[1, 1], [2, 2]]);
    assert.deepEqual(ranked.data.recommendedProductIds, [1]);
    assert.match(ranked.data.recommendation, /Đề xuất Test 1/);
    assert.equal(ranked.data.ranking.referenceCount, 5);
    assert.equal(ranked.data.ranking.results[1].components.price, 66.666667);
    assert.deepEqual(ranked.data.products[1].specifications, rawSpecs);
    assert.deepEqual(ranked.data.ranking.appliedWeights, { rating: 0.4, price: 0.4, sales: 0.2 });
    assert.deepEqual(Object.keys(ranked.data.ranking.results[0].components), ['rating', 'price', 'sales']);
    assert.deepEqual(Object.keys(ranked.data.ranking.results[0]).sort(),
        ['components', 'finalScore', 'productId', 'rank', 'rating', 'reasons']);
    assert.deepEqual(Object.keys(ranked.data.ranking).sort(),
        ['appliedWeights', 'excludedComponents', 'groupRatingMean', 'priorReviews', 'productGroup', 'referenceCount', 'results']);
    const four = await recommend({ productIds: [4, 3, 2, 1] }, 200);
    assert.deepEqual(four.data.ranking.results.map(row => [row.productId, row.rank]), [[4, 1], [3, 1], [1, 1], [2, 4]]);
    assert.deepEqual(four.data.recommendedProductIds, [4, 3, 1]);
    assert.match(four.data.recommendation, /đồng hạng nhất/);
    const three = await recommend({ productIds: [1, 2, 4] }, 200);
    for (const row of three.data.ranking.results) {
        assert.equal(row.finalScore, four.data.ranking.results.find(item => item.productId === row.productId).finalScore);
    }
    const unavailable = await recommend({ productIds: [21, 22] }, 422);
    assert.deepEqual(Object.keys(unavailable.errors), ['excludedComponents']);
    assert.deepEqual(unavailable.errors.excludedComponents.map(row => row.component), ['rating', 'price', 'sales']);
    assert.equal(history, undefined);

    const previousSecret = process.env.JWT_ACCESS_SECRET;
    process.env.JWT_ACCESS_SECRET = randomBytes(32).toString('hex');
    t.after(() => {
        if (previousSecret === undefined) delete process.env.JWT_ACCESS_SECRET;
        else process.env.JWT_ACCESS_SECRET = previousSecret;
    });
    const token = jwt.sign({}, process.env.JWT_ACCESS_SECRET, { subject: '8', issuer: ISSUER, audience: AUDIENCE });
    const auth = { Authorization: 'Bearer ' + token };
    const mixed = await fetch(api + '/decisions', {
        method: 'POST', headers: { ...auth, 'Content-Type': 'application/json' },
        body: JSON.stringify({ productIds: [20, 1] })
    });
    assert.equal(mixed.status, 400);
    await mixed.json();
    assert.equal(history, undefined);

    const saved = await fetch(api + '/decisions', {
        method: 'POST', headers: { ...auth, 'Content-Type': 'application/json' },
        body: JSON.stringify({ productIds: ranked.data.ranking.results.map(row => row.productId), recommendation: 'Kết quả thử' })
    });
    assert.equal(saved.status, 201);
    const listed = await fetch(api + '/users/me/comparison-history', { headers: auth });
    assert.equal(listed.status, 200);
    const item = (await listed.json()).data.items[0];
    assert.deepEqual([item.product_rank_1, item.product_rank_2, item.recommendation], [1, 2, 'Kết quả thử']);
    changedGroup = true;
    await recommend({ productIds: [1, 2] }, 409);
});
