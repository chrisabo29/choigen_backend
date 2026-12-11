class User {
    constructor({
        id = null,
        full_name,
        email,
        password = null,
        role = 'USER',
        created_at = null,
        updated_at = null
    }) {
        this.id = id;
        this.full_name = full_name;
        this.email = email;
        this.password = password;
        this.role = role;
        this.created_at = created_at;
        this.updated_at = updated_at;
    }
}

module.exports = User;