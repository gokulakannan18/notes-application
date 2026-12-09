const ActivityLog = require("../models/ActivityLog");
const User = require("../models/User");

async function logActivity({
    actor = null,
    actorName = "",
    actorEmail = "",
    action,
    category = "notes",
    targetTitle = "",
    details = ""
}) {
    try {
        let finalName = actorName;
        let finalEmail = actorEmail;

        if (actor && (!finalName || !finalEmail)) {
            const user = await User.findById(actor).select("name email");
            if (user) {
                finalName = finalName || user.name || "";
                finalEmail = finalEmail || user.email || "";
            }
        }

        await ActivityLog.create({
            actor: actor || null,
            actorName: finalName || "System",
            actorEmail: finalEmail || "",
            action,
            category,
            targetTitle: targetTitle || "",
            details: details || ""
        });
    } catch (err) {
        console.log("Activity log error:", err.message);
    }
}

module.exports = {
    logActivity
};
