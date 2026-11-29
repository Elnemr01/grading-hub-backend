import cloudinary from "../config/cloudinary.ts";

export const uploadPdf = (buffer: Buffer, taskId: string, studentId: string) => {
    return new Promise<{ secure_url: string; public_id: string }>((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
        {
            resource_type: "raw",
            folder: "submissions",
            public_id: `${taskId}_${studentId}_${Date.now()}.pdf`,
        },
        (error, result) => {
            if (error || !result) return reject(error);
            resolve(result);
        }
        );
        stream.end(buffer);
    });
};

export const deleteFile = async (publicId: string) => {
    return cloudinary.uploader.destroy(publicId, { resource_type: "raw" });
};