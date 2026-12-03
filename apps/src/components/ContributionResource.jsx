/* 
  Manages the overall resource contribution workflow, including navigation between all four steps.
  Handles shared form state, temporary authentication, and saving drafts and submissions to local storage.
*/

import { useRef, useState } from "react";
import ResourceInformation from "./ResourceInformation.jsx";
import ContributionMetadata from "./ResourceMetadata.jsx";
import SubmitContribution from "./SubmitContribution.jsx";
import "../css/ContributionResource.css";

const Svg = ({ size = 16, children }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
);
const ArrowRight = (p) => <Svg {...p}><path d="M5 12h14M12 5l7 7-7 7" /></Svg>;
const X = (p) => <Svg {...p}><path d="M18 6 6 18M6 6l12 12" /></Svg>;

// Shared with the AI Agent group: preserve ORIGIN values and draft field names.
const STEPS = ["Resource Information", "Metadata", "Preview", "Submit"];
const ORIGIN = { HUMAN: "human", AI_ASSISTED: "ai_assisted", AI_GENERATED: "ai_generated" };
const ORIGIN_LABEL = {
  [ORIGIN.HUMAN]: "Human-created",
  [ORIGIN.AI_ASSISTED]: "AI-assisted",
  [ORIGIN.AI_GENERATED]: "AI-generated",
};

const emptyDraft = {
  file: null,
  link: "",
  title: "",
  description: "",
  learningObjectives: "",
  category: "",
  learningSupported: [],
  audience: [],
  resourceType: "",
  tags: [],
  authorName: "",
  institution: "",
  creationDate: "",
  lastUpdated: "",
  license: "",
  completionTime: "",
  prerequisites: "",
  origin: ORIGIN.HUMAN,
  aiTool: "",
  aiUsageDescription: "",
  usedInClass: null,
  studentCount: "",
  teachingNotes: "",
  researchLink: "",
  researchFile: null,
  pillar: "",
  module: "",
  difficulty: "",
  bloomLevels: [],
  instructorOnly: null,
};

const STORAGE_KEY = "align-contributions";

export function OriginBadge({ origin }) {
  return <span className={`cr-badge cr-badge--${origin}`}>{ORIGIN_LABEL[origin]}</span>;
}

function Stepper({ current }) {
  return (
    <ol className="cr-stepper" aria-label="Contribution progress">
      {STEPS.map((label, index) => (
        <li key={label} className={index <= current ? "is-active" : ""} aria-current={index === current ? "step" : undefined}>
          <div className="cr-stepper__row">
            <span className="cr-stepper__dot">{index + 1}</span>
            {index < STEPS.length - 1 && <span className="cr-stepper__line" />}
          </div>
          <span className="cr-stepper__label">{label}</span>
        </li>
      ))}
    </ol>
  );
}

/* The existing temporary login is unchanged; real authentication comes later. */
function AuthModal({ onAuth, onClose }) {
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");

  const submit = (e) => {
    e.preventDefault();
    // TEMP fake login: no validation, any input (or none) works
    onAuth({ name: form.name || form.email.split("@")[0] || "Maya Chen" });
  };
  const update = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  return (
    <div className="cr-modal-backdrop" role="dialog" aria-modal="true">
      <form className="cr-modal" onSubmit={submit}>
        <button type="button" aria-label="Close" className="cr-icon-btn cr-modal__close" onClick={onClose}><X size={18} /></button>
        <h2>{mode === "login" ? "Log in to contribute" : "Create an account to contribute"}</h2>
        {mode === "signup" && <><label className="cr-label" htmlFor="cr-name">Full name</label><input id="cr-name" className="cr-input" value={form.name} onChange={update("name")} /></>}
        <label className="cr-label" htmlFor="cr-email">Email</label>
        <input id="cr-email" type="email" className="cr-input" value={form.email} onChange={update("email")} />
        <label className="cr-label" htmlFor="cr-pass">Password</label>
        <input id="cr-pass" type="password" className="cr-input" value={form.password} onChange={update("password")} />
        {error && <p className="cr-error" role="alert">{error}</p>}
        <button className="cr-btn cr-btn--primary cr-btn--block">{mode === "login" ? "Log in" : "Sign up"}</button>
        <button type="button" className="cr-link" onClick={() => { setMode(mode === "login" ? "signup" : "login"); setError(""); }}>{mode === "login" ? "New here? Create an account" : "Already have an account? Log in"}</button>
      </form>
    </div>
  );
}


