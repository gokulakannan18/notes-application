const nodemailer = require("nodemailer");

const smtpTransporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});

function parseFromHeader(fromValue) {
    const fallbackEmail = process.env.EMAIL_USER || "";
    if (!fromValue || typeof fromValue !== "string") {
        return { name: "Notes App", email: fallbackEmail };
    }

    const match = fromValue.match(/^\s*"?([^"<]+)"?\s*<([^>]+)>\s*$/);
    if (match) {
        return {
            name: match[1].trim() || "Notes App",
            email: match[2].trim() || fallbackEmail
        };
    }

    return { name: "Notes App", email: fromValue.trim() || fallbackEmail };
}

function isEmailConfigured() {
    return Boolean(process.env.EMAIL_USER && (process.env.BREVO_API_KEY || process.env.EMAIL_PASS));
}

async function sendViaBrevo({ from, to, subject, text, html }) {
    const sender = parseFromHeader(from);
    if (!sender.email) {
        throw new Error("Sender email (EMAIL_USER) is missing");
    }

    const recipients = (Array.isArray(to) ? to : [to])
        .filter(Boolean)
        .map(email => ({ email: String(email).trim() }));

    const payload = {
        sender,
        to: recipients,
        subject: subject || "Notes App Notification"
    };

    if (text) payload.textContent = text;
    if (html) payload.htmlContent = html;

    const response = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: {
            "accept": "application/json",
            "content-type": "application/json",
            "api-key": process.env.BREVO_API_KEY
        },
        body: JSON.stringify(payload)
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
        throw new Error(data.message || `Brevo API error (${response.status})`);
    }

    return data;
}

const transporter = {
    isConfigured: isEmailConfigured,
    async verify() {
        if (process.env.BREVO_API_KEY) {
            if (!process.env.EMAIL_USER) {
                throw new Error("EMAIL_USER is required as the verified Brevo sender address");
            }
            return true;
        }
        return smtpTransporter.verify();
    },
    async sendMail(mailOptions) {
        if (process.env.BREVO_API_KEY) {
            return sendViaBrevo(mailOptions);
        }
        return smtpTransporter.sendMail(mailOptions);
    }
};

module.exports = transporter;
