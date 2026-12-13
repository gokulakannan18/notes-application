const Note = require("../models/Note");
const User = require("../models/User");
const transporter = require("../config/mailer");
const { logActivity } = require("../utils/activityLogger");

let checking = false;

function formatScheduledTime(dateValue, noteTimeZone) {
    const timeZone = noteTimeZone || process.env.DEFAULT_TIMEZONE || "Asia/Kolkata";
    try {
        return new Date(dateValue).toLocaleString("en-US", {
            timeZone,
            year: "numeric",
            month: "short",
            day: "numeric",
            hour: "numeric",
            minute: "2-digit",
            timeZoneName: "short"
        });
    } catch (_) {
        return new Date(dateValue).toLocaleString();
    }
}

async function checkAndSendReminderEmails(mailTransporter = transporter) {
    const emailReady = mailTransporter && typeof mailTransporter.isConfigured === "function"
        ? mailTransporter.isConfigured()
        : Boolean(process.env.EMAIL_USER && (process.env.BREVO_API_KEY || process.env.EMAIL_PASS));

    if (checking || !emailReady) {
        return;
    }

    checking = true;

    try {
        const now = new Date();
        const dueNotes = await Note.find({
            isReminderActive: true,
            reminderEmailSent: false,
            isTrashed: { $ne: true },
            reminderAt: { $ne: null, $lte: now }
        });

        for (const dueNote of dueNotes) {
            const ownerId = dueNote.reminderUser || dueNote.user;
            const user = ownerId ? await User.findById(ownerId) : null;

            if (!user || !user.email) {
                console.log(`Reminder owner or email not found for "${dueNote.title}", will retry later.`);
                continue;
            }

            const note = await Note.findOneAndUpdate(
                {
                    _id: dueNote._id,
                    isReminderActive: true,
                    reminderEmailSent: false,
                    isTrashed: { $ne: true },
                    reminderAt: { $ne: null, $lte: now }
                },
                { $set: { reminderEmailSent: true } },
                { returnDocument: "after" }
            );

            if (!note) continue;

            const scheduledTime = formatScheduledTime(note.reminderAt, note.reminderTimeZone);
            const title = note.title || "Untitled Note";
            let details = note.description ? note.description.trim() : "";

            if (note.checklist && note.checklist.length > 0) {
                const tasksText = note.checklist
                    .map(t => `${t.completed ? "[Done]" : "[ ]"} ${t.text}`)
                    .join("\n");
                details = details ? `${details}\n\nTasks:\n${tasksText}` : `Tasks:\n${tasksText}`;
            }

            if (!details) {
                details = "No additional details.";
            }

            const safe = (str) => String(str || "")
                .replace(/&/g, "&amp;")
                .replace(/</g, "&lt;")
                .replace(/>/g, "&gt;");

            try {
                await mailTransporter.sendMail({
                    from: `"Notes App" <${process.env.EMAIL_USER}>`,
                    to: user.email,
                    subject: `Reminder: ${title}`,
                    text: `Hello ${user.name},\n\nThis is a reminder for your note: "${title}"\n\nScheduled Time: ${scheduledTime}\n\nReminder Details:\n${details}\n\n- Notes App`,
                    html: `
                        <div style="font-family: Arial, sans-serif; padding: 20px;">
                            <h2>Note Reminder</h2>
                            <p>Hello ${safe(user.name)},</p>
                            <p>It's time to revisit your note: <strong>${safe(title)}</strong></p>
                            <p><strong>Scheduled Time:</strong> ${safe(scheduledTime)}</p>
                            <p style="white-space: pre-line;">${safe(details)}</p>
                        </div>
                    `
                });
                console.log(`Reminder email sent to ${user.email} for "${title}"`);
                await logActivity({
                    actor: user._id,
                    actorName: user.name,
                    actorEmail: user.email,
                    action: "REMINDER_EMAIL_SENT",
                    category: "reminders",
                    targetTitle: title,
                    details: `Reminder email delivered to ${user.email}`
                });
            } catch (err) {
                console.log("Reminder email failed:", err.message);
                await Note.findByIdAndUpdate(note._id, {
                    $set: { reminderEmailSent: false }
                });
            }
        }
    } catch (err) {
        console.log("Reminder check error:", err.message);
    } finally {
        checking = false;
    }
}

function startReminderScheduler() {
    checkAndSendReminderEmails();
    return setInterval(() => {
        checkAndSendReminderEmails();
    }, 15000);
}

module.exports = {
    startReminderScheduler,
    checkAndSendReminderEmails
};
