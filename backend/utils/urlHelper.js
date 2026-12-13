function getRequestBaseUrl(req) {
    const origin = req.get("origin");
    if (origin && /^https?:\/\//i.test(origin)) {
        return origin.replace(/\/+$/, "");
    }

    const host = (req.get("x-forwarded-host") || req.get("host") || "").split(",")[0].trim();
    const proto = (req.get("x-forwarded-proto") || req.protocol || "http").split(",")[0].trim();
    return `${proto}://${host}`;
}

module.exports = {
    getRequestBaseUrl
};
