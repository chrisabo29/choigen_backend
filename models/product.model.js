const db = require('../config/database');
const Product = require('../entities/product.entity');
const Brand = require('../entities/brand.entity');
const ProductSpec = require('../entities/productSpec.entity');
const ProductRating = require('../entities/productRating.entity');

const COLUMNS = 'id, product_group, name, brand_id, description, price, sales_count, image_url, product_url, created_at, updated_at';
const LIST_COLUMNS = COLUMNS.split(', ').map(column => `p.${column}`).join(', ');
const SORT_COLUMNS = new Map([
    ['id', 'p.id'],
    ['name', 'p.name'],
    ['price', 'p.price'],
    ['sold', 'p.sales_count'],
    ['created_at', 'p.created_at'],
    ['updated_at', 'p.updated_at'],
    ['rating', 'r.average_rating']
]);

function containsPattern(keyword) {
    return `%${keyword.replace(/[!%_]/g, '!$&')}%`;
}

function productFilters({ search, product_group, exactGroup, brand_id, excludeId, minPrice, maxPrice, minRating, firstProductId }) {
    const conditions = [];
    const params = [];
    if (search) {
        conditions.push("p.name LIKE ? ESCAPE '!'");
        params.push(containsPattern(search));
    }
    if (product_group !== undefined) {
        conditions.push('p.product_group = ?');
        params.push(product_group);
    }
    if (exactGroup !== undefined) {
        conditions.push('p.product_group = ? AND CAST(p.product_group AS BINARY) = CAST(? AS BINARY)');
        params.push(exactGroup, exactGroup);
    }
    if (excludeId !== undefined) {
        conditions.push('p.id <> ?');
        params.push(excludeId);
    }

    const refinements = [];
    const refinementParams = [];
    if (brand_id === null) {
        refinements.push('p.brand_id IS NULL');
    } else if (brand_id !== undefined) {
        refinements.push('p.brand_id = ?');
        refinementParams.push(brand_id);
    }
    for (const [condition, value] of [
        ['p.price >= ?', minPrice], ['p.price <= ?', maxPrice], ['r.average_rating >= ?', minRating]
    ]) {
        if (value !== undefined) {
            refinements.push(condition);
            refinementParams.push(value);
        }
    }
    if (refinements.length > 0 && firstProductId !== undefined) {
        conditions.push(`(p.id = ? OR (${refinements.join(' AND ')}))`);
        params.push(firstProductId);
    } else {
        conditions.push(...refinements);
    }
    params.push(...refinementParams);
    return { where: conditions.length ? `WHERE ${conditions.join(' AND ')}` : '', params };
}

function nameRelevance(keyword) {
    const tokens = [...new Set(keyword.split(/\s+/))];
    const tokenMatches = tokens.map(() => "p.name LIKE ? ESCAPE '!'").join(' AND ');
    return {
        sql: `CASE WHEN p.name = ? THEN 0
                   WHEN p.name LIKE ? ESCAPE '!' THEN 1
                   WHEN p.name LIKE ? ESCAPE '!' THEN 2
                   WHEN ${tokenMatches} THEN 3 ELSE 4 END`,
        params: [keyword, containsPattern(keyword).slice(1), containsPattern(keyword), ...tokens.map(containsPattern)]
    };
}

const JOIN_RATINGS = 'LEFT JOIN product_ratings AS r ON r.product_id = p.id';

class ProductModel {
    static async findById(id) {
        const [rows] = await db.execute(
            `SELECT ${COLUMNS} FROM products WHERE id = ?`,
            [id]
        );
        return rows[0] ? new Product(rows[0]) : null;
    }

    static async findScoringGroup(group) {
        const [rows] = await db.execute(
            `SELECT ${LIST_COLUMNS}, r.average_rating, r.total_reviews
             FROM products AS p
             LEFT JOIN product_ratings AS r ON r.product_id = p.id
             WHERE p.product_group = ? AND CAST(p.product_group AS BINARY) = CAST(? AS BINARY)
             ORDER BY p.id`,
            [group, group]
        );
        return rows;
    }

    static async findExactGroup(keyword) {
        const [[row]] = await db.execute(
            `SELECT p.product_group FROM products AS p WHERE p.product_group = ?
             ORDER BY (CAST(p.product_group AS BINARY) = CAST(? AS BINARY)) DESC, p.id ASC
             LIMIT 1`,
            [keyword, keyword]
        );
        return row?.product_group ?? null;
    }

    static async findBestSearchGroup(keyword) {
        const relevance = nameRelevance(keyword);
        const [[match]] = await db.execute(
            `SELECT p.product_group, ${relevance.sql} AS relevance FROM products AS p
             ORDER BY relevance, CHAR_LENGTH(p.name), p.sales_count DESC, p.id ASC LIMIT 1`,
            relevance.params
        );
        return match && match.relevance < 4 ? match.product_group : null;
    }

    static async findLinkedProducts() {
        const [rows] = await db.execute(
            `SELECT id, product_group, product_url FROM products
             WHERE product_url IS NOT NULL AND product_url <> '' ORDER BY id ASC`
        );
        return rows;
    }

    static async findExactProductUrlMatches(productUrl) {
        const [rows] = await db.execute(
            `SELECT id, product_group FROM products
             WHERE CAST(product_url AS BINARY) = CAST(? AS BINARY) ORDER BY id ASC`,
            [productUrl]
        );
        return rows;
    }

