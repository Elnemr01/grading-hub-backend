import cloudinary from "../config/cloudinary.ts";

export const deleteFile = async (publicId: string) => {
    return cloudinary.uploader.destroy(publicId, { resource_type: "raw" });
};