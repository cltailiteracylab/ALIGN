/* 
  Handles the preview and submission steps of the resource contribution process.
  Allows faculty to review resource details and metadata, save drafts, and submit contributions.
*/

import "../css/SubmitContribution.css";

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
function ResourceDetails({ draft }) {
 return (
   <div className="cr-new-details">
     <div className="cr-new-pills"><span>{draft.category}</span>{draft.learningSupported.map((item) => <span key={item}>{item}</span>)}<OriginBadge origin={draft.origin} /></div>
     <h2>{draft.title}</h2>
     <p className="cr-muted">{draft.description}</p>
     <p className="cr-new-byline">{draft.authorName} • {draft.institution}</p>
     <div className="cr-new-details-grid">
       <div>
         <h3>Resource preview</h3>
         <div className="cr-new-document">
           <div className="cr-new-document-top"><span>{draft.file?.name || "LINKED RESOURCE"}</span><span>Preview</span></div>
           <div className="cr-new-document-sheet">
             <span className="cr-new-pill">{draft.completionTime} · {draft.resourceType}</span>
             <h3>{draft.title}</h3>
             <p>{draft.description}</p>
             <strong>Learning objectives</strong>
             <ol>{descriptionLines(draft.learningObjectives).map((objective, i) => <li key={i}>{objective}</li>)}</ol>
             {draft.teachingNotes && <div className="cr-new-notes"><strong>Teaching notes</strong><p>{draft.teachingNotes}</p></div>}
             {draft.link && <p><a href={draft.link} target="_blank" rel="noopener noreferrer">Open resource link</a></p>}
           </div>
         </div>
         <h4>Learning objectives</h4>
         <div className="cr-new-objectives">{descriptionLines(draft.learningObjectives).map((objective, i) => <div key={i}>{objective}</div>)}</div>
         {draft.tags.length > 0 && <p className="cr-new-muted-small">Keywords: {draft.tags.join(" · ")}</p>}
         {draft.researchLink && <p className="cr-new-muted-small">Related research: <a href={draft.researchLink} target="_blank" rel="noopener noreferrer">View paper</a></p>}
         {draft.researchFile && <p className="cr-new-muted-small">Related research file: {draft.researchFile}</p>}
       </div>
       <aside className="cr-new-ready">
         <h3>Ready to teach</h3>
         {draft.link ? <a className="cr-btn cr-btn--primary" href={draft.link} target="_blank" rel="noopener noreferrer">Open Resource →</a> : <button type="button" className="cr-btn cr-btn--primary" disabled title="File downloading is not connected to storage">Download Resource →</button>}
         <button type="button" className="cr-btn" disabled title="Bookmarks will be available when connected to the repository">Save to Drafts</button>
         <dl>
           <dt>Intended audience</dt><dd>{draft.audience.join("; ")}</dd>
           <dt>Topic / category</dt><dd>{draft.category}</dd>
           {draft.learningSupported.length > 0 && <><dt>Learning Supported</dt><dd>{draft.learningSupported.join(", ")}</dd></>}
           <dt>Resource type / format</dt><dd>{draft.resourceType} · {fileExtension(draft)}</dd>
           <dt>Last updated</dt><dd>{prettyDate(draft.lastUpdated)}</dd>
           <dt>Estimated completion</dt><dd>{draft.completionTime}</dd>
           <dt>Prerequisites</dt><dd>{draft.prerequisites || "None specified"}</dd>
           <dt>Copyright / license</dt><dd>{shortLicense(draft.license)}</dd>
           <dt>Classroom usage</dt><dd>{draft.usedInClass ? `${draft.studentCount} students` : "Not yet used in class"}</dd>
           {draft.aiTool && <><dt>AI tool used</dt><dd>{draft.aiTool}</dd></>}
         </dl>
       </aside>
     </div>
   </div>
 );
}

