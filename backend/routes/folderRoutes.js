const express = require("express");
const Note = require("../models/Note");
const Folder = require("../models/Folder");
const router = express.Router();

router.get("/", async (req, res) => {
    try {
        const folders = await Folder.find({
            $or: [
                { user: req.session.userId },
                { user: null, hiddenBy: { $ne: req.session.userId } }
            ]
        }).sort({ createdAt: -1 });

        res.json(folders);
    } catch (error) {
        res.status(500).json({
            message: "Failed to fetch folders"
        });
    }
});

router.post("/", async (req, res) => {
    try {
        const trimmedName = typeof req.body.name === "string" ? req.body.name.trim() : "";

        if (!trimmedName) {
            return res.status(400).json({
                message: "Folder name is required"
            });
        }

        const existingFolder = await Folder.findOne({
            name: trimmedName,
            $or: [
                { user: req.session.userId },
                { user: null, hiddenBy: { $ne: req.session.userId } }
            ]
        });

        if (existingFolder) {
            return res.status(400).json({
                message: "Folder already exists"
            });
        }

        const folder = await Folder.create({
            name: trimmedName,
            user: req.session.userId
        });

        res.status(201).json({
            message: "Folder created successfully",
            folder
        });
    } catch (error) {
        res.status(500).json({
            message: "Failed to create folder"
        });
    }
});

router.delete("/:id", async (req, res) => {
    try {
        const folder = await Folder.findById(req.params.id);

        if (!folder) {
            return res.status(404).json({ message: "Folder not found" });
        }

        if (!folder.user) {
            await Folder.findByIdAndUpdate(folder._id, {
                $addToSet: { hiddenBy: req.session.userId }
            });
            await Note.updateMany(
                { folder: folder._id, user: req.session.userId },
                { $set: { folder: null } }
            );
            return res.json({ message: "Folder deleted successfully" });
        }

        if (folder.user.toString() !== req.session.userId.toString()) {
            return res.status(403).json({ message: "Only the owner can delete this folder" });
        }

        await Note.updateMany(
            { folder: folder._id, user: req.session.userId },
            { $set: { folder: null } }
        );
        await Folder.findByIdAndDelete(folder._id);

        res.json({ message: "Folder deleted successfully" });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

module.exports = router;
