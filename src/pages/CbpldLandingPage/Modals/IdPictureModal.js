import React, { useEffect, useRef, useState } from "react";
import Webcam from "react-webcam";
import { Button, Modal, Spinner } from "reactstrap";
import PassportCropper from "pages/TrialPages/PassportCropper";
import { PermitModalHeader } from "./PermitForm";

// One window for the ID picture: step 1 take/choose a photo, step 2 crop it.
// onDone receives the cropped passport-size JPEG data URL.

const cameraErrorMessage = (err) => {
  if (!window.isSecureContext) {
    return "The camera only works on a secure (https) page. Use the Upload tab instead.";
  }
  switch (err?.name) {
    case "NotAllowedError":
    case "SecurityError":
      return "Camera access is blocked. Click the camera or lock icon in the address bar, allow the camera, then press Try again.";
    case "NotFoundError":
    case "OverconstrainedError":
      return "No camera was found on this device. Use the Upload tab instead.";
    case "NotReadableError":
    case "AbortError":
      return "The camera is being used by another app or tab. Close it, then press Try again.";
    default:
      return "Camera not available. Allow camera access in your browser, or use the Upload tab instead.";
  }
};

function CameraView({ onCapture }) {
  const webcamRef = useRef(null);
  const [camReady, setCamReady] = useState(false);
  const [camError, setCamError] = useState(null); // message string when the camera failed
  const [attempt, setAttempt] = useState(0); // bump to remount Webcam and ask again
  const [isCapturing, setIsCapturing] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setCamReady(true), 800); // give camera time to initialize
    return () => clearTimeout(timer);
  }, []);

  const processImage = (imageSrc) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = img.width;
      canvas.height = img.height;
      canvas.getContext("2d").drawImage(img, 0, 0, img.width, img.height);
      onCapture(canvas.toDataURL("image/jpeg", 1.0));
    };
    img.src = imageSrc;
  };

  const capture = () => {
    if (!camReady || camError) return;
    setIsCapturing(true);
    const imageSrc = webcamRef.current?.getScreenshot();
    if (imageSrc) {
      processImage(imageSrc);
      setIsCapturing(false);
      return;
    }
    // first frame may not be ready yet
    setTimeout(() => {
      const retry = webcamRef.current?.getScreenshot();
      if (retry) processImage(retry);
      setIsCapturing(false);
    }, 150);
  };

  return (
    <>
      <div className="pf-camera">
        <Webcam
          key={attempt}
          ref={webcamRef}
          screenshotFormat="image/jpeg"
          className="pf-camera-video"
          videoConstraints={{ facingMode: "user" }}
          onUserMedia={() => setCamError(null)}
          onUserMediaError={(err) => {
            console.error("Camera error:", err);
            setCamError(cameraErrorMessage(err));
          }}
        />
        {!camError && <div className="pf-camera-guide" />}
        {(camError || !camReady) && (
          <div className="pf-camera-status">
            {camError ? (
              <>
                <i className="mdi mdi-camera-off-outline"></i>
                <span>{camError}</span>
                <Button
                  size="sm"
                  color="light"
                  onClick={() => {
                    setCamError(null);
                    setAttempt((n) => n + 1);
                  }}
                >
                  Try again
                </Button>
              </>
            ) : (
              <>
                <Spinner size="sm" />
                <span>Starting camera…</span>
              </>
            )}
          </div>
        )}
      </div>
      <div className="pf-capture">
        <Button
          className="pf-btn-submit"
          onClick={capture}
          disabled={!camReady || Boolean(camError) || isCapturing}
        >
          {isCapturing ? (
            <Spinner size="sm" />
          ) : (
            <>
              <i className="mdi mdi-camera me-1"></i>Capture
            </>
          )}
        </Button>
        <p>Use a plain background and good lighting.</p>
      </div>
    </>
  );
}

export default function IdPictureModal({
  isOpen,
  toggle,
  initialMode = "camera",
  initialImage = null,
  onDone,
}) {
  const [mode, setMode] = useState(initialMode);
  const [image, setImage] = useState(initialImage);
  const [step, setStep] = useState(initialImage ? "crop" : "source");
  const fileRef = useRef(null);

  // object URLs from uploads must be released; camera images are data URLs
  useEffect(() => {
    return () => {
      if (image?.startsWith("blob:")) URL.revokeObjectURL(image);
    };
  }, [image]);

  const toCrop = (src) => {
    setImage(src);
    setStep("crop");
  };

  const pickFile = (e) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // allow picking the same file again
    if (!file) return;
    toCrop(URL.createObjectURL(file));
  };

  const isCrop = step === "crop";

  return (
    <Modal
      isOpen={isOpen}
      toggle={toggle}
      backdrop="static"
      className="modal-dialog-centered pf-dialog"
      modalClassName="pf-modal"
    >
      <PermitModalHeader
        icon={isCrop ? "mdi-crop" : "mdi-account-box-outline"}
        eyebrow={`ID picture · Step ${isCrop ? 2 : 1} of 2`}
        title={isCrop ? "Adjust photo" : "Take or choose a photo"}
        description={
          isCrop
            ? "Drag the photo so the face fits inside the frame. Use the slider to zoom."
            : "Use your camera, or upload a clear photo of the face from your device."
        }
        toggle={toggle}
      />

      {isCrop ? (
        <PassportCropper
          imageSrc={image}
          onCropDone={onDone}
          onCancel={() => setStep("source")}
          cancelLabel={mode === "camera" ? "Retake" : "Choose another"}
        />
      ) : (
        <>
          <div className="modal-body">
            <div className="pf-tabs" role="tablist">
              {[
                ["camera", "mdi-camera-outline", "Camera"],
                ["upload", "mdi-upload", "Upload"],
              ].map(([key, icon, label]) => (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={mode === key}
                  className={mode === key ? "is-active" : ""}
                  onClick={() => setMode(key)}
                >
                  <i className={`mdi ${icon} me-1`}></i>
                  {label}
                </button>
              ))}
            </div>

            {mode === "camera" ? (
              <CameraView onCapture={toCrop} />
            ) : (
              <>
                <button
                  type="button"
                  className="pf-dropzone"
                  onClick={() => fileRef.current?.click()}
                >
                  <i className="mdi mdi-image-plus"></i>
                  <strong>Choose a photo</strong>
                  <span>JPG or PNG. A clear, front-facing photo works best.</span>
                </button>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  className="d-none"
                  onChange={pickFile}
                />
              </>
            )}
          </div>
          <div className="pf-footer">
            <p className="pf-missing"></p>
            <Button className="pf-btn-cancel" onClick={toggle}>
              Cancel
            </Button>
          </div>
        </>
      )}
    </Modal>
  );
}