function PreviewStep({ draft, goToStep }) {
  const topics =
    Array.isArray(draft.topics) && draft.topics.length > 0
      ? draft.topics
      : draft.category
        ? [draft.category]
        : [];

  const originLabels = {
    human: "Human-created",
    ai_assisted: "AI-assisted",
    ai_generated: "AI-generated",
  };

  const difficultyLabel = draft.difficulty
    ? draft.difficulty.charAt(0).toUpperCase() +
      draft.difficulty.slice(1)
    : "Not specified";

  return (
    <div className="cr-new-preview">

      {/* Repository Card Preview Heading */}
      <div className="cr-new-section-heading">
        <h2>Repository card preview</h2>
        <button
          type="button"
          className="cr-btn"
          onClick={() => goToStep(1)}
        >
          Edit Resource Information
        </button>
      </div>

      <div className="cr-new-card-grid">

        {/* Repository Card */}
        <div className="cr-new-resource-card">

          {/* Primary Topic */}
          <div className="cr-new-card-top">
            <span className="cr-new-pill cr-preview-primary-topic">
              {topics[0] || "No topic selected"}
            </span>
          </div>

          {/* Resource Information */}
          <h3>{draft.title}</h3>

          <p className="cr-muted cr-preview-description">
            {draft.description}
          </p>

          <p className="cr-preview-author">
            By {draft.authorName}
          </p>

          {/* Difficulty, Type, AI Transparency */}
          <div className="cr-preview-facts">
            <span className="cr-new-pill cr-preview-difficulty">
              {difficultyLabel}
            </span>

            <span className="cr-preview-type">
              {draft.resourceType} · {fileExtension(draft)}
            </span>

            <span className="cr-new-pill cr-preview-origin">
              {originLabels[draft.origin] || "Not specified"}
            </span>
          </div>

          {/* Additional Metadata */}
          <div className="cr-preview-metadata">

            {/* Audience */}
            <div className="cr-preview-meta-row">
              <span className="cr-preview-meta-label">
                Intended Audience
              </span>
              <span>
                {draft.audience?.join(", ") || "Not specified"}
              </span>
            </div>

            {/* All Topics */}
            <div className="cr-preview-meta-row">
              <span className="cr-preview-meta-label">
                Topics
              </span>

              <div className="cr-preview-topic-list">
                {topics.map((topic) => (
                  <span
                    key={topic}
                    className="cr-new-pill cr-preview-topic"
                  >
                    {topic}
                  </span>
                ))}
              </div>
            </div>

            {/* Instructor Access - only show if instructor-only */}
            <div>
              {draft.instructorOnly === true && (
                <div className="cr-preview-meta-row">
                  <span className="cr-preview-meta-label">
                    Access
                  </span>

                  <span className="cr-new-pill cr-preview-instructor">
                    Instructor-only
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Footer */}
          <div className="cr-new-card-bottom">
            <span>
              Updated {prettyDate(draft.lastUpdated)}
            </span>

            <button
              className="cr-btn"
              type="button"
              onClick={() =>
                document
                  .getElementById("cr-details-preview")
                  ?.scrollIntoView({
                    behavior: "smooth",
                    block: "start",
                  })
              }
            >
              View Details
            </button>
          </div>
        </div>

        {/* Preview Notice */}
        <div className="cr-new-preview-notice">
          <span>PREVIEW ONLY</span>

          <h3>
            See your resource as educators will see it
          </h3>

          <p>
            Check the title, description, and metadata
            before continuing.
          </p>

          <p>
            Your draft is not yet visible in the repository.
          </p>
        </div>
      </div>

      {/* Resource Details Preview */}
      <div
        id="cr-details-preview"
        className="cr-new-section-heading"
      >
        <h2>Resource details page preview</h2>

        <button
          type="button"
          className="cr-btn"
          onClick={() => goToStep(2)}
        >
          Edit Metadata
        </button>
      </div>

      <ResourceDetails draft={draft} />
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
           {draft.learningSupported.length > 0 && <><dt>Learning Supported</dt><dd>{draft.learningSupported.join(", ")}</dd></>}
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
