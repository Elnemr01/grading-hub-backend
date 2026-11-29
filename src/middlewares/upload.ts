import multer from "multer";
import { CloudinaryStorage } from "multer-storage-cloudinary";
import cloudinary from "../config/cloudinary.ts";

const storage = new CloudinaryStorage({
    cloudinary,
    params: async (req, file) => ({
        folder: "submissions",
        resource_type: "raw",
        public_id: `${req.params.taskId}_${req.user?.id}_${Date.now()}.pdf`,
    }),
});

const upload = multer({
    storage,
    limits: { fileSize: 10 * 1024 * 1024 },
    fileFilter: (_req, file, cb) => {
        if (file.mimetype === "application/pdf") cb(null, true);
        else cb(new Error("Only PDF files are allowed"));
    },
});

export default upload;