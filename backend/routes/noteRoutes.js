const express = require("express");
const router = express.Router();
const Note = require("../models/Note");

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
            checklist
        } = req.body;

        const cleanedChecklist = cleanChecklist(checklist);
        const trimmedDescription = typeof description === "string" ? description.trim() : "";

        if (!trimmedDescription && cleanedChecklist.length === 0) {
            return res.status(400).json({ message: "Description or at least one checklist task is required" });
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
            checklist: cleanedChecklist
        });

        res.status(201).json(note);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

router.get("/", async (req, res) => {
    try{
        const notes = await Note.find().sort({ isPinned: -1, updatedAt: -1 });
        res.json(notes);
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

        const updateData = {
            ...req.body
        };

        delete updateData.user;
        delete updateData.reminderUser;
        delete updateData.reminderEmailSent;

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
                updateData.reminderEmailSent = false;
            }
        } else if (req.body.isReminderActive === true && req.body.reminderAt) {
            const oldTime = existingNote.reminderAt
                ? new Date(existingNote.reminderAt).getTime()
                : null;
            const newTime = new Date(req.body.reminderAt).getTime();

            updateData.isReminderCompleted = false;
            updateData.reminderUser = existingNote.reminderUser || existingNote.user || req.session.userId;

            if (!existingNote.isReminderActive || oldTime !== newTime) {
                updateData.reminderEmailSent = false;
            }
        }

        if (Array.isArray(req.body.checklist)) {
            updateData.checklist = cleanChecklist(req.body.checklist);
        }

        const note = await Note.findByIdAndUpdate(
            req.params.id,
            updateData,
            { new: true, runValidators: true }
        );

        res.json(note);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

router.delete("/:id", async (req, res) => {
    try {
        const note = await Note.findByIdAndDelete(req.params.id);

        if (!note) {
            return res.status(404).json({ message: "Note not found" });
        }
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

        note.isArchived = !note.isArchived;
        await note.save();

        res.json(note);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// Checklist routes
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

module.exports = router;
