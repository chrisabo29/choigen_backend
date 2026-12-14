const assert = require('node:assert/strict');
const { once } = require('node:events');
const { test } = require('node:test');
const app = require('../server');
const ProductModel = require('../models/product.model');

test('search resolves one group before applying filters and handles Shopee links explicitly', async t => {
    const exactGroup = t.mock.method(ProductModel, 'findExactGroup', async keyword =>
        keyword === 'Tai nghe' ? 'Tai nghe' : null);
    const bestGroup = t.mock.method(ProductModel, 'findBestSearchGroup', async keyword =>
        keyword === 'không dây' ? 'Chuột máy tính' : null);
    const storedUrl = 'https://shopee.vn/Tai-nghe-i.11.22?tracking=old';
    t.mock.method(ProductModel, 'findExactProductUrlMatches', async url =>
        url === storedUrl ? [{ id: 42, product_group: 'Tai nghe' }] : []);
    const linkedProducts = t.mock.method(ProductModel, 'findLinkedProducts', async () => [
        { id: 42, product_group: 'Tai nghe', product_url: storedUrl },
        { id: 43, product_group: 'Bàn phím', product_url: 'https://s.shopee.vn/abc123' }
    ]);
    const page = t.mock.method(ProductModel, 'findPage', async ({ exactGroup: productGroup }) => ({
        items: [{ id: 42, product_group: productGroup }],
        total: 9
    }));
    const server = app.listen(0, '127.0.0.1');
    await once(server, 'listening');
    t.after(() => new Promise(resolve => server.close(resolve)));
    const baseUrl = `http://127.0.0.1:${server.address().port}/api/v1/products/search`;

    async function search(keyword, status, options = {}) {
        const response = await fetch(`${baseUrl}?${new URLSearchParams({ keyword, ...options })}`);
        assert.equal(response.status, status);
        return response.json();
    }

    const group = (await search('Tai nghe', 200)).data;
    assert.deepEqual(group.search, { type: 'group', productGroup: 'Tai nghe', matchedProductId: null });
    assert.equal(bestGroup.mock.callCount(), 0);

    const keyword = (await search('không dây', 200, { page: 1, size: 4, minPrice: 10, maxPrice: 20, minRating: 4, brandId: 1 })).data;
    assert.equal(keyword.search.type, 'keyword');
    assert.equal(keyword.search.productGroup, 'Chuột máy tính');
    assert.ok(keyword.items.every(item => item.product_group === keyword.search.productGroup));
    assert.deepEqual(keyword.pagination, { page: 1, size: 4, total: 9, totalPages: 3 });
    const filters = page.mock.calls.at(-1).arguments[0];
    assert.equal(filters.relevanceKeyword, 'không dây');
    assert.equal(filters.brand_id, '1');
    assert.deepEqual([filters.minPrice, filters.maxPrice, filters.minRating], [10, 20, 4]);
    await search('không dây', 200, { sortBy: 'price', order: 'asc' });
    assert.equal(page.mock.calls.at(-1).arguments[0].relevanceKeyword, undefined);

    const direct = (await search(storedUrl, 200, { sortBy: 'price', order: 'asc' })).data;
    assert.deepEqual(direct.search, { type: 'shopee', productGroup: 'Tai nghe', matchedProductId: 42 });
    assert.equal(page.mock.calls.at(-1).arguments[0].firstProductId, 42);
    assert.equal(linkedProducts.mock.callCount(), 0);
    const alternateUrl = (await search('https://www.shopee.vn/product/11/22/?tracking=new', 200)).data;
    assert.deepEqual(alternateUrl.search, direct.search);
    const short = (await search('s.shopee.vn/abc123?tracking=new', 200)).data;
    assert.equal(short.search.productGroup, 'Bàn phím');
    assert.equal(exactGroup.mock.callCount(), 3);

    for (const missingLink of ['https://s.shopee.vn/other', 'https://shopee.vn/product/11/23']) {
        const missing = await search(missingLink, 404);
        assert.equal(missing.message, 'Sản phẩm Shopee này chưa được hỗ trợ trên CHOIGEN.');
    }
    await search('https://shopee.vn.evil.test/product/11/22', 400);
    await search('https://shopee.vn/search?keyword=test', 400);
    await search('không dây', 400, { minPrice: 20, maxPrice: 10 });
    const absent = (await search('không tồn tại', 200)).data;
    assert.deepEqual(absent.items, []);
    assert.equal(absent.search.productGroup, null);
    assert.equal(absent.pagination.total, 0);
});
