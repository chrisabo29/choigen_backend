const assert = require('node:assert/strict');
const { test } = require('node:test');
const { rankProducts } = require('../services/scoring/engine');

function product(id, fields = {}) {
    return { id, product_group: 'Test', price: 100, sales_count: 0, average_rating: 4, total_reviews: 10, ...fields };
}

test('normalizes two selected products against the whole group with the three configured weights', () => {
    const a = product(1, { price: 25, sales_count: 9 });
    const b = product(2, { price: 50, sales_count: 99 });
    const group = [a, b, product(3, { price: 0 }), product(4, { price: 100, sales_count: 999 })];
    const result = rankProducts([a, b], group);
    const byId = Object.fromEntries(result.results.map(row => [row.productId, row]));
    assert.equal(result.referenceCount, 4);
    assert.equal(byId[1].components.price, 75);
    assert.equal(byId[2].components.price, 50);
    assert.equal(byId[1].components.sales, 33.333333);
    assert.equal(byId[2].components.sales, 66.666667);
    assert.match(byId[1].reasons[0], /Điểm giá đóng góp thêm/);
    assert.deepEqual(result.appliedWeights, { rating: 0.4, price: 0.4, sales: 0.2 });
    assert.deepEqual(result.excludedComponents, []);
    assert.equal(byId[1].finalScore, 68.666667);
    assert.deepEqual(Object.keys(byId[1].components), ['rating', 'price', 'sales']);
    const expanded = rankProducts([group[3], b, a], group);
    for (const row of expanded.results.filter(item => item.productId < 3)) {
        assert.deepEqual(row.components, byId[row.productId].components);
        assert.equal(row.finalScore, byId[row.productId].finalScore);
        assert.ok(row.finalScore >= 0 && row.finalScore <= 100);
    }
});

test('ranks four products, assigns ties the same rank and preserves input order for ties', () => {
    const selected = [product(9), product(1), product(8, { price: 200 }), product(2, { price: 300 })];
    const result = rankProducts(selected, selected);
    assert.deepEqual(result.results.map(row => [row.productId, row.rank]), [[9, 1], [1, 1], [8, 3], [2, 4]]);
    assert.ok(result.results.every(row => row.components.sales === 100));
});

test('sorts before rounding the public scores', () => {
    const a = product(9, { price: 100.001 });
    const b = product(1, { price: 100 });
    const reference = [a, b, product(5, { price: 0 }), product(6, { price: 10_000_000_000 })];
    const { results } = rankProducts([a, b], reference);
    assert.deepEqual(results.map(({ productId, rank }) => [productId, rank]), [[1, 1], [9, 2]]);
    assert.equal(results[0].finalScore, results[1].finalScore);
});

test('excludes missing prices and missing sales for everybody, retaining equal group prices when valid', () => {
    const a = product(1);
    const b = product(2, { price: null, sales_count: null });
    const absent = rankProducts([a, b], [a, b]);
    assert.deepEqual(absent.results.map(row => [row.components.price, row.components.sales]), [[null, null], [null, null]]);
    assert.equal(absent.appliedWeights.rating, 1);
    const c = product(3);
    const equal = rankProducts([a, c], [a, c]);
    assert.ok(equal.results.every(row => row.components.price === 100));
});

test('sales zero is a valid lower bound when other products have positive sales', () => {
    const a = product(1);
    const b = product(2, { sales_count: 10 });
    const { results } = rankProducts([a, b], [a, b]);
    assert.deepEqual(results.map(row => [row.productId, row.components.sales]), [[2, 100], [1, 0]]);
});

test('uses review counts for the group Bayesian prior and marks products with no reviews as estimated', () => {
    const noReviews = product(1, { average_rating: 0, total_reviews: 0 });
    const oneReview = product(2, { average_rating: 5, total_reviews: 1 });
    const known = product(3, { average_rating: 3, total_reviews: 9 });
    const result = rankProducts([noReviews, oneReview], [noReviews, oneReview, known]);
    assert.equal(result.groupRatingMean, 3.2);
    assert.equal(result.priorReviews, 5);
    const byId = Object.fromEntries(result.results.map(row => [row.productId, row]));
    assert.equal(byId[1].components.rating, 64);
    assert.equal(byId[1].rating.isEstimated, true);
    assert.equal(byId[2].components.rating, 70);
    assert.equal(byId[2].rating.status, 'actual');
});

