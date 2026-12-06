import { useRef, useState } from "react";
import { ImagePlus, RefreshCw, X, Loader2 } from "lucide-react";
import { Button } from "../../components/ui/button";
import { uploadImage } from "../api/uploads.js";
import { useToast } from "./common.jsx";

// ---------------------------------------------------------------------------
// Reusable single-image uploader. Lets an admin pick an image straight from
// their device (uploaded to Cloudinary via the core endpoint) and shows a
// clean thumbnail preview with "Change image" / "Remove" actions. Drop-in for
// every former "Photo URL" / "Image URL" text input.
//   value    — current image URL (string)
//   onChange — receives the new URL ("" when removed)
//   folder   — Cloudinary folder key: landing | logo | general
// ---------------------------------------------------------------------------
export default function ImageUploader({ value, onChange, folder = "general", label = "image", className }) {
  const toast = useToast();
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  const pick = () => inputRef.current?.click();

  const onFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) { setError("Please choose an image file."); return; }
    setError("");
    setUploading(true);
    try {
      const res = await uploadImage(file, folder);
      if (res?.url) { onChange(res.url); toast.success("Image uploaded."); }
      else setError("Upload failed. Please try again.");
    } catch (err) {
      const msg = err?.response?.data?.message || "Could not upload the image.";
      setError(msg);
      toast.error(msg);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className={className}>
      <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={onFile} />
      {value ? (
        <div className="flex items-center gap-3">
          <img src={value} alt={label} className="h-16 w-16 rounded-lg border bg-muted object-cover" />
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" size="sm" disabled={uploading} onClick={pick}>
              {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />} Change image
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={() => onChange("")}>
              <X className="h-4 w-4" /> Remove
            </Button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={pick}
          disabled={uploading}
          className="flex h-24 w-full flex-col items-center justify-center gap-1 rounded-lg border border-dashed text-sm text-muted-foreground transition-colors hover:bg-accent/50 disabled:opacity-60"
        >
          {uploading ? <Loader2 className="h-5 w-5 animate-spin" /> : <ImagePlus className="h-5 w-5" />}
          <span>{uploading ? "Uploading…" : "Upload image"}</span>
        </button>
      )}
      {error && <p className="mt-1 text-xs text-destructive">{error}</p>}
    </div>
  );
}