export default function ContributionResource() {
  const [user, setUser] = useState(null);
  const [showAuth, setShowAuth] = useState(false);
  const [authToContribute, setAuthToContribute] = useState(false);
  const [started, setStarted] = useState(false);
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState(emptyDraft);
  const [submitted, setSubmitted] = useState(false);
  const [saved, setSaved] = useState(false);
  const contributionId = useRef(null);

  const set = (patch) => setDraft((current) => ({ ...current, ...patch }));
  
  const saveContribution = (status) => {
    try {
      const existing = JSON.parse(
        localStorage.getItem(STORAGE_KEY) || "[]"
      );

      const contributions = Array.isArray(existing)
        ? existing
        : [];

      const id = contributionId.current || crypto.randomUUID();

      const today = new Date().toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });

      const fileName = draft.file?.name || "";
      const researchFileName = draft.researchFile?.name || "";

      const resource = {
        id,
        title: draft.title || "Untitled Resource",
        type: draft.resourceType || "Not specified",
        format: fileName
          ? fileName.split(".").pop().toUpperCase()
          : draft.link
            ? "LINK"
            : "FILE",
        date: status === "Draft" ? "Not submitted" : today,
        detailDate: `${status === "Draft" ? "Updated" : "Submitted"} ${today}`,
        status,
        likes: 0,
        data: {
          ...draft,
          file: null,
          researchFile: null,
          fileName,
          researchFileName,
        },
      };

      const updated = [
        resource,
        ...contributions.filter((item) => item.id !== id),
      ];

      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));

      window.dispatchEvent(new Event("align-contributions-updated"));

      contributionId.current = id;

      if (status === "Draft") {
        setSaved(true);
      } else {
        setSubmitted(true);
      }
    } catch (error) {
      console.error("Failed to save contribution:", error);
      window.alert("Unable to save your contribution. Please try again.");
    }
  };

  const startContribution = () => {
    if (user) {
      setStep(0);
      setStarted(true);
    } else {
      setAuthToContribute(true);
      setShowAuth(true);
    }
  };

  const reset = () => {
    setDraft({ ...emptyDraft, audience: [], tags: [], learningSupported: [], bloomLevels: [] });
    setStep(0);
    setStarted(false);
    setSubmitted(false);
    setSaved(false);
    contributionId.current = null;
  };

  return (
    <div className="cr-app">
      <main className="cr-main">
        <h1>Contribute a Resource</h1>
        <p className="cr-muted">Share your knowledge and help other educators teach AI literacy.</p>

        {!started ? (
          <section className="cr-card cr-start">
            <h2>Have a resource other educators could use?</h2>
            <button type="button" className="cr-btn cr-btn--primary" onClick={startContribution}>
              Contribute <ArrowRight size={15} />
            </button>
          </section>
        ) : (
          <>
            {/* ResourceInformation already has the four-step progress indicator on step 1. */}
            {step > 0 && <Stepper current={step} />}
            <section className={step >= 2 ? "cr-final-stage" : "cr-card"}>
              {step === 0 && (
                <ResourceInformation
                  draft={draft}
                  set={set}
                  onBack={() => setStarted(false)}
                  onContinue={() => setStep(1)}
                />
              )}
              {step === 1 && (
                <ContributionMetadata
                  draft={draft}
                  set={set}
                  onBack={() => setStep(0)}
                  onContinue={() => setStep(2)}
                />
              )}              
              {step === 2 && (
                <SubmitContribution
                  step={3}
                  draft={draft}
                  goToStep={(nextStep) => setStep(nextStep === 1 ? 0 : nextStep === 2 ? 1 : 2)}
                />
              )}
              {step === 3 && (
                <SubmitContribution
                  step={4}
                  draft={draft}
                  submitted={submitted}
                  saved={saved}
                  onReset={reset}
                  onSubmit={() => saveContribution("Submitted")}
                  onSaveDraft={() => saveContribution("Draft")}
                  onPreview={() => setStep(2)}
                  onBack={() => setStep(2)}
                />
              )}
            </section>

            {step === 2 && (
              <footer className="cr-footer">
                <button type="button" className="cr-btn" onClick={() => setStep(1)}>Back</button>
                <button type="button" className="cr-btn cr-btn--primary" onClick={() => setStep(3)}>
                  Continue to Submit <ArrowRight size={15} />
                </button>
              </footer>
            )}
          </>
        )}
      </main>
      {showAuth && <AuthModal onClose={() => { setShowAuth(false); setAuthToContribute(false); }} onAuth={(u) => { setUser(u); setShowAuth(false); if (authToContribute) { setStarted(true); setStep(0); } setAuthToContribute(false); }} />}
    </div>
  );
}
