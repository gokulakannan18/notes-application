const express = require("express");
const router = express.Router();
const User = require("../models/User");
const Note = require("../models/Note");
const Category = require("../models/Category");
const Folder = require("../models/Folder");
const ActivityLog = require("../models/ActivityLog");
const { deleteFileFromDisk } = require("../middleware/uploadMiddleware");
const { logActivity } = require("../utils/activityLogger");

async function buildAdminData() {
    const [users, notes, totalCategories, totalFolders, activities] = await Promise.all([
        User.find().select("name email role isActive createdAt updatedAt").sort({ createdAt: -1 }),
        Note.find().populate("user", "name email").sort({ updatedAt: -1 }),
        Category.countDocuments(),
        Folder.countDocuments(),
        ActivityLog.find().sort({ createdAt: -1 }).limit(100)
    ]);

    const perUserStats = new Map();

    const stats = {
        totalUsers: users.length,
        activeUsers: users.filter(u => u.isActive !== false).length,
        inactiveUsers: users.filter(u => u.isActive === false).length,
        adminUsers: users.filter(u => (u.role || "user") === "admin").length,
        totalNotes: notes.length,
        activeNotes: 0,
        trashedNotes: 0,
        sharedNotes: 0,
        activeReminders: 0,
        sentReminders: 0,
        totalTasks: 0,
        completedTasks: 0,
        totalAttachments: 0,
        totalStorageBytes: 0,
        totalVersions: 0,
        totalCategories,
        totalFolders
    };

    notes.forEach(note => {
        const ownerId = note.user && note.user._id ? note.user._id.toString() : null;
        if (ownerId && !perUserStats.has(ownerId)) {
            perUserStats.set(ownerId, {
                totalNotes: 0,
                activeNotes: 0,
                trashedNotes: 0,
                sharedNotes: 0,
                attachmentsCount: 0,
                storageBytes: 0
            });
        }

        const uStats = ownerId ? perUserStats.get(ownerId) : null;
        if (uStats) {
            uStats.totalNotes++;
        }

        if (note.isTrashed) {
            stats.trashedNotes++;
            if (uStats) uStats.trashedNotes++;
        } else {
            stats.activeNotes++;
            if (uStats) uStats.activeNotes++;

            const tasks = Array.isArray(note.checklist) ? note.checklist : [];
            stats.totalTasks += tasks.length;
            stats.completedTasks += tasks.filter(t => t.completed).length;

            if (note.isReminderActive) {
                stats.activeReminders++;
            }
        }

        if (note.reminderEmailSent) {
            stats.sentReminders++;
        }

        const isShared = (note.sharedWith && note.sharedWith.length > 0) || (note.shareLink && note.shareLink.enabled);
        if (isShared) {
            stats.sharedNotes++;
            if (uStats) uStats.sharedNotes++;
        }

        const attachments = Array.isArray(note.attachments) ? note.attachments : [];
        stats.totalAttachments += attachments.length;
        const noteBytes = attachments.reduce((sum, att) => sum + (att.size || 0), 0);
        stats.totalStorageBytes += noteBytes;

        if (uStats) {
            uStats.attachmentsCount += attachments.length;
            uStats.storageBytes += noteBytes;
        }

        stats.totalVersions += Array.isArray(note.versions) ? note.versions.length : 0;
    });

    const formattedUsers = users.map(u => {
        const uStats = perUserStats.get(u._id.toString()) || {
            totalNotes: 0,
            activeNotes: 0,
            trashedNotes: 0,
            sharedNotes: 0,
            attachmentsCount: 0,
            storageBytes: 0
        };

        return {
            _id: u._id,
            name: u.name,
            email: u.email,
            role: u.role || "user",
            isActive: u.isActive !== false,
            createdAt: u.createdAt,
            updatedAt: u.updatedAt,
            ...uStats
        };
    });

    const recentNotes = notes.slice(0, 50).map(note => ({
        _id: note._id,
        title: note.title || "Untitled Note",
        category: note.category || "Personal",
        ownerName: note.user ? note.user.name : "Legacy / Unassigned",
        ownerEmail: note.user ? note.user.email : "",
        isTrashed: Boolean(note.isTrashed),
        isReminderActive: Boolean(note.isReminderActive),
        sharedCount: note.sharedWith ? note.sharedWith.length : 0,
        attachmentsCount: note.attachments ? note.attachments.length : 0,
        versionsCount: note.versions ? note.versions.length : 0,
        updatedAt: note.updatedAt,
        createdAt: note.createdAt
    }));

    return {
        stats,
        users: formattedUsers,
        recentNotes,
        activities
    };
}

