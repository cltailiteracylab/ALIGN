/* 
  Handles the first step of the resource contribution process.
  Allows faculty to select a file or add a link, enter basic resource details, and provide classroom usage information.
*/


import { useRef, useState } from "react";
import { validateResourceInformation } from "../utils/ContributionValidations.js";
import "../css/ResourceInformation.css";

const RESOURCE_TYPES = ["Slides", "In-Class Activity", "Lab", "Reading", "Instructor Guide"];
const STEPS = ["Resource Information", "Metadata", "Preview", "Submit"];

const Svg = ({ size = 16, children }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
);
const ArrowRight = (p) => <Svg {...p}><path d="M5 12h14M12 5l7 7-7 7" /></Svg>;
const FileText = (p) => <Svg {...p}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path d="M14 2v6h6M16 13H8M16 17H8M10 9H8" /></Svg>;
const Link2 = (p) => <Svg {...p}><path d="M9 17H7A5 5 0 0 1 7 7h2M15 7h2a5 5 0 1 1 0 10h-2M8 12h8" /></Svg>;
const UploadCloud = (p) => <Svg {...p}><path d="M4 14.9A7 7 0 1 1 15.7 8h1.8a4.5 4.5 0 0 1 2.5 8.2" /><path d="M12 12v9M16 16l-4-4-4 4" /></Svg>;
const X = (p) => <Svg {...p}><path d="M18 6 6 18M6 6l12 12" /></Svg>;

