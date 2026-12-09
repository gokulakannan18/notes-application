const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const multer = require("multer");

const uploadsDir = path.join(__dirname, "../uploads");
fs.mkdirSync(uploadsDir, { recursive: true });

const allowedExtensions = [".jpg", ".jpeg", ".png", ".webp", ".pdf", ".doc", ".docx", ".txt"];
const allowedMimeTypes = [
    "image/jpeg",
    "image/png",
    "image/webp",
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "text/plain"
];

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadsDir);
    },
    filename: (req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase();
        const uniqueName = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}${ext}`;
        cb(null, uniqueName);
    }
});

const upload = multer({
    storage,
    limits: {
        fileSize: 10 * 1024 * 1024 // 10 MB per file
    },
    fileFilter: (req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase();
        const isExtAllowed = allowedExtensions.includes(ext);
        const isMimeAllowed = allowedMimeTypes.includes(file.mimetype);

        if (isExtAllowed && isMimeAllowed) {
            cb(null, true);
        } else {
            cb(new Error("Invalid file type. Allowed: JPG, PNG, WEBP, PDF, DOC, DOCX, TXT"));
        }
    }
});

function handleAttachmentUpload(req, res, next) {
    upload.array("attachments", 10)(req, res, (err) => {
        if (err) {
            if (err.code === "LIMIT_FILE_SIZE") {
                return res.status(400).json({ message: "Each file must be 10 MB or smaller" });
            }
            return res.status(400).json({ message: err.message || "File upload failed" });
        }
        next();
    });
}

function deleteFileFromDisk(filename) {
    if (!filename) return;
    const filePath = path.join(uploadsDir, path.basename(filename));
    try {
        if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
        }
    } catch (_) {}
}

module.exports = {
    uploadsDir,
    handleAttachmentUpload,
    deleteFileFromDisk
};
