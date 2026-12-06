import core from "./coreClient.js";

// Uploads one image file to Cloudinary through the CORE (enterprise) backend.
// The raw image bytes are POSTed with the file's own content type; the core
// client attaches the bearer token. Returns { success, url, publicId }.
export const uploadImage = async (file, folder = "general") => {
  const res = await core.post(`/core/uploads/image?folder=${encodeURIComponent(folder)}`, file, {
    headers: { "Content-Type": file.type || "application/octet-stream" },
    timeout: 60000,
  });
  return res.data;
};