router.get("/overview", async (req, res) => {
    try {
        const data = await buildAdminData();
        res.json(data);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

router.get("/users", async (req, res) => {
    try {
        const data = await buildAdminData();
        let list = data.users;

        const search = typeof req.query.search === "string" ? req.query.search.trim().toLowerCase() : "";
        const roleFilter = req.query.role;
        const statusFilter = req.query.status;

        if (search) {
            list = list.filter(u =>
                (u.name || "").toLowerCase().includes(search) ||
                (u.email || "").toLowerCase().includes(search)
            );
        }

        if (roleFilter === "admin" || roleFilter === "user") {
            list = list.filter(u => u.role === roleFilter);
        }

        if (statusFilter === "active") {
            list = list.filter(u => u.isActive);
        } else if (statusFilter === "inactive") {
            list = list.filter(u => !u.isActive);
        }

        res.json(list);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

router.patch("/users/:id", async (req, res) => {
    try {
        const targetUser = await User.findById(req.params.id).select("name email role isActive");

        if (!targetUser) {
            return res.status(404).json({ message: "User not found" });
        }

        const isSelf = targetUser._id.toString() === req.session.userId.toString();
        const nextRole = req.body.role !== undefined ? req.body.role : (targetUser.role || "user");
        const nextActive = req.body.isActive !== undefined ? Boolean(req.body.isActive) : (targetUser.isActive !== false);

        if (nextRole !== "user" && nextRole !== "admin") {
            return res.status(400).json({ message: "Invalid role. Must be 'user' or 'admin'" });
        }

        if (isSelf && (nextRole !== "admin" || !nextActive)) {
            return res.status(400).json({ message: "You cannot demote or deactivate your own admin account" });
        }

        const wasActiveAdmin = (targetUser.role || "user") === "admin" && targetUser.isActive !== false;
        const staysActiveAdmin = nextRole === "admin" && nextActive;

        if (wasActiveAdmin && !staysActiveAdmin) {
            const otherActiveAdmins = await User.countDocuments({
                _id: { $ne: targetUser._id },
                role: "admin",
                isActive: { $ne: false }
            });
            if (otherActiveAdmins === 0) {
                return res.status(400).json({ message: "At least one active admin account is required" });
            }
        }

        const changes = [];
        if ((targetUser.role || "user") !== nextRole) {
            changes.push(`role -> ${nextRole}`);
        }
        if ((targetUser.isActive !== false) !== nextActive) {
            changes.push(nextActive ? "activated" : "deactivated");
        }

        targetUser.role = nextRole;
        targetUser.isActive = nextActive;
        await targetUser.save();

        if (changes.length > 0) {
            await logActivity({
                actor: req.session.userId,
                actorName: req.user.name,
                actorEmail: req.user.email,
                action: "ADMIN_USER_UPDATED",
                category: "admin",
                targetTitle: targetUser.email,
                details: `Updated ${targetUser.email} (${changes.join(", ")})`
            });
        }

        res.json({
            message: "User updated successfully",
            user: {
                _id: targetUser._id,
                name: targetUser.name,
                email: targetUser.email,
                role: targetUser.role,
                isActive: targetUser.isActive
            }
        });
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

router.delete("/users/:id", async (req, res) => {
    try {
        const targetUser = await User.findById(req.params.id).select("name email role isActive");

        if (!targetUser) {
            return res.status(404).json({ message: "User not found" });
        }

        if (targetUser._id.toString() === req.session.userId.toString()) {
            return res.status(400).json({ message: "You cannot delete your own admin account" });
        }

        if ((targetUser.role || "user") === "admin" && targetUser.isActive !== false) {
            const otherActiveAdmins = await User.countDocuments({
                _id: { $ne: targetUser._id },
                role: "admin",
                isActive: { $ne: false }
            });
            if (otherActiveAdmins === 0) {
                return res.status(400).json({ message: "At least one active admin account is required" });
            }
        }

        const ownedNotes = await Note.find({ user: targetUser._id });
        ownedNotes.forEach(note => {
            if (Array.isArray(note.attachments)) {
                note.attachments.forEach(att => deleteFileFromDisk(att.filename));
            }
        });

        await Note.deleteMany({ user: targetUser._id });
        await Category.deleteMany({ user: targetUser._id });
        await Folder.deleteMany({ user: targetUser._id });
        await Category.updateMany({ hiddenBy: targetUser._id }, { $pull: { hiddenBy: targetUser._id } });
        await Folder.updateMany({ hiddenBy: targetUser._id }, { $pull: { hiddenBy: targetUser._id } });
        await Note.updateMany(
            { "sharedWith.user": targetUser._id },
            { $pull: { sharedWith: { user: targetUser._id } } }
        );
        await User.findByIdAndDelete(targetUser._id);

        await logActivity({
            actor: req.session.userId,
            actorName: req.user.name,
            actorEmail: req.user.email,
            action: "ADMIN_USER_DELETED",
            category: "admin",
            targetTitle: targetUser.email,
            details: `Deleted user ${targetUser.email} and ${ownedNotes.length} owned note(s)`
        });

        res.json({
            message: "User deleted successfully",
            deletedNotesCount: ownedNotes.length
        });
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

router.get("/activities", async (req, res) => {
    try {
        const query = {};
        if (req.query.category && req.query.category !== "all") {
            query.category = req.query.category;
        }

        let activities = await ActivityLog.find(query).sort({ createdAt: -1 }).limit(100);
        const search = typeof req.query.search === "string" ? req.query.search.trim().toLowerCase() : "";

        if (search) {
            activities = activities.filter(item =>
                (item.actorName || "").toLowerCase().includes(search) ||
                (item.actorEmail || "").toLowerCase().includes(search) ||
                (item.action || "").toLowerCase().includes(search) ||
                (item.targetTitle || "").toLowerCase().includes(search) ||
                (item.details || "").toLowerCase().includes(search)
            );
        }

        res.json(activities);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;
