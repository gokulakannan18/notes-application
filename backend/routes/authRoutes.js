const crypto = require("crypto");
const express = require("express");
const passport = require("../config/passport");
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const transporter = require("../config/mailer");
const { logActivity } = require("../utils/activityLogger");
const router = express.Router();
const googleAuthConfigured = Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);

function getGoogleCallbackUrl(req) {
    const host = (req.get("x-forwarded-host") || req.get("host") || "").split(",")[0].trim();
    const isLocalHost = host.startsWith("localhost") || host.startsWith("127.0.0.1");
    if (!isLocalHost || !process.env.GOOGLE_CALLBACK_URL) {
        const proto = (req.get("x-forwarded-proto") || req.protocol || "http").split(",")[0].trim();
        return `${proto}://${host}/api/auth/google/callback`;
    }
    return process.env.GOOGLE_CALLBACK_URL;
}

router.get("/google", (req, res, next) => {
    if (!googleAuthConfigured) {
        return res.redirect("/login.html?error=google");
    }
    passport.authenticate("google", {
        callbackURL: getGoogleCallbackUrl(req),
        scope: ["profile", "email"],
        prompt: "select_account"
    })(req, res, next);
});

router.get("/google/callback", (req, res, next) => {
    if (!googleAuthConfigured) {
        return res.redirect("/login.html?error=google");
    }
    passport.authenticate("google", {
        callbackURL: getGoogleCallbackUrl(req)
    }, (err, user, info) => {
        if (err || !user) {
            if (info && info.reason === "disabled") {
                return res.redirect("/login.html?error=disabled");
            }
            return res.redirect("/login.html?error=google");
        }

        req.session.userId = user._id;

        req.session.save(async (err) => {
            if (err) {
                return next(err);
            }

            await logActivity({
                actor: user._id,
                actorName: user.name,
                actorEmail: user.email,
                action: "USER_LOGIN",
                category: "auth",
                targetTitle: user.email,
                details: "Signed in via Google OAuth"
            });

            res.redirect("/");
        });
    })(req, res, next);
});
router.post("/register", async (req, res) => {
    try {
        const { name, email, password } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({
                message: "All fields are required"
            });
        }

        if (password.length < 6) {
            return res.status(400).json({
                message: "Password must be at least 6 characters"
            });
        }

        const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
        const existingUser = await User.findOne({ email: normalizedEmail });

        if (existingUser) {
            return res.status(400).json({
                message: "Email already registered"
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const adminEmails = (process.env.ADMIN_EMAIL || "")
            .split(",")
            .map(item => item.trim().toLowerCase())
            .filter(Boolean);
        const role = adminEmails.includes(normalizedEmail) ? "admin" : "user";

        const user = await User.create({
            name,
            email: normalizedEmail,
            password: hashedPassword,
            role
        });

        await logActivity({
            actor: user._id,
            actorName: user.name,
            actorEmail: user.email,
            action: "USER_REGISTERED",
            category: "auth",
            targetTitle: user.email,
            details: `New account registered (${user.email})`
        });

        res.status(201).json({
            message: "Registration successful",
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });

    } catch (error) {
        res.status(500).json({
            message: "Registration failed"
        });
    }
});

router.post("/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                message: "Email and password are required"
            });
        }

        const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
        const user = await User.findOne({ email: normalizedEmail });

        if (!user) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }
       const isPasswordCorrect = user.password
    ? await bcrypt.compare(password, user.password)
    : false;

        if (!isPasswordCorrect) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        if (user.isActive === false) {
            return res.status(403).json({
                message: "Your account has been deactivated by an administrator"
            });
        }

        req.session.userId = user._id;

        await logActivity({
            actor: user._id,
            actorName: user.name,
            actorEmail: user.email,
            action: "USER_LOGIN",
            category: "auth",
            targetTitle: user.email,
            details: "Logged in with email and password"
        });

        res.json({
            message: "Login successful",
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role || "user"
            }
        });

    } catch (error) {
        res.status(500).json({
            message: "Login failed"
        });
    }
});

