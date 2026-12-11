const { randomInt } = require('node:crypto');

function generateOtp() {
    return String(randomInt(1_000_000)).padStart(6, '0');
}

module.exports = { generateOtp };
