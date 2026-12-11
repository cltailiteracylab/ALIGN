/* 
  Handles the preview and submission steps of the resource contribution process.
  Allows faculty to review resource details and metadata, save drafts, and submit contributions.
*/

import "../css/SubmitContribution.css";
import ResourceDetailView from "../../components/ResourceDetailView.jsx";
import { RESOURCES } from "../../data.js";
import { ResourceCard } from "../../ui.jsx";

const Svg = ({ size = 16, children }) => (
 <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
   {children}
 </svg>
);
const ArrowRight = (p) => <Svg {...p}><path d="M5 12h14M12 5l7 7-7 7" /></Svg>;
const FileText = (p) => <Svg {...p}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path d="M14 2v6h6M16 13H8M16 17H8M10 9H8" /></Svg>;
const ORIGIN = { HUMAN: "human", AI_ASSISTED: "ai_assisted", AI_GENERATED: "ai_generated" };
const ORIGIN_LABEL = {
 [ORIGIN.HUMAN]: "Human-created",
 [ORIGIN.AI_ASSISTED]: "AI-assisted",
 [ORIGIN.AI_GENERATED]: "AI-generated",
};
export function OriginBadge({ origin }) {
 return <span className={`cr-badge cr-badge--${origin}`}>{ORIGIN_LABEL[origin]}</span>;
}
const prettyDate = (value) => value ? new Date(`${value}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "Not provided";
const shortLicense = (license) => (license.match(/\((CC[^)]+)\)/)?.[1] || license || "Not provided");
const fileExtension = (draft) => draft.file?.name?.split(".").pop()?.toUpperCase() || (draft.link ? "LINK" : "FILE");
const descriptionLines = (value) => value.split("\n").map((line) => line.trim()).filter(Boolean);

const PILLAR_LABELS = {
  "1": "Pillar 1 — Understand the Scope and Technical Dimensions of AI",
  "2": "Pillar 2 — Learn How to Interact with AI Technologies",
  "3": "Pillar 3 — Apply Principles of Critical, Ethical, and Responsible AI Usage",
  "4": "Pillar 4 — Analyze Implications of AI on Society",
};

const MODULE_LABELS = {
  "2.1": "2.1 Introduction to AI and Machine Learning",
  "2.2": "2.2 Knowledge vs Data in AI: Symbolic AI and Neural Networks",
  "2.3": "2.3 Generative AI and WWW Search Engines",
  "2.4": "2.4 Large Language Models",
  "2.5": "2.5 Training Large Language Models for Generative AI",
  "3.1": "3.1 Human-AI Interaction Modes",
  "3.2": "3.2 Interacting with Generative AI Models",
  "3.3": "3.3 Prompt Engineering to Enhance Student Learning",
  "3.4": "3.4 Academic and Professional Integrity, Authorship, and Ownership in the AI Era",
  "3.5": "3.5 Developing Applications Using Large Language Models",
  "4.1": "4.1 Responsible Use of AI",
  "4.2": "4.2 Security and Privacy in AI",
  "4.3": "4.3 Ethical Issues in AI",
  "5.1": "5.1 Perception of AI",
  "5.2": "5.2 Generative AI and the Future of Work",
  "5.3": "5.3 AI Policy, Governance and Standards",
  "5.4": "5.4 AI for Good, Sustainability, and Development",
};

const getPillarLabel = (draft) => PILLAR_LABELS[draft.pillar] || draft.pillar || "Not specified";
const getModuleLabel = (draft) => draft.moduleIsOther
  ? draft.module?.trim() || "Not specified"
  : MODULE_LABELS[draft.module] || draft.module || "Not specified";

function PreviewStep({ draft, goToStep }) {
  const topics = draft.category
    ? [draft.category]
    : Array.isArray(draft.topics) ? draft.topics : [];
  const originLabels = {
    human: "Human-created",
    ai_assisted: "Human-created with AI assistance",
    ai_generated: "AI-generated",
  };
  const extension = fileExtension(draft);
  const previewResource = {
    id: "new-resource-preview",
    title: draft.title || "Your resource title",
    description: draft.description || "Your resource description will appear here.",
    module: draft.pillar || draft.module || "foundations",
    topic: draft.category || topics[0] || "AI literacy",
    audience: (draft.audience || []).join(", ") || "Not specified",
    author: draft.authorName || "Your name",
    institution: draft.institution || "",
    type: draft.resourceType || "Teaching material",
    format: extension,
    duration: draft.completionTime || "Not specified",
    objectives: descriptionLines(draft.learningObjectives || ""),
    origin: originLabels[draft.origin] || "Not specified",
    updated: draft.lastUpdated || "",
    fileName: draft.file?.name || "",
    link: draft.link || "",
    teachingNotes: draft.teachingNotes || "",
    prerequisites: draft.prerequisites || "",
    license: draft.license || "",
    researchTitle: draft.researchTitle || draft.researchLink || "",
    rating: 0,
    reviews: 0,
    used: 0,
    downloads: 0,
  };
  const relatedResources = RESOURCES.filter(item => item.module === previewResource.module)
    .concat(RESOURCES.filter(item => item.module !== previewResource.module)).slice(0, 2);

  return (
    <div className="cr-new-preview">
      <div className="cr-new-section-heading">
        <div>
          <h2>Repository card preview</h2>
          <p className="cr-muted">This is how educators will find your material in the collection.</p>
        </div>
        <button type="button" className="cr-btn" onClick={() => goToStep(1)}>Edit Resource Information</button>
      </div>

      <div className="cr-new-card-grid">
        <div className="cr-new-resource-card">
          <div className="cr-new-card-top">
            <span className="cr-new-pill cr-preview-primary-topic">{topics[0] || "No topic selected"}</span>
          </div>
          <h3>{previewResource.title}</h3>
          <p className="cr-muted cr-preview-description">{previewResource.description}</p>
          <p className="cr-preview-author">By {previewResource.author}</p>
          <div className="cr-preview-facts">
            <span className="cr-new-pill cr-preview-difficulty">{draft.difficulty || "Not specified"}</span>
            <span className="cr-preview-type">{previewResource.type} · {extension}</span>
            <span className="cr-new-pill cr-preview-origin">{previewResource.origin}</span>
          </div>
          <div className="cr-preview-metadata">
            <div className="cr-preview-meta-row"><span className="cr-preview-meta-label">AI Literacy Pillar</span><span>{getPillarLabel(draft)}</span></div>
            <div className="cr-preview-meta-row"><span className="cr-preview-meta-label">Module</span><span>{getModuleLabel(draft)}</span></div>
            <div className="cr-preview-meta-row"><span className="cr-preview-meta-label">Intended audience</span><span>{previewResource.audience}</span></div>
            <div className="cr-preview-meta-row"><span className="cr-preview-meta-label">Topics</span><div className="cr-preview-topic-list">{topics.map(topic => <span key={topic} className="cr-new-pill cr-preview-topic">{topic}</span>)}</div></div>
            {draft.instructorOnly === true && <div className="cr-preview-meta-row"><span className="cr-preview-meta-label">Access</span><span className="cr-new-pill cr-preview-instructor">Instructor-only</span></div>}
          </div>
          <div className="cr-new-card-bottom"><span>Updated {previewResource.updated}</span><button className="cr-btn" type="button" onClick={() => document.getElementById("cr-details-preview")?.scrollIntoView({ behavior: "smooth", block: "start" })}>View Details</button></div>
        </div>
        <div className="cr-new-preview-notice">
          <span>PREVIEW ONLY</span>
          <h3>See your resource as educators will see it</h3>
          <p>The details below use the same layout as the published resource page.</p>
          <p>Your material will not appear in the repository until you submit it.</p>
        </div>
      </div>

      <div id="cr-details-preview" className="cr-new-section-heading cr-details-preview-heading">
        <div><h2>Resource details page preview</h2><p className="cr-muted">This is the page educators will see when they open your resource.</p></div>
        <button type="button" className="cr-btn" onClick={() => goToStep(2)}>Edit Metadata</button>
      </div>
      <div className="details-shell cr-details-page-preview">
        <main className="details-main">
          <div className="details-topline"><div><span>Educator workspace</span><span className="details-pill">AI LITERACY</span></div><div className="details-university"><span>Materials Repository</span></div></div>
          <div className="details-breadcrumb"><span>Materials Repository</span><span>/ Resource details</span></div>
          <ResourceDetailView resource={previewResource} preview />
          {relatedResources.length > 0 && <section className="details-related"><h2>Related teaching resources</h2><div className="details-related-grid">{relatedResources.map(item => <ResourceCard key={item.id} r={item}/>)}</div></section>}
        </main>
      </div>
    </div>
  );
}

function SubmitStep({ draft, onSubmit, onSaveDraft, onPreview, onBack, submitted, onReset, saved }) {
 return submitted ? (
   <div className="cr-done">
    <h2>Resource submitted for review</h2>
    <p className="cr-muted">“{draft.title}” has been submitted for review. You can track it under My Contributions.</p>
    <button type="button" className="cr-btn" onClick={onReset}>Contribute another</button>
  </div>
 ) : (
   <div className="cr-new-submit">
     <div className="cr-new-submit-grid">
       <section className="cr-new-submit-main">
         <h2>Your resource is ready for review</h2><span className="cr-new-status">{saved ? "Draft · Saved in this session" : "Draft · Not yet submitted"}</span>
         <h2>{draft.title}</h2><p className="cr-muted">{draft.description}</p>
         <div className="cr-new-file"><FileText size={25} /><div><strong>{draft.file?.name || draft.link}</strong><small>{fileExtension(draft)}{draft.file?.size ? ` · ${(draft.file.size / 1e6).toFixed(1)} MB` : " · Linked resource"}</small></div><span>✓</span></div>
         <dl>
           <dt>Author / institution</dt><dd>{draft.authorName} · {draft.institution}</dd>
           <dt>Classification</dt><dd>{draft.category} · {draft.resourceType}</dd>
           <dt>AI Literacy Pillar</dt><dd>{getPillarLabel(draft)}</dd>
           <dt>Module</dt><dd>{getModuleLabel(draft)}</dd>
           <dt>Audience / duration</dt><dd>{draft.audience.join("; ")} · {draft.completionTime}</dd>
           <dt>Dates / license</dt><dd>Created {prettyDate(draft.creationDate)} · Updated {prettyDate(draft.lastUpdated)} · {shortLicense(draft.license)}</dd>
         </dl>
       </section>
       <aside className="cr-new-submit-side">
         <div className="cr-new-next">
            <h2>What happens next?</h2>
            <div>
                <strong>➤ Resource Published</strong>
                <p>Once submitted, your resource will be posted to the repository for other educators to view and use.</p>
            </div>

            <div>
                <strong>👍 Community Feedback</strong>
                <p>Other educators can give your resource a thumbs up to show their support.</p>
            </div>

            <div>
                <strong>✓ Resource Verified</strong>
                <p>Once your resource receives 3 thumbs ups, it will be marked as verified.</p>
            </div>
        </div>
         <div className="cr-new-checks"><h3>Final checks</h3><p>✓ Material uploaded</p><p>✓ Required details complete</p><p>✓ Author and license included</p><p>✓ Preview available</p></div>
       </aside>
     </div>
     <div className="cr-new-submit-footer"><p>Submitting sends this draft for review; it does not publish it immediately. Save as Draft if you want to keep editing before submitting.</p><div className="cr-new-footer-actions"><button type="button" className="cr-btn" onClick={onBack}>← Back</button><div><button type="button" className="cr-btn" onClick={onSaveDraft}>Save as Draft</button><button type="button" className="cr-btn" onClick={onPreview}>Preview Submission</button><button type="button" className="cr-btn cr-btn--primary" onClick={onSubmit}>Submit for Review <ArrowRight size={15} /></button></div></div></div>
   </div>
 );
}

export default function SubmitContribution({ step, ...props }) {
  return step === 3 ? <PreviewStep {...props} /> : <SubmitStep {...props} />;
}
