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

function productFilters({ search, matchGroupName, product_group, matchedGroups, brand_id }) {
    const conditions = [];
    const params = [];
    if (search) {
        const field = matchGroupName ? 'p.product_group' : 'p.name';
        conditions.push(`${field} LIKE ? ESCAPE '!'`);
        params.push(containsPattern(search));
    }
    if (product_group !== undefined) {
        conditions.push('p.product_group = ?');
        params.push(product_group);
    }
    if (matchedGroups) {
        const placeholders = matchedGroups.map(() => 'HEX(?)').join(', ');
        conditions.push(`HEX(p.product_group) IN (${placeholders})`);
        params.push(...matchedGroups);
    }
    if (brand_id === null) {
        conditions.push('p.brand_id IS NULL');
    } else if (brand_id !== undefined) {
        conditions.push('p.brand_id = ?');
        params.push(brand_id);
    }
    return { where: conditions.length ? `WHERE ${conditions.join(' AND ')}` : '', params };
}

async function findMatchingGroups(options, matchGroupName) {
    const { where, params } = productFilters({ ...options, matchGroupName });
    const field = matchGroupName ? 'p.product_group' : 'p.name';
    const [matches] = await db.execute(
        `SELECT p.product_group, MAX(${field} = ?) AS exact_match
         FROM products AS p ${where}
         GROUP BY p.product_group, HEX(p.product_group)`,
        [options.search, ...params]
    );
    const exact = matches.filter(match => Number(match.exact_match) === 1);
    return (exact.length ? exact : matches).map(match => match.product_group);
}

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

    static async findAll({
        sortBy = 'created_at', sortOrder = 'DESC', page = 0, size = 10, namePriority, ...filters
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

        const { where, params } = productFilters(filters);
        const join = sortBy === 'rating' ? 'LEFT JOIN product_ratings AS r ON r.product_id = p.id' : '';
        const sortOrderBy = `${sortColumn} ${direction}`;
        const tieBreaker = sortBy === 'id' ? '' : `, p.id ${direction}`;
        const unratedLast = sortBy === 'rating' ? 'r.average_rating IS NULL, ' : '';
        const matchingNamesFirst = namePriority
            ? "CASE WHEN p.name = ? THEN 0 WHEN p.name LIKE ? ESCAPE '!' THEN 1 ELSE 2 END, "
            : '';
        const priorityParams = namePriority ? [namePriority, containsPattern(namePriority)] : [];
        const [rows] = await db.execute(
            `SELECT ${LIST_COLUMNS} FROM products AS p ${join} ${where}
             ORDER BY ${matchingNamesFirst}${unratedLast}${sortOrderBy}${tieBreaker} LIMIT ? OFFSET ?`,
            [...params, ...priorityParams, size, offset]
        );
        return rows.map(row => new Product(row));
    }

    static async findPage(options) {
        if (options.groupSearch && options.search) {
            const { search, ...groupOptions } = options;
            const groupsByName = await findMatchingGroups(options, true);
            const matchedGroups = groupsByName.length ? groupsByName : await findMatchingGroups(options, false);
            if (!matchedGroups.length) return { items: [], total: 0 };

            options = { ...groupOptions, matchedGroups, namePriority: groupsByName.length ? undefined : search };
        }
        const { where, params } = productFilters(options);
        const [items, [[row]]] = await Promise.all([
            ProductModel.findAll(options),
            db.execute(`SELECT COUNT(*) AS total FROM products AS p ${where}`, params)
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
