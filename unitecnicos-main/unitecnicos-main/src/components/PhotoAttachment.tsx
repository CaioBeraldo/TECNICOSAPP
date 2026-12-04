import { useState, useRef } from "react";
import { Camera, Image as ImageIcon, X, Edit2, Video } from "lucide-react";
import ImageAnnotator from "./ImageAnnotator";

interface Props {
  photos: string[];
  onChange: (photos: string[]) => void;
}

export default function PhotoAttachment({ photos, onChange }: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLInputElement>(null);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [pendingImage, setPendingImage] = useState<string | null>(null);

  const handleCapture = (mode: "camera" | "gallery") => {
    const input = fileRef.current;
    if (!input) return;
    input.accept = "image/*";
    input.capture = mode === "camera" ? "environment" : "";
    if (mode === "gallery") input.removeAttribute("capture");
    input.click();
  };

  const handleVideoCapture = () => {
    const input = videoRef.current;
    if (!input) return;
    input.click();
  };

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      const img = new window.Image();
      img.onload = () => {
        const maxDim = 1200;
        let w = img.width;
        let h = img.height;
        if (w > maxDim || h > maxDim) {
          const scale = maxDim / Math.max(w, h);
          w = Math.floor(w * scale);
          h = Math.floor(h * scale);
        }
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d")!;
        ctx.drawImage(img, 0, 0, w, h);
        const compressed = canvas.toDataURL("image/jpeg", 0.8);
        setPendingImage(compressed);
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleVideoFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 50 * 1024 * 1024) {
      alert("Vídeo muito grande. Máximo 50MB.");
      e.target.value = "";
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      onChange([...photos, dataUrl]);
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const isVideo = (src: string) => src.startsWith("data:video/");

  const handleAnnotationSave = (dataUrl: string) => {
    if (editingIndex !== null) {
      const updated = [...photos];
      updated[editingIndex] = dataUrl;
      onChange(updated);
      setEditingIndex(null);
    } else if (pendingImage) {
      onChange([...photos, dataUrl]);
      setPendingImage(null);
    }
  };

  const handleAnnotationCancel = () => {
    if (pendingImage) {
      onChange([...photos, pendingImage]);
      setPendingImage(null);
    }
    setEditingIndex(null);
  };

  const removePhoto = (index: number) => {
    onChange(photos.filter((_, i) => i !== index));
  };

  const editPhoto = (index: number) => {
    setEditingIndex(index);
  };

  return (
    <div>
      <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2 block">
        Fotos / Vídeos / Evidências
      </label>

      <input ref={fileRef} type="file" className="hidden" onChange={handleFile} />
      <input ref={videoRef} type="file" accept="video/*" className="hidden" onChange={handleVideoFile} />

      {/* Media grid */}
      {photos.length > 0 && (
        <div className="grid grid-cols-3 gap-2 mb-3">
          {photos.map((media, i) => (
            <div key={i} className="relative aspect-square rounded-lg overflow-hidden border-2 border-border group">
              {isVideo(media) ? (
                <video src={media} className="w-full h-full object-cover" muted />
              ) : (
                <img src={media} alt={`Foto ${i + 1}`} className="w-full h-full object-cover" />
              )}
              <div className="absolute inset-0 bg-black/0 group-active:bg-black/30 transition-colors" />
              {isVideo(media) && (
                <div className="absolute top-1 left-1 bg-black/60 rounded-full p-1">
                  <Video size={12} className="text-white" />
                </div>
              )}
              <button
                onClick={() => removePhoto(i)}
                className="absolute top-1 right-1 w-6 h-6 bg-black/60 rounded-full flex items-center justify-center"
              >
                <X size={14} className="text-white" />
              </button>
              {!isVideo(media) && (
                <button
                  onClick={() => editPhoto(i)}
                  className="absolute bottom-1 right-1 w-7 h-7 bg-black/60 rounded-full flex items-center justify-center"
                >
                  <Edit2 size={14} className="text-white" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Capture buttons */}
      <div className="flex gap-2">
        <button
          onClick={() => handleCapture("camera")}
          className="flex-1 touch-target rounded-lg border-2 border-dashed border-border bg-card px-3 py-3 flex items-center justify-center gap-2 text-sm text-muted-foreground active:bg-muted/50 transition-colors"
        >
          <Camera size={18} />
          Câmera
        </button>
        <button
          onClick={() => handleCapture("gallery")}
          className="flex-1 touch-target rounded-lg border-2 border-dashed border-border bg-card px-3 py-3 flex items-center justify-center gap-2 text-sm text-muted-foreground active:bg-muted/50 transition-colors"
        >
          <ImageIcon size={18} />
          Galeria
        </button>
        <button
          onClick={handleVideoCapture}
          className="flex-1 touch-target rounded-lg border-2 border-dashed border-border bg-card px-3 py-3 flex items-center justify-center gap-2 text-sm text-muted-foreground active:bg-muted/50 transition-colors"
        >
          <Video size={18} />
          Vídeo
        </button>
      </div>

      {/* Annotator modals */}
      {pendingImage && (
        <ImageAnnotator
          imageSrc={pendingImage}
          onSave={handleAnnotationSave}
          onCancel={handleAnnotationCancel}
        />
      )}

      {editingIndex !== null && photos[editingIndex] && !isVideo(photos[editingIndex]) && (
        <ImageAnnotator
          imageSrc={photos[editingIndex]}
          onSave={handleAnnotationSave}
          onCancel={() => setEditingIndex(null)}
        />
      )}
    </div>
  );
}
