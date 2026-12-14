const HttpError = require('./http-error');

const PRODUCT_HOSTS = new Set(['shopee.vn', 'www.shopee.vn']);
const SHORT_HOSTS = new Set(['s.shopee.vn', 'vn.shp.ee', 'shp.ee']);
const ID_PATH = /^\/product\/([1-9]\d*)\/([1-9]\d*)$/;
const SLUG_PATH = /^\/[^/]*-i\.([1-9]\d*)\.([1-9]\d*)$/;
const BARE_HOST = /^(?:shopee\.vn|www\.shopee\.vn|s\.shopee\.vn|(?:vn\.)?shp\.ee)(?=[/:?#]|$)/i;

function parseProductLink(value) {
    try {
        const url = new URL(BARE_HOST.test(value) ? `https://${value}` : value);
        const productHost = PRODUCT_HOSTS.has(url.hostname);
        const shortHost = SHORT_HOSTS.has(url.hostname);
        if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.port ||
            (!productHost && !shortHost)) return null;

        const pathname = decodeURIComponent(url.pathname).replace(/\/+$/, '').normalize('NFC');
        const ids = productHost && (ID_PATH.exec(pathname) || SLUG_PATH.exec(pathname));
        if (!pathname || (shortHost && !/^\/[A-Za-z0-9_-]+$/.test(pathname))) return null;

        return {
            key: `${productHost ? 'shopee.vn' : url.hostname}${pathname}`,
            itemKey: ids ? `${ids[1]}:${ids[2]}` : null,
            short: shortHost
        };
    } catch {
        return null;
    }
}

function getSearchLink(value) {
    if (!BARE_HOST.test(value) && !/^(?:[a-z][\w+.-]*:\/\/|\/\/|https?:)/i.test(value)) return null;
    const link = parseProductLink(value);
    if (!link) throw new HttpError(400, 'Liên kết không hợp lệ. Hãy nhập link sản phẩm Shopee Việt Nam.');
    return link;
}

module.exports = { getSearchLink, parseProductLink };
