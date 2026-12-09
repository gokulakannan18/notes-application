const mongoose = require("mongoose");

const activityLogSchema = new mongoose.Schema({
    actor: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        default: null
    },
    actorName: {
        type: String,
        default: "System"
    },
    actorEmail: {
        type: String,
        default: ""
    },
    action: {
        type: String,
        required: true
    },
    category: {
        type: String,
        enum: ["auth", "notes", "sharing", "attachments", "reminders", "admin"],
        default: "notes"
    },
    targetTitle: {
        type: String,
        default: ""
    },
    details: {
        type: String,
        default: ""
    }
}, {
    timestamps: true
});

module.exports = mongoose.model("ActivityLog", activityLogSchema);
