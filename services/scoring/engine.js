const { weights, priorReviews, estimateUnrated } = require('../../config/ranking');

const labels = {
    price: 'Điểm giá',
    rating: 'Điểm đánh giá',
    sales: 'Điểm lượt bán'
};

function nonNegative(value) {
    if (typeof value === 'string' && !/^\d+(?:\.\d+)?$/.test(value)) return null;
    if (typeof value !== 'string' && typeof value !== 'number') return null;
    const number = Number(value);
    return Number.isFinite(number) && number >= 0 ? number : null;
}

function count(value) {
    const parsed = nonNegative(value);
    return Number.isSafeInteger(parsed) ? parsed : null;
}

function bounds(reference, read) {
    let min = Infinity;
    let max = -Infinity;
    for (const item of reference) {
        const value = read(item);
        if (value === null) continue;
        min = Math.min(min, value);
        max = Math.max(max, value);
    }
    return { min, max };
}

function normalizedComponent(selected, reference, read, lowerIsBetter = false) {
    const values = selected.map(read);
    if (values.includes(null)) return null;

    const { min, max } = bounds(reference, read);
    if (!Number.isFinite(min) || !Number.isFinite(max)) return null;
    if (min === max) return values.map(() => 100);
    return values.map(value => {
        const distance = lowerIsBetter ? max - value : value - min;
        return Math.max(0, Math.min(100, distance / (max - min) * 100));
    });
}

function ratingRecord(product) {
    const reviews = count(product.total_reviews);
    if (reviews === 0 || (product.total_reviews == null && product.average_rating == null)) {
        return { status: estimateUnrated ? 'estimated' : 'unavailable', reviews: 0 };
    }
    const average = nonNegative(product.average_rating);
    if (reviews === null || average === null || average > 5) return { status: 'unavailable', reviews };
    return { status: 'actual', reviews, average };
}

function ratingScores(selected, reference) {
    let weighted = 0;
    let reviews = 0;
    for (const item of reference) {
        const rating = ratingRecord(item);
        if (rating.status !== 'actual') continue;
        weighted += rating.average * rating.reviews;
        reviews += rating.reviews;
    }

    const records = selected.map(ratingRecord);
    const mean = reviews > 0 ? weighted / reviews : null;
    if (mean === null || records.some(record => record.status === 'unavailable')) {
        return { scores: null, mean, records };
    }

    const scores = records.map(record => {
        const average = record.status === 'estimated' ? mean
            : (record.reviews * record.average + priorReviews * mean) / (record.reviews + priorReviews);
        return average / 5 * 100;
    });
    return { scores, mean, records };
}

function display(value) {
    return value === null ? null : Number(value.toFixed(6));
}

function explain(index, scores, available, appliedWeights) {
    const advantages = available.map(key => {
        const componentScores = scores[key];
        const current = componentScores[index];
        const otherMean = componentScores.reduce((sum, value, position) =>
            position === index ? sum : sum + value, 0) / (componentScores.length - 1);
        return { key, gain: (current - otherMean) * appliedWeights[key] };
    }).filter(({ gain }) => display(gain) > 0)
        .sort((left, right) => right.gain - left.gain);

    if (advantages.length) {
        return advantages.map(({ key, gain }) => {
            const points = display(gain).toLocaleString('vi-VN', { maximumFractionDigits: 6 });
            return `${labels[key]} đóng góp thêm ${points} điểm tổng so với trung bình của các sản phẩm còn lại.`;
        });
    }
    const strongest = available.reduce((best, key) =>
        scores[key][index] * appliedWeights[key] > scores[best][index] * appliedWeights[best] ? key : best
    );
    return [`${labels[strongest]} là thành phần đóng góp nhiều điểm nhất cho sản phẩm.`];
}

function rankProducts(selected, reference) {
    const rating = ratingScores(selected, reference);
    const price = normalizedComponent(selected, reference, item => nonNegative(item.price), true);
    const sales = normalizedComponent(selected, reference, item => {
        const amount = count(item.sales_count);
        return amount === null ? null : Math.log1p(amount);
    });
    const scores = { rating: rating.scores, price, sales };
    const reasons = {
        price: 'missing_or_invalid_price',
        rating: rating.mean === null ? 'no_valid_group_reviews' : 'missing_or_invalid_rating',
        sales: 'missing_or_invalid_sales_count'
    };
    const components = Object.keys(weights);
    const available = components.filter(key => scores[key] !== null);
    const excludedComponents = components.filter(key => scores[key] === null)
        .map(component => ({ component, reason: reasons[component] }));
    const availableWeight = available.reduce((total, key) => total + weights[key], 0);
    if (availableWeight === 0) return { excludedComponents, results: [] };

    const appliedWeights = Object.fromEntries(components.map(key => [key,
        scores[key] === null ? 0 : weights[key] / availableWeight
    ]));
    const results = selected.map((item, index) => ({
        index,
        productId: item.id,
        finalScore: available.reduce((total, key) => total + scores[key][index] * appliedWeights[key], 0)
    })).sort((left, right) => right.finalScore - left.finalScore);

    let previousRank = 0;
    return {
        referenceCount: reference.length,
        appliedWeights,
        excludedComponents,
        groupRatingMean: display(rating.mean),
        priorReviews,
        results: results.map(({ index, productId, finalScore }, position) => {
            if (position === 0 || finalScore !== results[position - 1].finalScore) previousRank = position + 1;
            const record = rating.records[index];
            return {
                productId,
                rank: previousRank,
                finalScore: display(finalScore),
                components: Object.fromEntries(components.map(key => [key, display(scores[key]?.[index] ?? null)])),
                rating: {
                    status: scores.rating === null ? 'unavailable' : record.status,
                    isEstimated: scores.rating !== null && record.status === 'estimated',
                    totalReviews: record.reviews
                },
                reasons: explain(index, scores, available, appliedWeights)
            };
        })
    };
}

module.exports = { rankProducts };
