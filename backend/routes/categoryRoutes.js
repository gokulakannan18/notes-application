const express = require("express");
const router = express.Router();
const Category = require("../models/Category");

router.post("/", async (req, res) => {
    try {
        const trimmedName = typeof req.body.name === "string" ? req.body.name.trim() : "";

        if (!trimmedName) {
            return res.status(400).json({ message: "Category name is required" });
        }

        const existingCategory = await Category.findOne({
            name: trimmedName,
            $or: [
                { user: req.session.userId },
                { user: null, hiddenBy: { $ne: req.session.userId } }
            ]
        });

        if (existingCategory) {
            return res.status(400).json({ message: "Category already exists" });
        }

        const category = await Category.create({
            name: trimmedName,
            user: req.session.userId
        });

        res.status(201).json(category);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

router.get("/", async (req, res) => {
    try {
        const categories = await Category.find({
            $or: [
                { user: req.session.userId },
                { user: null, hiddenBy: { $ne: req.session.userId } }
            ]
        }).sort({ createdAt: -1 });
        res.json(categories);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

router.delete("/:id", async (req, res) => {
    try {
        const category = await Category.findById(req.params.id);

        if (!category) {
            return res.status(404).json({ message: "Category not found" });
        }

        if (!category.user) {
            await Category.findByIdAndUpdate(category._id, {
                $addToSet: { hiddenBy: req.session.userId }
            });
            return res.json({ message: "Category deleted successfully" });
        }

        if (category.user.toString() !== req.session.userId.toString()) {
            return res.status(403).json({ message: "Only the owner can delete this category" });
        }

        await Category.findByIdAndDelete(category._id);
        res.json({ message: "Category deleted successfully" });
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

module.exports = router;
