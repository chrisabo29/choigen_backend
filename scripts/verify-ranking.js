const assert = require('node:assert/strict');
const { createHash, randomBytes } = require('node:crypto');
const { once } = require('node:events');
const fs = require('node:fs/promises');
const path = require('node:path');
const jwt = require('jsonwebtoken');
const app = require('../server');
const db = require('../config/database');
const ProductModel = require('../models/product.model');
const ProductSpecModel = require('../models/productSpec.model');
const { ISSUER, AUDIENCE } = require('../config/auth');
const { rankProducts } = require('../services/scoring/engine');

const expectedWeights = { rating: 0.4, price: 0.4, sales: 0.2 };

async function specificationsFingerprint() {
    const [rows] = await db.execute(
        'SELECT product_id, CAST(specifications AS CHAR) AS raw_json FROM product_specs ORDER BY product_id'
    );
    return { rows: rows.length, hash: createHash('sha256').update(JSON.stringify(rows)).digest('hex') };
}

function verifyRanking(ranking) {
    const keys = Object.keys(expectedWeights);
    const { appliedWeights, excludedComponents, results } = ranking;
    assert.ok(excludedComponents.every(entry => keys.includes(entry.component)));
    if (!results.length) {
        assert.equal(excludedComponents.length, keys.length);
        return;
    }
    assert.deepEqual(Object.keys(appliedWeights), keys);
    if (!excludedComponents.length) assert.deepEqual(appliedWeights, expectedWeights);
    assert.ok(Math.abs(Object.values(appliedWeights).reduce((sum, value) => sum + value, 0) - 1) < 1e-12);
    for (const [index, row] of results.entries()) {
        assert.deepEqual(Object.keys(row.components), keys);
        assert.ok(row.finalScore >= 0 && row.finalScore <= 100);
        if (index > 0) assert.ok(results[index - 1].finalScore >= row.finalScore);
        let calculated = 0;
        for (const key of keys) {
            const score = row.components[key];
            if (score === null) assert.equal(appliedWeights[key], 0);
            else assert.ok(score >= 0 && score <= 100);
            calculated += (score ?? 0) * appliedWeights[key];
        }
        assert.ok(Math.abs(row.finalScore - calculated) < 0.000002);
    }
}

async function verifyCatalog() {
    const [groups] = await db.execute('SELECT DISTINCT product_group, HEX(product_group) FROM products');
    let products = 0;
    let pairs = 0;
    let unrankable = 0;
    let redistributions = 0;
    let zeroSales = 0;
    for (const { product_group: group } of groups) {
        const rows = await ProductModel.findScoringGroup(group);
        products += rows.length;
        zeroSales += rows.filter(row => Number(row.sales_count) === 0 && row.sales_count != null).length;
        for (let i = 0; i < rows.length; i++) {
            for (let j = i + 1; j < rows.length; j++) {
                const ranking = rankProducts([rows[i], rows[j]], rows);
                verifyRanking(ranking);
                pairs++;
                if (!ranking.results.length) unrankable++;
                else if (ranking.excludedComponents.length) redistributions++;
            }
        }
    }
    return { products, groups: groups.length, pairs, unrankable, redistributions, zeroSales };
}