test('excludes ratings when the group has no valid reviews, or a selected aggregate is corrupt', () => {
    const a = product(1, { average_rating: null, total_reviews: null });
    const b = product(2, { average_rating: 0, total_reviews: 0 });
    const noReviews = rankProducts([a, b], [a, b]);
    assert.deepEqual(noReviews.excludedComponents.find(entry => entry.component === 'rating'),
        { component: 'rating', reason: 'no_valid_group_reviews' });
    const invalid = product(4, { average_rating: 8, total_reviews: 2 });
    const actual = product(5);
    const mixed = rankProducts([invalid, actual], [invalid, actual]);
    assert.equal(mixed.appliedWeights.rating, 0);
    assert.equal(mixed.excludedComponents.find(entry => entry.component === 'rating').reason, 'missing_or_invalid_rating');
});

test('rejects malformed prices and normalizes rating and sales in a 2 to 1 ratio', () => {
    const a = product(1);
    for (const price of [null, '', 'abc', ' ', -1, Infinity]) {
        const b = product(2, { price });
        const { appliedWeights, results } = rankProducts([a, b], [a, b]);
        assert.equal(appliedWeights.price, 0);
        assert.ok(Math.abs(appliedWeights.rating - 2 / 3) < 1e-12);
        assert.ok(Math.abs(appliedWeights.sales - 1 / 3) < 1e-12);
        assert.ok(results.every(row => row.components.price === null));
    }
    const free = product(2, { price: '0.00' });
    assert.equal(rankProducts([a, free], [a, free]).results[0].components.price, 100);
});

test('distinguishes observed zero sales from null, blank and invalid counts', () => {
    const a = product(1);
    for (const sales_count of [null, undefined, '', -1, 1.5, 'unknown']) {
        const b = product(2, { sales_count });
        const result = rankProducts([a, b], [a, b]);
        assert.deepEqual(result.appliedWeights, { rating: 0.5, price: 0.5, sales: 0 });
        assert.ok(result.results.every(row => row.components.sales === null));
    }
    assert.deepEqual(rankProducts([a, product(2, { sales_count: '0' })], [a, product(2)])
        .results.map(row => row.components.sales), [100, 100]);
});

test('distinguishes an actual zero-star rating from an unrated product', () => {
    const ratedZero = product(1, { average_rating: '0.00', total_reviews: 20 });
    const unrated = product(2, { average_rating: '0.00', total_reviews: 0 });
    const ranked = rankProducts([ratedZero, unrated], [ratedZero, unrated, product(3)]);
    assert.equal(ranked.results.find(row => row.productId === 1).rating.status, 'actual');
    assert.equal(ranked.results.find(row => row.productId === 2).rating.isEstimated, true);
    assert.ok(ranked.results[0].components.rating > ranked.results[1].components.rating);
    const noRating = [product(1, { total_reviews: 0 }), product(2, { total_reviews: 0, sales_count: 3 })];
    const { appliedWeights } = rankProducts(noRating, noRating);
    assert.equal(appliedWeights.rating, 0);
    assert.ok(Math.abs(appliedWeights.price - 2 / 3) < 1e-12);
    assert.ok(Math.abs(appliedWeights.sales - 1 / 3) < 1e-12);
});

test('reports all three components if there is no valid score', () => {
    const empty = { price: null, sales_count: null, average_rating: null, total_reviews: null };
    const selected = [product(1, empty), product(2, empty)];
    const result = rankProducts(selected, selected);
    assert.deepEqual(result.results, []);
    assert.deepEqual(result.excludedComponents.map(row => row.component), ['rating', 'price', 'sales']);
});
