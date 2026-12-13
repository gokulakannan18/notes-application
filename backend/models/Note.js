
const mongoose = require("mongoose");

const checklistItemSchema = new mongoose.Schema({
    text: {
        type: String,
        required: true,
        trim: true
    },
    completed: {
        type: Boolean,
        default: false
    },
    dueDate: {
        type: String,
        default: ""
    }
});

const attachmentSchema = new mongoose.Schema({
    originalName: {
        type: String,
        required: true
    },
    filename: {
        type: String,
        required: true
    },
    mimeType: {
        type: String,
        required: true
    },
    size: {
        type: Number,
        required: true
    },
    uploadedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        default: null
    },
    uploadedAt: {
        type: Date,
        default: Date.now
    }
});

const versionSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true
    },
    description: {
        type: String,
        default: ""
    },
    category: {
        type: String,
        default: "Personal"
    },
    tags: {
        type: [String],
        default: []
    },
    checklist: {
        type: [checklistItemSchema],
        default: []
    },
    savedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        default: null
    },
    savedByName: {
        type: String,
        default: ""
    },
    savedAt: {
        type: Date,
        default: Date.now
    }
});
const noteSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true
    },
    description: {
        type: String,
        default: ""
    },
    category: {
        type: String,
        default: "Personal"
    },
    isPinned: {
        type: Boolean,
        default: false
    },
    isFavorite: {
        type: Boolean,
        default: false
    },
    isArchived: {
        type: Boolean,
        default: false
    },
    isTrashed: {
        type: Boolean,
        default: false
    },
    trashedAt: {
        type: Date,
        default: null
    },
    folder: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Folder",
        default: null
    },
    tags: {
        type: [String],
        default: []
    },
    reminderAt: {
        type: Date,
        default: null
    },
    isReminderActive: {
        type: Boolean,
        default: false
    },
    isReminderCompleted: {
        type: Boolean,
        default: false
    },
    reminderEmailSent: {
        type: Boolean,
        default: false
    },
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        default: null
    },
    reminderUser: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        default: null
    },
    reminderTimeZone: {
        type: String,
        default: ""
    },
    checklist: {
        type: [checklistItemSchema],
        default: []
    },
    attachments: {
        type: [attachmentSchema],
        default: []
    },
    versions: {
        type: [versionSchema],
        default: []
    },
    sharedWith: {
        type: [
            {
                user: {
                    type: mongoose.Schema.Types.ObjectId,
                    ref: "User",
                    required: true
                },
                email: {
                    type: String,
                    required: true
                },
                name: {
                    type: String,
                    default: ""
                },
                role: {
                    type: String,
                    enum: ["viewer", "editor"],
                    default: "viewer"
                },
                viaLink: {
                    type: Boolean,
                    default: false
                }
            }
        ],
        default: []
    },
    shareLink: {
        token: {
            type: String,
            default: null
        },
        enabled: {
            type: Boolean,
            default: false
        },
        role: {
            type: String,
            enum: ["viewer", "editor"],
            default: "viewer"
        }
    }
}, {
    timestamps: true
});

module.exports = mongoose.model("Note", noteSchema);