async function verifyHttp(base) {
    const checks = [];
    async function call(endpoint, status, label, { body, token } = {}) {
        const headers = {};
        if (body) headers['Content-Type'] = 'application/json';
        if (token) headers.Authorization = 'Bearer ' + token;
        const response = await fetch(base + endpoint, {
            method: body ? 'POST' : 'GET', headers, body: body && JSON.stringify(body)
        });
        const json = await response.json();
        assert.equal(response.status, status, label);
        assert.equal(json.success, response.ok);
        checks.push(label);
        return json.data;
    }

    const ids = [248, 269, 271, 279];
    const examples = [];
    for (const size of [2, 3, 4]) {
        const productIds = ids.slice(0, size);
        const data = await call('/recommendations', 200, `Đề xuất cho ${size} sản phẩm`, { body: { productIds } });
        assert.deepEqual(data.products.map(product => product.id), productIds);
        verifyRanking(data.ranking);
        assert.deepEqual(data.recommendedProductIds, data.ranking.results.filter(row => row.rank === 1).map(row => row.productId));
        assert.ok(data.recommendation.length > 0);
        for (const product of data.products) {
            const spec = await ProductSpecModel.findByProductId(product.id);
            assert.deepEqual(product.specifications, spec?.specifications ?? null);
        }
        examples.push({ productIds, results: data.ranking.results });
    }
    for (const row of examples[0].results) {
        assert.deepEqual(row.components, examples[2].results.find(item => item.productId === row.productId).components);
    }
    const reversed = await call('/recommendations', 200, 'Đề xuất khi đảo thứ tự lựa chọn',
        { body: { productIds: [...ids].reverse() } });
    for (const row of reversed.ranking.results) {
        assert.equal(row.finalScore, examples[2].results.find(item => item.productId === row.productId).finalScore);
    }
    const mixed = { productIds: [248, 211] };
    const regular = await call('/comparisons', 200, 'Bảng so sánh các sản phẩm cùng nhóm', { body: { productIds: [248, 269] } });
    assert.deepEqual(Object.keys(regular), ['products']);
    await call('/recommendations', 400, 'Từ chối xếp hạng khác nhóm', { body: mixed });
    await call('/comparisons/validate', 400, 'Từ chối lựa chọn khác nhóm', { body: mixed });
    await call('/recommendations', 404, 'Từ chối sản phẩm không tồn tại',
        { body: { productIds: [248, '9223372036854775807'] } });
    const spec = await call('/products/248/specifications', 200, 'Đọc thông số từ API sản phẩm');
    assert.deepEqual(spec.specifications, (await ProductSpecModel.findByProductId(248)).specifications);

    const [[user]] = await db.execute('SELECT id FROM users ORDER BY id LIMIT 1');
    if (user) {
        process.env.JWT_ACCESS_SECRET = randomBytes(32).toString('hex');
        const token = jwt.sign({}, process.env.JWT_ACCESS_SECRET, {
            subject: String(user.id), issuer: ISSUER, audience: AUDIENCE, expiresIn: 60
        });
        const history = await call('/users/me/comparison-history', 200, 'Đọc lịch sử bằng JWT', { token });
        assert.ok(Array.isArray(history.items));
    }
    return { checks, examples };
}

async function main() {
    let server;
    try {
        const before = await specificationsFingerprint();
        const catalog = await verifyCatalog();
        server = app.listen(0, '127.0.0.1');
        await once(server, 'listening');
        const { checks, examples } = await verifyHttp(`http://127.0.0.1:${server.address().port}/api/v1`);
        assert.deepEqual(await specificationsFingerprint(), before);
        const report = [
            '# Kiểm định xếp hạng Rating, Price và Sales', '',
            `Đã chạy mô hình trên ${catalog.products} sản phẩm, ${catalog.groups} nhóm và ${catalog.pairs} cặp cùng nhóm trong MySQL. Có ${catalog.unrankable} cặp thiếu toàn bộ thành phần và ${catalog.redistributions} cặp cần phân bổ lại trọng số. Có ${catalog.zeroSales} sản phẩm lưu lượt bán bằng 0.`, '',
            `Số bản ghi và SHA-256 của ${before.rows} bản ghi product_specs khớp trước và sau kiểm thử. Kiểm định MySQL dùng các truy vấn đọc.`, '',
            '## Kiểm tra HTTP', '', ...checks.map(label => '- ' + label), '',
            '## Kết quả thực tế theo thứ hạng', '',
            '| Request productIds | ID | Hạng | Rating | Price | Sales | Điểm tổng |',
            '|---|---:|---:|---:|---:|---:|---:|',
            ...examples.flatMap(example => example.results.map(row =>
                `| ${example.productIds.join(', ')} | ${row.productId} | ${row.rank} | ${row.components.rating ?? '—'} | ${row.components.price ?? '—'} | ${row.components.sales ?? '—'} | ${row.finalScore} |`
            )),
            '', 'Chạy lại bằng `node scripts/verify-ranking.js` từ thư mục backend.', ''
        ].join('\n');
        await fs.writeFile(path.join(__dirname, '..', 'docs', 'RANKING_VALIDATION.md'), report);
        console.log(JSON.stringify({ ...catalog, specs: before.rows, httpChecks: checks.length }));
    } finally {
        if (server?.listening) await new Promise(resolve => server.close(resolve));
        await db.end();
    }
}

main().catch(error => {
    console.error(error.code ?? error.message);
    process.exitCode = 1;
});