export default function ResourceInformation({ draft, set, onContinue, onBack }) {
  const inputRef = useRef(null);
  const [linkInput, setLinkInput] = useState(draft.link || "");
  const [uploadError, setUploadError] = useState("");
  const [formError, setFormError] = useState("");

  const takeFile = (file) => {
    if (!file) return;
    if (!/\.(pdf|docx|pptx|mp4)$/i.test(file.name)) {
      setUploadError("Use a PDF, DOCX, PPTX or MP4 file.");
      return;
    }
    setUploadError("");
    // Keep the actual File in frontend state for now; no backend upload is performed.
    set({ file, link: "" });
    setLinkInput("");
  };

  const addLink = () => {
    const value = linkInput.trim();
    try {
      const url = new URL(value);
      if (!(["http:", "https:"].includes(url.protocol) && url.hostname.includes("."))) throw new Error("Invalid URL");
    } catch {
      setUploadError("Enter a valid full link beginning with https:// or http://.");
      return;
    }
    setUploadError("");
    set({ link: value, file: null });
  };

 
  const continueToMetadata = () => {
    if (!validateResourceInformation(draft)) {
      setFormError("Please complete all required fields before continuing.");
      return;
    }

    setFormError("");
    onContinue?.();
  };


  return (
    <div className="ri-page">
      <ol className="ri-stepper" aria-label="Contribution progress">
        {STEPS.map((label, index) => (
          <li key={label} className={index === 0 ? "ri-stepper__item ri-stepper__item--current" : "ri-stepper__item"} aria-current={index === 0 ? "step" : undefined}>
            <span className="ri-stepper__number">{index + 1}</span>
            <span className="ri-stepper__label">{label}</span>
          </li>
        ))}
      </ol>

      <section className="ri-section ri-section--upload" aria-labelledby="ri-upload-heading">
        <h2 id="ri-upload-heading" className="ri-section__heading">Upload your teaching material</h2>
        <p className="ri-section__description">Start with a file or a link, then describe your teaching resource below.</p>
        <div className="ri-dropzone" onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); takeFile(event.dataTransfer.files[0]); }}>
          <span className="ri-dropzone__icon"><UploadCloud size={28} /></span>
          <h3 className="ri-dropzone__title">Drag and drop your material here</h3>
          <p className="ri-muted">or choose a file from your computer</p>
          <input ref={inputRef} type="file" accept=".pdf,.docx,.pptx,.mp4" hidden onChange={(event) => takeFile(event.target.files[0])} />
          <button type="button" className="ri-button ri-button--primary" onClick={() => inputRef.current?.click()}>Browse Files <ArrowRight size={15} /></button>
          <small className="ri-muted">PDF, DOCX, PPTX or video (MP4) · One resource per submission</small>
        </div>
        {draft.file && (
          <div className="ri-file">
            <FileText size={22} />
            <div className="ri-file__details"><strong>{draft.file.name}</strong><small className="ri-muted">{(draft.file.size / 1e6).toFixed(1)} MB · File selected</small></div>
            <span className="ri-file__ready">Ready to upload</span>
            <button type="button" className="ri-icon-button" aria-label="Remove file" onClick={() => { set({ file: null }); if (inputRef.current) inputRef.current.value = ""; }}><X size={18} /></button>
          </div>
        )}
        <div className="ri-divider"><span>OR ADD A LINK</span></div>
        <label className="ri-label" htmlFor="ri-url">Paste resource URL (optional alternative)</label>
        <div className="ri-link-row">
          <span className="ri-link-row__icon"><Link2 size={16} /></span>
          <input id="ri-url" className="ri-input" placeholder="https://" value={linkInput} onChange={(event) => setLinkInput(event.target.value)} />
          <button type="button" className="ri-button ri-button--outline" onClick={addLink}>Add Link</button>
        </div>
        <small className="ri-muted">{draft.link ? `Link added: ${draft.link}` : "For online materials, use a link that other educators can access."}</small>
        {uploadError && <p className="ri-error" role="alert">{uploadError}</p>}
      </section>

      <section className="ri-section ri-section--details" aria-labelledby="ri-details-heading">
        <h2 id="ri-details-heading" className="ri-section__heading">Tell educators about your resource</h2>
        <p className="ri-section__description">Provide the basic details about this material. Fields marked * are required.</p>
        <div className="ri-field">
          <label className="ri-label" htmlFor="ri-title">Resource Title *</label>
          <input id="ri-title" className="ri-input" value={draft.title} onChange={(event) => set({ title: event.target.value })} />
        </div>
        <div className="ri-field">
          <label className="ri-label" htmlFor="ri-desc">Short Description *</label>
          <textarea id="ri-desc" rows={3} className="ri-input ri-textarea" value={draft.description} onChange={(event) => set({ description: event.target.value })} />
          <small className="ri-muted">A concise overview that will appear on the repository card.</small>
        </div>
        <div className="ri-field">
          <label className="ri-label" htmlFor="ri-resource-type">Resource Type *</label>
          <select id="ri-resource-type" className="ri-input" value={draft.resourceType} onChange={(event) => set({ resourceType: event.target.value })}>
            <option value="">Select resource type</option>
            {RESOURCE_TYPES.map((type) => <option key={type} value={type}>{type}</option>)}
          </select>
        </div>
      </section>

      <section className="ri-section ri-section--classroom" aria-labelledby="ri-classroom-heading">
        <h2 id="ri-classroom-heading" className="ri-section__heading">Classroom Experience</h2>
        <fieldset className="ri-classroom__choice">
          <legend className="ri-label">Has this resource been used in a classroom? *</legend>
          <label className="ri-radio"><input type="radio" name="ri-used-in-class" checked={draft.usedInClass === true} onChange={() => set({ usedInClass: true })} /> Yes</label>
          <label className="ri-radio"><input type="radio" name="ri-used-in-class" checked={draft.usedInClass === false} onChange={() => set({ usedInClass: false, studentCount: "" })} /> No</label>
        </fieldset>
        {draft.usedInClass === true && (
          <div className="ri-field ri-classroom__learner-count">
            <label className="ri-label" htmlFor="ri-learners">How many learners? *</label>
            <input id="ri-learners" className="ri-input" type="number" min="1" step="1" value={draft.studentCount} onChange={(event) => set({ studentCount: event.target.value })} placeholder="e.g., 35" />
          </div>
        )}
      </section>

      {formError && <p className="ri-error" role="alert">{formError}</p>}
      <div className="ri-actions">
        <button type="button" className="ri-button ri-button--outline" onClick={onBack}>Back</button>
        <button type="button" className="ri-button ri-button--primary" onClick={continueToMetadata}>Continue to Metadata <ArrowRight size={15} /></button>
      </div>
    </div>
  );
}
