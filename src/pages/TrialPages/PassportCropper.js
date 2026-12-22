import React, { useState, useCallback } from "react";
import Cropper from "react-easy-crop";
import { Button } from "reactstrap";
const PassportCropper = ({
  imageSrc,
  onCropDone,
  onCancel,
  cancelLabel = "Cancel",
}) => {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [saving, setSaving] = useState(false);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);

  const onCropComplete = useCallback((_, croppedPixels) => {
    setCroppedAreaPixels(croppedPixels);
  }, []);

  const getCroppedImg = (imageSrc, crop) => {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.src = imageSrc;
      image.crossOrigin = "anonymous";

      image.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = 150.5;
        canvas.height = 192.94;
        const ctx = canvas.getContext("2d");

        const scaleX = image.naturalWidth / image.width;
        const scaleY = image.naturalHeight / image.height;

        ctx.drawImage(
          image,
          crop.x * scaleX,
          crop.y * scaleY,
          crop.width * scaleX,
          crop.height * scaleY,
          0,
          0,
          150.5,
          192.94
        );

        resolve(canvas.toDataURL("image/jpeg"));
      };

      image.onerror = () => reject(new Error("Failed to load image"));
    });
  };

  const handleDone = async () => {
    if (!croppedAreaPixels || saving) return;
    setSaving(true);
    try {
      const croppedImage = await getCroppedImg(imageSrc, croppedAreaPixels);
      onCropDone(croppedImage);
    } finally {
      setSaving(false);
    }
  };

  // Renders modal body + footer markup; used inside IdPictureModal (pf-modal shell).
  return (
    <>
      <div className="modal-body">
        <div className="pf-cropper">
          <Cropper
            image={imageSrc}
            crop={crop}
            zoom={zoom}
            aspect={150.5 / 192.94}
            onCropChange={setCrop}
            onZoomChange={setZoom}
            onCropComplete={onCropComplete}
          />
        </div>
        <div className="pf-zoom">
          <button
            type="button"
            className="pf-zoom-btn"
            aria-label="Zoom out"
            onClick={() => setZoom((z) => Math.max(1, +(z - 0.1).toFixed(2)))}
          >
            <i className="mdi mdi-magnify-minus-outline"></i>
          </button>
          <input
            type="range"
            className="form-range"
            min={1}
            max={3}
            step={0.05}
            value={zoom}
            aria-label="Zoom"
            onChange={(e) => setZoom(Number(e.target.value))}
          />
          <button
            type="button"
            className="pf-zoom-btn"
            aria-label="Zoom in"
            onClick={() => setZoom((z) => Math.min(3, +(z + 0.1).toFixed(2)))}
          >
            <i className="mdi mdi-magnify-plus-outline"></i>
          </button>
        </div>
      </div>
      <div className="pf-footer">
        <p className="pf-missing">Saved at passport size.</p>
        {onCancel && (
          <Button className="pf-btn-cancel" onClick={onCancel}>
            {cancelLabel}
          </Button>
        )}
        <Button
          className="pf-btn-submit"
          onClick={handleDone}
          disabled={!croppedAreaPixels || saving}
        >
          {saving ? "Saving..." : "Use this photo"}
        </Button>
      </div>
    </>
  );
};

export default PassportCropper;
