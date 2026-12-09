const User = require("../models/User");

async function isLoggedIn(req, res, next) {
    if (!req.session || !req.session.userId) {
        return res.status(401).json({
            message: "Please login first"
        });
    }

    try {
        const user = await User.findById(req.session.userId).select("name email role isActive");

        if (!user) {
            return res.status(401).json({
                message: "Session expired. Please login again"
            });
        }

        if (user.isActive === false) {
            req.session.destroy(() => {});
            return res.status(403).json({
                message: "Your account has been deactivated by an administrator"
            });
        }

        req.user = user;
        next();
    } catch (err) {
        res.status(500).json({
            message: "Unable to verify session"
        });
    }
}

module.exports = isLoggedIn;
