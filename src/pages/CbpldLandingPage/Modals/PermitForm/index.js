import React, { useRef } from "react";
import { Button } from "reactstrap";
import { USER_PRIVACY } from "assets/data/data";
import "./PermitForm.scss";

// Presentational pieces shared by the client permit modals. No form logic lives here.

export const formatFileSize = (bytes) => {
  if (!bytes && bytes !== 0) return "";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

export function PermitModalHeader({
  icon,
  eyebrow,
  title,
  description,
  toggle,
}) {
  return (
    <div className="pf-header">
      <div className="pf-header-icon">
        <i className={`mdi ${icon}`}></i>
      </div>
      <div>
        <p className="pf-eyebrow">{eyebrow}</p>
        <h4 className="pf-title">{title}</h4>
        {description && <p className="pf-description">{description}</p>}
      </div>
      <button
        type="button"
        className="btn-close"
        aria-label="Close"
        onClick={toggle}
      ></button>
    </div>
  );
}

export function DocumentProgress({
  uploaded,
  total,
  label = "Required documents",
}) {
  if (!total) return null;
  const percent = Math.round((uploaded / total) * 100);
  return (
    <div className="pf-progress">
      <div className="pf-progress-top">
        <span>{label}</span>
        <span className="pf-progress-count">
          <strong>{uploaded}</strong> of {total} uploaded
        </span>
      </div>
      <div
        className="pf-progress-bar"
        role="progressbar"
        aria-valuenow={uploaded}
        aria-valuemin={0}
        aria-valuemax={total}
      >
        <span style={{ width: `${percent}%` }}></span>
      </div>
    </div>
  );
}

export function FormSection({ title, required, hint, icon, children }) {
  return (
    <div className="pf-section">
      {(title || hint) && (
        <div className="pf-section-head">
          {title && (
            <p className="pf-section-title">
              {icon && (
                <span className="pf-section-icon">
                  <i className={`mdi ${icon}`}></i>
                </span>
              )}
              {title} {required && <span className="text-danger">*</span>}
            </p>
          )}
          {hint && <span className="pf-section-hint">{hint}</span>}
        </div>
      )}
      {children}
    </div>
  );
}

export function DocumentList({ children }) {
  return <div className="pf-doc-list">{children}</div>;
}

/**
 * One document upload row.
 * file: the File/Blob picked in this session; hasExisting: an attachment already on the server (update mode).
 * actions: optional custom buttons that replace the default Upload/Replace controls.
 * preview: optional image src shown in place of the status icon.
 */
export function DocumentRow({
  label,
  hint,
  file,
  hasExisting,
  accept = "image/*,application/pdf",
  disabled,
  error,
  warning,
  onSelect,
  onRemove,
  onView,
  actions,
  preview,
}) {
  const inputRef = useRef(null);
  const done = Boolean(file) || Boolean(hasExisting);

  const pick = () => {
    if (!inputRef.current) return;
    // reset so picking the same file again still fires onChange
    inputRef.current.value = "";
    inputRef.current.click();
  };

  const remove = () => {
    if (inputRef.current) inputRef.current.value = "";
    onRemove?.();
  };

  let status = hint || "Not uploaded yet";
  if (file) {
    status =
      [file.name, formatFileSize(file.size)].filter(Boolean).join(" · ") ||
      "Ready to submit";
  } else if (hasExisting) {
    status = "Already on file";
  }

  return (
    <div
      className={`pf-doc-row${done ? " is-done" : ""}${
        error && !done ? " is-invalid" : ""
      }`}
    >
      <div className="pf-doc-main">
        <div className="pf-doc-icon">
          {preview ? (
            <img src={preview} alt={label} />
          ) : (
            <i
              className={`mdi ${
                done ? "mdi-check" : "mdi-file-document-outline"
              }`}
            ></i>
          )}
        </div>
        <div className="pf-doc-text">
          <p className="pf-doc-label">{label}</p>
          <p className="pf-doc-status" title={status}>
            {status}
          </p>
        </div>
        <div className="pf-doc-actions">
          {hasExisting && onView && (
            <button
              type="button"
              className="pf-btn-icon"
              aria-label={`View ${label}`}
              title="View file on record"
              onClick={onView}
            >
              <i className="mdi mdi-eye-outline"></i>
            </button>
          )}
          {actions ||
            (file ? (
              <>
                <button
                  type="button"
                  className="pf-btn-link"
                  onClick={pick}
                  disabled={disabled}
                >
                  Replace
                </button>
                <button
                  type="button"
                  className="pf-btn-icon"
                  aria-label={`Remove ${label}`}
                  onClick={remove}
                  disabled={disabled}
                >
                  <i className="mdi mdi-trash-can-outline"></i>
                </button>
              </>
            ) : hasExisting ? (
              <button
                type="button"
                className="pf-btn-link"
                onClick={pick}
                disabled={disabled}
              >
                Replace
              </button>
            ) : (
              <button
                type="button"
                className="pf-btn-upload"
                onClick={pick}
                disabled={disabled}
                aria-label={`Upload ${label}`}
              >
                <i className="mdi mdi-upload"></i>
                <span>Upload</span>
              </button>
            ))}
        </div>
        {!actions && (
          <input
            ref={inputRef}
            type="file"
            accept={accept}
            className="d-none"
            onChange={onSelect}
            disabled={disabled}
          />
        )}
      </div>
      {warning && (
        <p className="pf-doc-feedback text-warning">
          Compression error: {warning}
        </p>
      )}
      {error && <p className="pf-doc-feedback text-danger">{error}</p>}
    </div>
  );
}

export function DeclarationBox({ checked, onChange }) {
  return (
    // button instead of a native checkbox: mouse clicks on native checkboxes
    // don't reach them in this app (see GoodMoralModal's exemption toggle)
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      className="pf-declaration"
      onClick={() => onChange(!checked)}
    >
      <i
        className={`mdi ${
          checked
            ? "mdi-checkbox-marked text-primary"
            : "mdi-checkbox-blank-outline text-secondary"
        }`}
      ></i>
      <span>{USER_PRIVACY}</span>
    </button>
  );
}

const joinMissing = (items) => {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
};

export function PermitModalFooter({
  missing = [],
  onCancel,
  onSubmit,
  submitDisabled,
  submitLabel = "Submit request",
}) {
  return (
    <div className="pf-footer">
      <p className="pf-missing">
        {missing.length > 0 ? `Still needed: ${joinMissing(missing)}` : ""}
      </p>
      <Button className="pf-btn-cancel" onClick={onCancel}>
        Cancel
      </Button>
      <Button
        className="pf-btn-submit"
        onClick={onSubmit}
        disabled={submitDisabled}
      >
        {submitLabel}
      </Button>
    </div>
  );
}

// Counts how many of `fields` have a new file or an existing attachment.
export const countProvided = (fields, values, uploadedFiles) =>
  fields.filter((f) => values?.[f] || uploadedFiles?.[f]).length;
