const express = require("express");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const router = express.Router();
const Note = require("../models/Note");
const User = require("../models/User");
const transporter = require("../config/mailer");
const { uploadsDir, handleAttachmentUpload, deleteFileFromDisk } = require("../middleware/uploadMiddleware");
const { logActivity } = require("../utils/activityLogger");
const { getRequestBaseUrl } = require("../utils/urlHelper");

function getUserAccess(note, userId) {
    if (!note.user || !userId) {
        return { isOwner: false, canEdit: false, canView: false, role: null };
    }

    if (note.user.toString() === userId.toString()) {
        return { isOwner: true, canEdit: true, canView: true, role: "owner" };
    }

    const shareEntry = (note.sharedWith || []).find(
        entry => entry.user && userId && entry.user.toString() === userId.toString()
    );

    if (!shareEntry) {
        return { isOwner: false, canEdit: false, canView: false, role: null };
    }

    return {
        isOwner: false,
        canEdit: shareEntry.role === "editor",
        canView: true,
        role: shareEntry.role
    };
}

async function createVersionSnapshot(note, userId) {
    const editor = userId ? await User.findById(userId) : null;
    return {
        title: note.title,
        description: note.description || "",
        category: note.category || "Personal",
        tags: [...(note.tags || [])],
        checklist: (note.checklist || []).map(item => ({
            text: item.text,
            completed: Boolean(item.completed),
            dueDate: item.dueDate || ""
        })),
        savedBy: userId || null,
        savedByName: editor ? editor.name : "",
        savedAt: new Date()
    };
}

function normalizeVersionContent(item) {
    return {
        title: typeof item.title === "string" ? item.title.trim() : "",
        description: typeof item.description === "string" ? item.description.trim() : "",
        category: typeof item.category === "string" && item.category.trim() ? item.category.trim() : "Personal",
        tags: Array.isArray(item.tags)
            ? item.tags.map(tag => String(tag).trim()).filter(Boolean)
            : [],
        checklist: Array.isArray(item.checklist)
            ? item.checklist.map(task => ({
                text: typeof task.text === "string" ? task.text.trim() : "",
                completed: Boolean(task.completed),
                dueDate: typeof task.dueDate === "string" ? task.dueDate.trim() : ""
            }))
            : []
    };
}

function isSameVersionContent(first, second) {
    const a = normalizeVersionContent(first);
    const b = normalizeVersionContent(second);

    return (
        a.title === b.title &&
        a.description === b.description &&
        a.category === b.category &&
        JSON.stringify(a.tags) === JSON.stringify(b.tags) &&
        JSON.stringify(a.checklist) === JSON.stringify(b.checklist)
    );
}

function hasContentChanged(existingNote, updateData) {
    const current = normalizeVersionContent(existingNote);
    const next = normalizeVersionContent({
        title: updateData.title !== undefined ? updateData.title : current.title,
        description: updateData.description !== undefined ? updateData.description : current.description,
        category: updateData.category !== undefined ? updateData.category : current.category,
        tags: updateData.tags !== undefined ? updateData.tags : current.tags,
        checklist: updateData.checklist !== undefined ? updateData.checklist : current.checklist
    });

    return !isSameVersionContent(current, next);
}

function isNewVersionSnapshot(versions, snapshot) {
    if (!Array.isArray(versions)) {
        return true;
    }
    return !versions.some(version => isSameVersionContent(version, snapshot));
}

function isValidFutureReminder(reminderAt) {
    const timestamp = new Date(reminderAt).getTime();
    return !Number.isNaN(timestamp) && timestamp > Date.now();
}

function cleanChecklist(checklist) {
    if (!Array.isArray(checklist)) {
        return [];
    }
    return checklist
        .map(item => {
            const cleaned = {
                text: typeof item.text === "string" ? item.text.trim() : "",
                completed: Boolean(item.completed),
                dueDate: typeof item.dueDate === "string" ? item.dueDate.trim() : ""
            };

            if (item._id) {
                cleaned._id = item._id;
            }

            return cleaned;
        })
        .filter(item => item.text !== "");
}