router.get("/check", async (req, res) => {
    if (!req.session.userId) {
        return res.status(401).json({
            message: "Not logged in"
        });
    }

    try {
        const user = await User.findById(req.session.userId).select("name email role isActive");

        if (!user || user.isActive === false) {
            req.session.destroy(() => {});
            return res.status(401).json({
                message: "Account unavailable"
            });
        }

        res.json({
            loggedIn: true,
            userId: user._id,
            name: user.name,
            email: user.email,
            role: user.role || "user"
        });
    } catch (err) {
        res.status(500).json({
            message: "Unable to verify login"
        });
    }
});

router.post("/logout", (req, res) => {
    const actorId = req.session ? req.session.userId : null;

    req.session.destroy(async (err) => {
        if (err) {
            return res.status(500).json({
                message: "Logout failed"
            });
        }

        if (actorId) {
            await logActivity({
                actor: actorId,
                action: "USER_LOGOUT",
                category: "auth",
                details: "User logged out"
            });
        }

        res.clearCookie("connect.sid");

        res.json({
            message: "Logout successful"
        });
    });
});

router.post("/forgot-password", async (req, res) => {
    try {
        const { email } = req.body;

        if (!email) {
            return res.status(400).json({
                message: "Email is required"
            });
        }

        const user = await User.findOne({
            email: email.trim().toLowerCase()
        });

        if (!user) {
            return res.json({
                message: "If the account exists, a reset link has been sent to your email."
            });
        }

        const resetToken = crypto.randomBytes(32).toString("hex");

        const hashedToken = crypto
            .createHash("sha256")
            .update(resetToken)
            .digest("hex");

        user.resetPasswordToken = hashedToken;
        user.resetPasswordExpires = Date.now() + 15 * 60 * 1000;

        await user.save();

        const baseUrl = `${req.protocol}://${req.get("host")}`;
        const resetLink = `${baseUrl}/reset-password.html?token=${resetToken}`;

        await transporter.sendMail({
            from: `"Notes App" <${process.env.EMAIL_USER}>`,
            to: user.email,
            subject: "Reset Your Notes App Password",
            text: `Hello ${user.name},

You requested to reset your password.

Click the link below to reset your password:
${resetLink}

This link expires in 15 minutes.

If you did not request this, please ignore this email.`,
            html: `
                <div style="font-family: Arial, sans-serif; padding: 20px;">
                    <h2>Password Reset Request</h2>
                    <p>Hello ${user.name},</p>
                    <p>You requested to reset your Notes App password.</p>
                    <p>Click the button below to create a new password.</p>

                    <a href="${resetLink}"
                       style="display:inline-block;padding:12px 20px;
                       background:#4f46e5;color:white;text-decoration:none;
                       border-radius:6px;">
                       Reset Password
                    </a>

                    <p>This link expires in 15 minutes.</p>
                    <p>If you did not request this, you can ignore this email.</p>
                </div>
            `
        });

        res.json({
            message: "If the account exists, a reset link has been sent to your email."
        });

    } catch (error) {
        console.log("Forgot password error:", error.message);

        res.status(500).json({
            message: "Unable to send reset email. Please try again later."
        });
    }
});
router.post("/reset-password", async (req, res) => {
    try {
        const { token, password } = req.body;

        if (!token || !password) {
            return res.status(400).json({
                message: "Token and password are required"
            });
        }

        if (password.length < 6) {
            return res.status(400).json({
                message: "Password must be at least 6 characters"
            });
        }

        const hashedToken = crypto
            .createHash("sha256")
            .update(token)
            .digest("hex");

        const user = await User.findOne({
            resetPasswordToken: hashedToken,
            resetPasswordExpires: { $gt: Date.now() }
        });

        if (!user) {
            return res.status(400).json({
                message: "Invalid or expired reset link"
            });
        }

        user.password = await bcrypt.hash(password, 10);
        user.resetPasswordToken = null;
        user.resetPasswordExpires = null;

        await user.save();

        res.json({
            message: "Password reset successful. Please login with your new password."
        });

    } catch (error) {
        res.status(500).json({
            message: "Password reset failed"
        });
    }
});

module.exports = router;
