class ProductRating {
    constructor({
        id = null,
        product_id,
        average_rating = 0.00,
        total_reviews = 0,
        five_star = 0,
        four_star = 0,
        three_star = 0,
        two_star = 0,
        one_star = 0,
        updated_at = null,

        // Đối tượng liên kết (nếu được JOIN)
        product = null
    }) {
        this.id = id;
        this.product_id = product_id;
        this.average_rating = average_rating;
        this.total_reviews = total_reviews;
        this.five_star = five_star;
        this.four_star = four_star;
        this.three_star = three_star;
        this.two_star = two_star;
        this.one_star = one_star;
        this.updated_at = updated_at;

        this.product = product;
    }
}

module.exports = ProductRating;