router.post("/", async (req, res) => {
    try {
        const {
            title,
            description,
            category,
            folder,
            tags,
            reminderAt,
            isReminderActive,
            reminderTimeZone,
            checklist
        } = req.body;

        const cleanedChecklist = cleanChecklist(checklist);
        const trimmedDescription = typeof description === "string" ? description.trim() : "";

        if (!trimmedDescription && cleanedChecklist.length === 0 && !req.body.hasPendingAttachments) {
            return res.status(400).json({ message: "Description, checklist task, or attachment is required" });
        }

        if (isReminderActive) {
            if (!reminderAt || Number.isNaN(new Date(reminderAt).getTime())) {
                return res.status(400).json({ message: "Please select a valid reminder date and time" });
            }
            if (!isValidFutureReminder(reminderAt)) {
                return res.status(400).json({ message: "Reminder date and time cannot be in the past" });
            }
        }

        const note = await Note.create({
            title,
            description: trimmedDescription,
            category,
            folder,
            tags: tags || [],
            reminderAt: reminderAt || null,
            isReminderActive: isReminderActive || false,
            isReminderCompleted: false,
            reminderEmailSent: false,
            user: req.session.userId,
            reminderUser: isReminderActive ? req.session.userId : null,
            reminderTimeZone: (isReminderActive && typeof reminderTimeZone === "string") ? reminderTimeZone.trim() : "",
            checklist: cleanedChecklist
        });

        await logActivity({
            actor: req.session.userId,
            action: "NOTE_CREATED",
            category: "notes",
            targetTitle: note.title,
            details: `Created note "${note.title}"`
        });

        res.status(201).json(note);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

router.post("/share/accept", async (req, res) => {
    try {
        const token = typeof req.body.token === "string" ? req.body.token.trim() : "";

        if (!token) {
            return res.status(400).json({ message: "Share token is required" });
        }

        const note = await Note.findOne({
            "shareLink.token": token,
            "shareLink.enabled": true
        });

        if (!note) {
            return res.status(404).json({ message: "Share link is invalid or has been revoked" });
        }

        const user = await User.findById(req.session.userId);
        if (!user) {
            return res.status(401).json({ message: "User not found" });
        }

        if (note.user && note.user.toString() === user._id.toString()) {
            return res.json({ note, role: "owner" });
        }

        const existingShare = note.sharedWith.find(
            entry => entry.user.toString() === user._id.toString()
        );

        const linkRole = note.shareLink.role === "editor" ? "editor" : "viewer";

        if (existingShare) {
            if (linkRole === "editor" && existingShare.role === "viewer") {
                existingShare.role = "editor";
            }
        } else {
            note.sharedWith.push({
                user: user._id,
                email: user.email,
                name: user.name,
                role: linkRole,
                viaLink: true
            });
        }

        await note.save();
        await logActivity({
            actor: req.session.userId,
            action: "NOTE_SHARED",
            category: "sharing",
            targetTitle: note.title,
            details: `Joined shared note "${note.title}" via link as ${existingShare ? existingShare.role : linkRole}`
        });
        res.json({ note, role: existingShare ? existingShare.role : linkRole });
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

router.get("/", async (req, res) => {
    try {
        const notes = await Note.find({
            $or: [
                { user: req.session.userId },
                { "sharedWith.user": req.session.userId, isTrashed: { $ne: true } }
            ]
        }).sort({ isPinned: -1, updatedAt: -1 });
        res.json(notes);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

router.delete("/trash/empty", async (req, res) => {
    try {
        const trashedNotes = await Note.find({
            isTrashed: true,
            user: req.session.userId
        });

        trashedNotes.forEach(note => {
            if (Array.isArray(note.attachments)) {
                note.attachments.forEach(att => deleteFileFromDisk(att.filename));
            }
        });

        await Note.deleteMany({
            _id: { $in: trashedNotes.map(n => n._id) }
        });

        await logActivity({
            actor: req.session.userId,
            action: "TRASH_EMPTIED",
            category: "notes",
            details: `Emptied Trash (${trashedNotes.length} note(s) permanently deleted)`
        });

        res.json({ message: "Trash emptied successfully", deletedCount: trashedNotes.length });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});
router.get("/:id", async (req, res) => {
    try {
        const note = await Note.findById(req.params.id);

        if (!note) {
            return res.status(404).json({ message: "Note not found" });
        }

        const access = getUserAccess(note, req.session.userId);
        if (!access.canView) {
            return res.status(403).json({ message: "You do not have access to this note" });
        }

        res.json(note);
    } catch (err) {
        res.status(400).json({ message: "Invalid note ID" });
    }
});

router.put("/:id", async (req, res) => {
    try {
        const existingNote = await Note.findById(req.params.id);

        if (!existingNote) {
            return res.status(404).json({ message: "Note not found" });
        }

        const access = getUserAccess(existingNote, req.session.userId);
        if (!access.canEdit) {
            return res.status(403).json({ message: "You only have view permission for this note" });
        }

        if (existingNote.isTrashed) {
            return res.status(400).json({ message: "Restore note from Trash before editing" });
        }

        const updateData = {
            ...req.body
        };

        delete updateData.user;
        delete updateData.reminderUser;
        delete updateData.reminderEmailSent;
        delete updateData.attachments;
        delete updateData.sharedWith;
        delete updateData.shareLink;
        delete updateData.versions;
        delete updateData.isTrashed;
        delete updateData.trashedAt;

        if (!existingNote.user && req.session.userId) {
            updateData.user = req.session.userId;
        }

        if (Array.isArray(req.body.tags)) {
            updateData.tags = req.body.tags
                .map(tag => tag.trim())
                .filter(tag => tag !== "");
        }

        if (req.body.isReminderCompleted === true) {
            updateData.isReminderActive = false;
            updateData.isReminderCompleted = true;
            updateData.reminderUser = existingNote.reminderUser || existingNote.user || req.session.userId;
            delete updateData.reminderAt;
        } else if (req.body.isReminderActive === false) {
            if (existingNote.isReminderCompleted && req.body.isReminderCompleted === undefined) {
                updateData.isReminderCompleted = true;
                updateData.reminderAt = existingNote.reminderAt;
            } else {
                updateData.isReminderCompleted = false;
                updateData.reminderAt = null;
                updateData.reminderUser = null;
                updateData.reminderTimeZone = "";
                updateData.reminderEmailSent = false;
            }
        } else if (req.body.isReminderActive === true) {
            if (!req.body.reminderAt) {
                return res.status(400).json({ message: "Please select both reminder date and time" });
            }

            const oldTime = existingNote.reminderAt
                ? new Date(existingNote.reminderAt).getTime()
                : null;
            const newTime = new Date(req.body.reminderAt).getTime();

            if (Number.isNaN(newTime)) {
                return res.status(400).json({ message: "Invalid reminder date and time" });
            }

            if ((!existingNote.isReminderActive || oldTime !== newTime) && !isValidFutureReminder(req.body.reminderAt)) {
                return res.status(400).json({ message: "Reminder date and time cannot be in the past" });
            }

            updateData.isReminderCompleted = false;
            updateData.reminderUser = existingNote.reminderUser || existingNote.user || req.session.userId;
            if (typeof req.body.reminderTimeZone === "string" && req.body.reminderTimeZone.trim()) {
                updateData.reminderTimeZone = req.body.reminderTimeZone.trim();
            } else {
                updateData.reminderTimeZone = existingNote.reminderTimeZone || "";
            }

            if (!existingNote.isReminderActive || oldTime !== newTime) {
                updateData.reminderEmailSent = false;
            }
        }

        if (Array.isArray(req.body.checklist)) {
            updateData.checklist = cleanChecklist(req.body.checklist);
        }

        if (hasContentChanged(existingNote, updateData)) {
            const snapshot = await createVersionSnapshot(existingNote, req.session.userId);
            if (isNewVersionSnapshot(existingNote.versions, snapshot)) {
                updateData.versions = [...(existingNote.versions || []), snapshot].slice(-20);
            }
        }

        const note = await Note.findByIdAndUpdate(
            req.params.id,
            updateData,
            { new: true, runValidators: true }
        );

        await logActivity({
            actor: req.session.userId,
            action: "NOTE_UPDATED",
            category: "notes",
            targetTitle: note.title,
            details: `Updated note "${note.title}"`
        });

        res.json(note);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

router.delete("/:id", async (req, res) => {
    try {
        const existingNote = await Note.findById(req.params.id);

        if (!existingNote) {
            return res.status(404).json({ message: "Note not found" });
        }

        const access = getUserAccess(existingNote, req.session.userId);
        if (!access.isOwner) {
            return res.status(403).json({ message: "Only the note owner can delete this note" });
        }

        const note = await Note.findByIdAndDelete(req.params.id);

        if (Array.isArray(note.attachments)) {
            note.attachments.forEach(att => deleteFileFromDisk(att.filename));
        }

        await logActivity({
            actor: req.session.userId,
            action: "NOTE_DELETED",
            category: "notes",
            targetTitle: note.title,
            details: `Permanently deleted note "${note.title}"`
        });

        res.json({ message: "Note deleted successfully" });
    } catch (err) {
        res.status(400).json({ message: "Invalid note ID" });
    }
});

router.patch("/:id/pin", async (req, res) => {
    try {
        const note = await Note.findById(req.params.id);
        if (!note) {
            return res.status(404).json({ message: "Note not found" });
        }
        if (!getUserAccess(note, req.session.userId).canEdit) {
            return res.status(403).json({ message: "You only have view permission for this note" });
        }
        if (note.isTrashed) {
            return res.status(400).json({ message: "Restore note from Trash before modifying it" });
        }
        note.isPinned = !note.isPinned;
        await note.save();

        res.json(note);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

router.patch("/:id/favorite", async (req, res) => {
    try {
        const note = await Note.findById(req.params.id);

        if (!note) {
            return res.status(404).json({ message: "Note not found" });
        }

        if (!getUserAccess(note, req.session.userId).canEdit) {
            return res.status(403).json({ message: "You only have view permission for this note" });
        }

        if (note.isTrashed) {
            return res.status(400).json({ message: "Restore note from Trash before modifying it" });
        }

        note.isFavorite = !note.isFavorite;
        await note.save();

        res.json(note);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

router.patch("/:id/archive", async (req, res) => {
    try {
        const note = await Note.findById(req.params.id);

        if (!note) {
            return res.status(404).json({ message: "Note not found" });
        }

        if (!getUserAccess(note, req.session.userId).canEdit) {
            return res.status(403).json({ message: "You only have view permission for this note" });
        }

        if (note.isTrashed) {
            return res.status(400).json({ message: "Restore note from Trash before modifying it" });
        }

        note.isArchived = !note.isArchived;
        await note.save();

        res.json(note);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});
router.post("/:id/checklist", async (req, res) => {
    try {
        const text = typeof req.body.text === "string" ? req.body.text.trim() : "";

        if (!text) {
            return res.status(400).json({ message: "Task text is required" });
        }

        const note = await Note.findById(req.params.id);

        if (!note) {
            return res.status(404).json({ message: "Note not found" });
        }

        if (!getUserAccess(note, req.session.userId).canEdit) {
            return res.status(403).json({ message: "You only have view permission for this note" });
        }
        if (note.isTrashed) {
            return res.status(400).json({ message: "Restore note from Trash before modifying tasks" });
        }
        note.checklist.push({
            text,
            completed: Boolean(req.body.completed),
            dueDate: typeof req.body.dueDate === "string" ? req.body.dueDate.trim() : ""
        });

        await note.save();
        res.status(201).json(note);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});
router.patch("/:id/checklist/:taskId", async (req, res) => {
    try {
        const note = await Note.findById(req.params.id);

        if (!note) {
            return res.status(404).json({ message: "Note not found" });
        }

        if (!getUserAccess(note, req.session.userId).canEdit) {
            return res.status(403).json({ message: "You only have view permission for this note" });
        }

        if (note.isTrashed) {
            return res.status(400).json({ message: "Restore note from Trash before modifying tasks" });
        }

        const task = note.checklist.id(req.params.taskId);

        if (!task) {
            return res.status(404).json({ message: "Task not found" });
        }

        if (req.body.text !== undefined) {
            const trimmedText = typeof req.body.text === "string" ? req.body.text.trim() : "";

            if (!trimmedText) {
                return res.status(400).json({ message: "Task text cannot be empty" });
            }

            task.text = trimmedText;
        }

        if (req.body.completed !== undefined) {
            task.completed = Boolean(req.body.completed);
        }

        if (req.body.dueDate !== undefined) {
            task.dueDate = typeof req.body.dueDate === "string" ? req.body.dueDate.trim() : "";
        }

        await note.save();
        res.json(note);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});
router.delete("/:id/checklist/:taskId", async (req, res) => {
    try {
        const note = await Note.findById(req.params.id);

        if (!note) {
            return res.status(404).json({ message: "Note not found" });
        }

        if (!getUserAccess(note, req.session.userId).canEdit) {
            return res.status(403).json({ message: "You only have view permission for this note" });
        }

        if (note.isTrashed) {
            return res.status(400).json({ message: "Restore note from Trash before modifying tasks" });
        }

        const task = note.checklist.id(req.params.taskId);

        if (!task) {
            return res.status(404).json({ message: "Task not found" });
        }

        note.checklist.pull(req.params.taskId);
        await note.save();
        res.json(note);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});
router.post("/:id/attachments", handleAttachmentUpload, async (req, res) => {
    try {
        if (!req.files || req.files.length === 0) {
            return res.status(400).json({ message: "Please select at least one file" });
        }

        const note = await Note.findById(req.params.id);

        if (!note) {
            req.files.forEach(file => deleteFileFromDisk(file.filename));
            return res.status(404).json({ message: "Note not found" });
        }

        if (!getUserAccess(note, req.session.userId).canEdit) {
            req.files.forEach(file => deleteFileFromDisk(file.filename));
            return res.status(403).json({ message: "You only have view permission for this note" });
        }
        if (note.isTrashed) {
            req.files.forEach(file => deleteFileFromDisk(file.filename));
            return res.status(400).json({ message: "Restore note from Trash before adding attachments" });
        }
        req.files.forEach(file => {
            note.attachments.push({
                originalName: file.originalname,
                filename: file.filename,
                mimeType: file.mimetype,
                size: file.size,
                uploadedBy: req.session.userId || null
            });
        });

        await note.save();
        await logActivity({
            actor: req.session.userId,
            action: "ATTACHMENT_UPLOADED",
            category: "attachments",
            targetTitle: note.title,
            details: `Uploaded ${req.files.length} attachment(s) to "${note.title}"`
        });
        res.status(201).json(note);
    } catch (err) {
        if (req.files) {
            req.files.forEach(file => deleteFileFromDisk(file.filename));
        }
        res.status(400).json({ message: err.message });
    }
});

router.get("/:id/attachments/:attachmentId", async (req, res) => {
    try {
        const note = await Note.findById(req.params.id);

        if (!note) {
            return res.status(404).json({ message: "Note not found" });
        }

        if (!getUserAccess(note, req.session.userId).canView) {
            return res.status(403).json({ message: "You do not have access to this attachment" });
        }

        const attachment = note.attachments.id(req.params.attachmentId);

        if (!attachment) {
            return res.status(404).json({ message: "Attachment not found" });
        }

        const filePath = path.join(uploadsDir, path.basename(attachment.filename));

        if (!fs.existsSync(filePath)) {
            return res.status(404).json({ message: "File not found on server" });
        }

        if (req.query.download === "1" || req.query.download === "true") {
            return res.download(filePath, attachment.originalName);
        }

        const safeName = attachment.originalName.replace(/["\r\n]/g, "_");
        res.setHeader("Content-Type", attachment.mimeType);
        res.setHeader("Content-Disposition", `inline; filename="${safeName}"`);
        return res.sendFile(filePath);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

router.delete("/:id/attachments/:attachmentId", async (req, res) => {
    try {
        const note = await Note.findById(req.params.id);

        if (!note) {
            return res.status(404).json({ message: "Note not found" });
        }

        if (!getUserAccess(note, req.session.userId).canEdit) {
            return res.status(403).json({ message: "You only have view permission for this note" });
        }

        if (note.isTrashed) {
            return res.status(400).json({ message: "Restore note from Trash before deleting attachments" });
        }

        const attachment = note.attachments.id(req.params.attachmentId);

        if (!attachment) {
            return res.status(404).json({ message: "Attachment not found" });
        }

        const filename = attachment.filename;
        note.attachments.pull(req.params.attachmentId);
        await note.save();
        deleteFileFromDisk(filename);

        res.json(note);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});
// Note sharing routes (owner only)
router.post("/:id/share/email", async (req, res) => {
    try {
        const email = typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : "";
        const role = req.body.role === "editor" ? "editor" : "viewer";

        if (!email) {
            return res.status(400).json({ message: "Email address is required" });
        }

        const note = await Note.findById(req.params.id);
        if (!note) {
            return res.status(404).json({ message: "Note not found" });
        }

        if (!getUserAccess(note, req.session.userId).isOwner) {
            return res.status(403).json({ message: "Only the note owner can share this note" });
        }

        const targetUser = await User.findOne({ email });
        if (!targetUser) {
            return res.status(404).json({ message: "No registered user found with that email" });
        }

        if (note.user && targetUser._id.toString() === note.user.toString()) {
            return res.status(400).json({ message: "You already own this note" });
        }

        const existing = note.sharedWith.find(
            entry => entry.user.toString() === targetUser._id.toString()
        );

        if (existing) {
            existing.role = role;
            existing.viaLink = false;
        } else {
            note.sharedWith.push({
                user: targetUser._id,
                email: targetUser.email,
                name: targetUser.name,
                role,
                viaLink: false
            });
        }

        await note.save();

        await logActivity({
            actor: req.session.userId,
            action: "NOTE_SHARED",
            category: "sharing",
            targetTitle: note.title,
            details: `Shared "${note.title}" with ${targetUser.email} (${role})`
        });

        if (transporter.isConfigured()) {
            const owner = await User.findById(req.session.userId);
            const ownerName = owner ? owner.name : "A user";
            const noteLink = `${getRequestBaseUrl(req)}/index.html`;

            try {
                await transporter.sendMail({
                    from: `"Notes App" <${process.env.EMAIL_USER}>`,
                    to: targetUser.email,
                    subject: `${ownerName} shared a note with you: ${note.title}`,
                    text: `Hello ${targetUser.name},\n\n${ownerName} shared the note "${note.title}" with you as ${role}.\n\nLog in to view it: ${noteLink}\n\n- Notes App`
                });
            } catch (mailErr) {
                console.log("Share notification email skipped:", mailErr.message);
            }
        }

        res.json(note);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

router.patch("/:id/share/user/:userId", async (req, res) => {
    try {
        const role = req.body.role === "editor" ? "editor" : "viewer";
        const note = await Note.findById(req.params.id);

        if (!note) {
            return res.status(404).json({ message: "Note not found" });
        }

        if (!getUserAccess(note, req.session.userId).isOwner) {
            return res.status(403).json({ message: "Only the note owner can update permissions" });
        }

        const entry = note.sharedWith.find(
            item => item.user.toString() === req.params.userId
        );

        if (!entry) {
            return res.status(404).json({ message: "Shared user not found" });
        }

        entry.role = role;
        await note.save();
        res.json(note);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

router.delete("/:id/share/user/:userId", async (req, res) => {
    try {
        const note = await Note.findById(req.params.id);

        if (!note) {
            return res.status(404).json({ message: "Note not found" });
        }

        if (!getUserAccess(note, req.session.userId).isOwner) {
            return res.status(403).json({ message: "Only the note owner can revoke access" });
        }

        note.sharedWith = note.sharedWith.filter(
            item => item.user.toString() !== req.params.userId
        );

        await note.save();
        res.json(note);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

router.post("/:id/share/link", async (req, res) => {
    try {
        const role = req.body.role === "editor" ? "editor" : "viewer";
        const note = await Note.findById(req.params.id);

        if (!note) {
            return res.status(404).json({ message: "Note not found" });
        }

        if (!getUserAccess(note, req.session.userId).isOwner) {
            return res.status(403).json({ message: "Only the note owner can manage share links" });
        }

        const needNewToken = !note.shareLink?.token || req.body.regenerate;
        note.shareLink = {
            token: needNewToken ? crypto.randomBytes(24).toString("hex") : note.shareLink.token,
            enabled: true,
            role
        };

        await note.save();
        res.json(note);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

router.delete("/:id/share/link", async (req, res) => {
    try {
        const note = await Note.findById(req.params.id);

        if (!note) {
            return res.status(404).json({ message: "Note not found" });
        }

        if (!getUserAccess(note, req.session.userId).isOwner) {
            return res.status(403).json({ message: "Only the note owner can revoke share links" });
        }

        note.shareLink = {
            token: null,
            enabled: false,
            role: "viewer"
        };

        note.sharedWith = note.sharedWith.filter(entry => !entry.viaLink);

        await note.save();
        res.json(note);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// Trash management routes (owner only)
router.patch("/:id/trash", async (req, res) => {
    try {
        const note = await Note.findById(req.params.id);

        if (!note) {
            return res.status(404).json({ message: "Note not found" });
        }

        if (!getUserAccess(note, req.session.userId).isOwner) {
            return res.status(403).json({ message: "Only the note owner can move this note to Trash" });
        }

        note.isTrashed = true;
        note.trashedAt = new Date();
        note.isPinned = false;
        await note.save();

        await logActivity({
            actor: req.session.userId,
            action: "NOTE_TRASHED",
            category: "notes",
            targetTitle: note.title,
            details: `Moved note "${note.title}" to Trash`
        });

        res.json(note);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

router.patch("/:id/restore", async (req, res) => {
    try {
        const note = await Note.findById(req.params.id);

        if (!note) {
            return res.status(404).json({ message: "Note not found" });
        }

        if (!getUserAccess(note, req.session.userId).isOwner) {
            return res.status(403).json({ message: "Only the note owner can restore this note" });
        }

        note.isTrashed = false;
        note.trashedAt = null;
        await note.save();

        await logActivity({
            actor: req.session.userId,
            action: "NOTE_RESTORED",
            category: "notes",
            targetTitle: note.title,
            details: `Restored note "${note.title}" from Trash`
        });

        res.json(note);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// Version history routes
router.get("/:id/versions", async (req, res) => {
    try {
        const note = await Note.findById(req.params.id);

        if (!note) {
            return res.status(404).json({ message: "Note not found" });
        }

        if (!getUserAccess(note, req.session.userId).canView) {
            return res.status(403).json({ message: "You do not have access to this note" });
        }

        const versions = [...(note.versions || [])].reverse();
        res.json(versions);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

router.post("/:id/versions/:versionId/restore", async (req, res) => {
    try {
        const note = await Note.findById(req.params.id);

        if (!note) {
            return res.status(404).json({ message: "Note not found" });
        }

        if (!getUserAccess(note, req.session.userId).canEdit) {
            return res.status(403).json({ message: "You only have view permission for this note" });
        }

        if (note.isTrashed) {
            return res.status(400).json({ message: "Restore note from Trash before restoring a version" });
        }

        const targetVersion = note.versions.id(req.params.versionId);

        if (!targetVersion) {
            return res.status(404).json({ message: "Version not found" });
        }

        if (!hasContentChanged(note, targetVersion)) {
            return res.json(note);
        }

        const currentSnapshot = await createVersionSnapshot(note, req.session.userId);
        if (isNewVersionSnapshot(note.versions, currentSnapshot)) {
            note.versions = [...(note.versions || []), currentSnapshot].slice(-20);
        }

        note.title = targetVersion.title;
        note.description = targetVersion.description || "";
        note.category = targetVersion.category || "Personal";
        note.tags = [...(targetVersion.tags || [])];
        note.checklist = (targetVersion.checklist || []).map(item => ({
            text: item.text,
            completed: Boolean(item.completed),
            dueDate: item.dueDate || ""
        }));

        await note.save();
        await logActivity({
            actor: req.session.userId,
            action: "VERSION_RESTORED",
            category: "notes",
            targetTitle: note.title,
            details: `Restored earlier version of "${note.title}"`
        });
        res.json(note);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

router.delete("/:id/versions/:versionId", async (req, res) => {
    try {
        const note = await Note.findById(req.params.id);

        if (!note) {
            return res.status(404).json({ message: "Note not found" });
        }

        if (!getUserAccess(note, req.session.userId).canEdit) {
            return res.status(403).json({ message: "You only have view permission for this note" });
        }

        if (note.isTrashed) {
            return res.status(400).json({ message: "Restore note from Trash before deleting a version" });
        }

        const targetVersion = note.versions.id(req.params.versionId);

        if (!targetVersion) {
            return res.status(404).json({ message: "Version not found" });
        }

        note.versions.pull(req.params.versionId);
        await note.save();
        await logActivity({
            actor: req.session.userId,
            action: "VERSION_DELETED",
            category: "notes",
            targetTitle: note.title,
            details: `Deleted a saved version from "${note.title}"`
        });
        res.json(note);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

module.exports = router;