    static async findAll({
        sortBy = 'created_at', sortOrder = 'DESC', page = 0, size = 10,
        relevanceKeyword, firstProductId, preferredBrandId, ratingTieBreak = false, ...filters
    } = {}) {
        const sortColumn = SORT_COLUMNS.get(sortBy);
        const direction = typeof sortOrder === 'string' ? sortOrder.toUpperCase() : '';
        if (!sortColumn || (direction !== 'ASC' && direction !== 'DESC')) {
            throw new RangeError('Invalid product sort column or direction');
        }
        const offset = page * size;
        if (!Number.isSafeInteger(page) || page < 0 ||
            !Number.isSafeInteger(size) || size < 1 || !Number.isSafeInteger(offset)) {
            throw new RangeError('Invalid page or size');
        }

        const { where, params } = productFilters({ ...filters, firstProductId });
        const join = sortBy === 'rating' || ratingTieBreak || filters.minRating !== undefined ? JOIN_RATINGS : '';
        const sortOrderBy = `${sortColumn} ${direction}`;
        const tieBreaker = sortBy === 'id' ? '' : `, p.id ${direction}`;
        const secondaryRating = ratingTieBreak ? ', r.average_rating DESC' : '';
        const unratedLast = sortBy === 'rating' ? 'r.average_rating IS NULL, ' : '';
        const prioritizeBrand = preferredBrandId != null;
        const brandOrder = prioritizeBrand ? 'COALESCE(p.brand_id = ?, 0) DESC, ' : '';
        const brandParams = prioritizeBrand ? [preferredBrandId] : [];
        const relevance = relevanceKeyword && nameRelevance(relevanceKeyword);
        const priority = relevance ? `${relevance.sql}, ` : firstProductId !== undefined ? '(p.id = ?) DESC, ' : '';
        const priorityParams = relevance ? relevance.params : firstProductId !== undefined ? [firstProductId] : [];
        const [rows] = await db.execute(
            `SELECT ${LIST_COLUMNS} FROM products AS p ${join} ${where}
             ORDER BY ${brandOrder}${priority}${unratedLast}${sortOrderBy}${secondaryRating}${tieBreaker}
             LIMIT ? OFFSET ?`,
            [...params, ...brandParams, ...priorityParams, size, offset]
        );
        return rows.map(row => new Product(row));
    }

    static async findPage(options) {
        const { where, params } = productFilters(options);
        const join = options.minRating !== undefined ? JOIN_RATINGS : '';
        const [items, [[row]]] = await Promise.all([
            ProductModel.findAll(options),
            db.execute(`SELECT COUNT(*) AS total FROM products AS p ${join} ${where}`, params)
        ]);
        return { items, total: Number(row.total) };
    }

    static async countByBrandId(brandId) {
        const [[row]] = await db.execute(
            'SELECT COUNT(*) AS total FROM products WHERE brand_id = ?',
            [brandId]
        );
        return Number(row.total);
    }

    static async findByIdWithDetails(id) {
        const [rows] = await db.execute(
            `SELECT ${LIST_COLUMNS},
                    b.id AS brand_pk, b.name AS brand_name, b.shopee_url,
                    b.is_advertiser, b.status, b.created_at AS brand_created_at,
                    b.updated_at AS brand_updated_at,
                    s.id AS spec_id, s.product_id AS spec_product_id, s.specifications,
                    s.created_at AS spec_created_at, s.updated_at AS spec_updated_at,
                    r.id AS rating_id, r.product_id AS rating_product_id,
                    r.average_rating, r.total_reviews, r.five_star, r.four_star,
                    r.three_star, r.two_star, r.one_star, r.updated_at AS rating_updated_at
             FROM products AS p
             LEFT JOIN brands AS b ON b.id = p.brand_id
             LEFT JOIN product_specs AS s ON s.product_id = p.id
             LEFT JOIN product_ratings AS r ON r.product_id = p.id
             WHERE p.id = ?`,
            [id]
        );
        const row = rows[0];
        if (!row) return null;

        const product = new Product(row);
        if (row.brand_pk !== null) {
            product.brand = new Brand({
                id: row.brand_pk,
                name: row.brand_name,
                shopee_url: row.shopee_url,
                is_advertiser: row.is_advertiser,
                status: row.status,
                created_at: row.brand_created_at,
                updated_at: row.brand_updated_at
            });
        }
        if (row.spec_id !== null) {
            product.productSpec = new ProductSpec({
                id: row.spec_id,
                product_id: row.spec_product_id,
                specifications: row.specifications,
                created_at: row.spec_created_at,
                updated_at: row.spec_updated_at
            });
        }
        if (row.rating_id !== null) {
            product.productRating = new ProductRating({
                id: row.rating_id,
                product_id: row.rating_product_id,
                average_rating: row.average_rating,
                total_reviews: row.total_reviews,
                five_star: row.five_star,
                four_star: row.four_star,
                three_star: row.three_star,
                two_star: row.two_star,
                one_star: row.one_star,
                updated_at: row.rating_updated_at
            });
        }
        return product;
    }

    static async findTopSellingCategories() {
        const [rows] = await db.execute(
            `SELECT product_group, SUM(sales_count) AS total_sales
             FROM products
             GROUP BY product_group
             ORDER BY total_sales DESC, product_group ASC
             LIMIT 5`
        );
        return rows.map(({ product_group, total_sales }) => ({ product_group, total_sales: Number(total_sales) }));
    }
}

module.exports = ProductModel;
