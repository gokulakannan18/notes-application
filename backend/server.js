const dotenv = require("dotenv");
dotenv.config();
const dns = require("dns");
if (process.env.NODE_ENV !== "production" && process.env.MONGO_URI && process.env.MONGO_URI.startsWith("mongodb+srv://")) {
    dns.setServers(["8.8.8.8", "1.1.1.1"]);
}
const express = require("express");
const passport = require("./config/passport");
const mongoose = require("mongoose");
const path = require("path");
const session = require("express-session");
const MongoStore = require("connect-mongo").default;

const noteRoutes = require("./routes/noteRoutes");
const authRoutes = require("./routes/authRoutes");
const folderRoutes = require("./routes/folderRoutes");
const categoryRoutes = require("./routes/categoryRoutes");
const adminRoutes = require("./routes/adminRoutes");
const User = require("./models/User");
const Category = require("./models/Category");
const { startReminderScheduler } = require("./services/reminderScheduler");

const app = express();
const isProduction = process.env.NODE_ENV === "production";
const PORT = process.env.PORT || 5000;

app.set("trust proxy", 1);

app.use(passport.initialize());

app.use(express.json());

app.use(express.static(path.join(__dirname, "../frontend")));

app.use(session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    store: MongoStore.create({
        mongoUrl: process.env.MONGO_URI
    }),
    cookie: {
        maxAge: 1000 * 60 * 60 * 24,
        httpOnly: true,
        sameSite: "lax",
        secure: isProduction
    }
}));

app.get("/health", (req, res) => {
    res.status(200).json({ status: "ok" });
});
const isLoggedIn = require("./middleware/authMiddleware");
const isAdmin = require("./middleware/adminMiddleware");
app.use("/api/auth", authRoutes);
app.use("/api/notes", isLoggedIn, noteRoutes);
app.use("/api/folders", isLoggedIn, folderRoutes);
app.use("/api/categories", isLoggedIn, categoryRoutes);
app.use("/api/admin", isLoggedIn, isAdmin, adminRoutes);

async function ensureDefaultAdmin() {
    if (process.env.ADMIN_EMAIL) {
        const adminEmails = process.env.ADMIN_EMAIL
            .split(",")
            .map(email => email.trim().toLowerCase())
            .filter(Boolean);
        if (adminEmails.length > 0) {
            await User.updateMany(
                { email: { $in: adminEmails } },
                { $set: { role: "admin" } }
            );
            return;
        }
    }

    const adminCount = await User.countDocuments({ role: "admin" });
    if (adminCount > 0) return;

    const preferredEmail = process.env.EMAIL_USER ? process.env.EMAIL_USER.trim().toLowerCase() : "";
    let defaultAdmin = preferredEmail ? await User.findOne({ email: preferredEmail }) : null;

    if (!defaultAdmin) {
        defaultAdmin = await User.findOne().sort({ createdAt: 1 });
    }

    if (defaultAdmin) {
        defaultAdmin.role = "admin";
        await defaultAdmin.save();
        console.log(`Default admin assigned to ${defaultAdmin.email}`);
    }
}

mongoose.connect(process.env.MONGO_URI)
    .then(async () => {
        console.log("MongoDB Connected");
        await Category.collection.dropIndex("name_1").catch(() => {});
        await Category.syncIndexes().catch(() => {});
        await ensureDefaultAdmin();
        startReminderScheduler();
        app.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
        });
    })
    .catch((err) => {
        console.log("Database connection failed:", err.message);
    });
