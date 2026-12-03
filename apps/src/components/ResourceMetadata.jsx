/* 
  Handles the metadata step of the resource contribution process.
  Collects and validates resource attribution, curriculum alignment, learning outcomes, AI transparency, and access settings.
*/

import { useState } from "react";
import { validateMetadata } from "../utils/ContributionValidations.js";
import "../css/ResourceMetadata.css";

const ORIGIN = {
  HUMAN: "human",
  AI_ASSISTED: "ai_assisted",
  AI_GENERATED: "ai_generated",
};

const LEARNING_SUPPORTED_OPTIONS = [
  "Conceptual Understanding",
  "Critical Thinking",
  "Problem Solving",
  "Practical Skills",
  "Ethical Reasoning",
  "Collaboration",
  "Creating/Design",
  "Communication",
  "Reflection",
];

const LICENSES = [
  "Creative Commons Attribution 4.0 (CC BY 4.0)",
  "Creative Commons Attribution-ShareAlike 4.0 (CC BY-SA 4.0)",
  "Creative Commons Attribution-NonCommercial 4.0 (CC BY-NC 4.0)",
  "Creative Commons CC0 1.0",
  "All rights reserved",
  "Other",
];

const PILLARS = [
  { value: "1", label: "Pillar 1" },
  { value: "2", label: "Pillar 2" },
  { value: "3", label: "Pillar 3" },
  { value: "4", label: "Pillar 4" },
];

const TOPICS = [
  "AI Fundamentals",
  "Responsible AI",
  "AI Ethics",
  "Bias & Fairness",
  "Generative AI",
  "AI Privacy & Security",
  "AI Applications",
  "AI Evaluation",
];

const AUDIENCES = [
  "Undergraduate (Non-Major)",
  "Undergraduate (Computing)",
  "Educators",
];

const BLOOM_LEVELS = [
  "Remembering",
  "Understanding",
  "Applying",
  "Analyzing",
  "Evaluating",
  "Creating",
];

const DIFFICULTY_LEVELS = [
  { value: "literacy", label: "Literacy", description: "Understand and discuss AI concepts" },
  { value: "fluency", label: "Fluency", description: "Use or examine real AI tools and systems" },
  { value: "competency", label: "Competency", description: "Create a solution for practical use" },
];


function Choice({ value, onChange, options }) {
  return (
    <div className="rm-choice">
      {options.map((option) => (
        <button
          key={String(option.value)}
          type="button"
          className={`rm-choice__button${value === option.value ? " is-selected" : ""}`}
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

function MetadataStep({ draft, set, onBack, onContinue }) {  
  const [showOtherLearning, setShowOtherLearning] = useState(false);
  const [customLearning, setCustomLearning] = useState("");
  const [formError, setFormError] = useState("");


  const datesOutOfOrder = Boolean(
    draft.creationDate &&
    draft.lastUpdated &&
    draft.creationDate > draft.lastUpdated
);

  const invalidFields = {
    authorName: !draft.authorName?.trim(),
    institution: !draft.institution?.trim(),
    creationDate: !draft.creationDate || datesOutOfOrder,
    lastUpdated: !draft.lastUpdated || datesOutOfOrder,
    license: !draft.license,
    pillar: !draft.pillar,
    module: !draft.module?.trim(),
    category: !draft.category,
    learningObjectives: !draft.learningObjectives?.trim(),
    audience: !draft.audience?.length,
    difficulty: !draft.difficulty,
    completionTime: !draft.completionTime,
    learningSupported: !draft.learningSupported?.length,
    instructorOnly: draft.instructorOnly == null,
    aiTool: draft.origin !== "human" && !draft.aiTool?.trim(),
    aiUsageDescription:
      draft.origin !== "human" && !draft.aiUsageDescription?.trim(),
  };

  const labelClass = (field) =>
    `rm-label${formError && invalidFields[field] ? " rm-label--error" : ""}`;


  const toggleLearning = (option) => {
    set({
      learningSupported: (draft.learningSupported || []).includes(option)
        ? draft.learningSupported.filter((item) => item !== option)
        : [...(draft.learningSupported || []), option],
    });
  };

  const addCustomLearning = () => {
    const value = customLearning.trim();
    if (value && !(draft.learningSupported || []).some((item) => item.toLowerCase() === value.toLowerCase())) {
      set({ learningSupported: [...(draft.learningSupported || []), value] });
    }
    setCustomLearning("");
  };

  const toggleBloom = (level) => {
    set({
      bloomLevels: (draft.bloomLevels || []).includes(level)
        ? draft.bloomLevels.filter((item) => item !== level)
        : [...(draft.bloomLevels || []), level],
    });
  };

  const isAI = draft.origin !== ORIGIN.HUMAN;
  const attribution = draft.authorName && draft.title && draft.license
    ? `“${draft.title}” by ${draft.authorName}${draft.institution ? `, ${draft.institution}` : ""}. Licensed under ${draft.license}.${draft.creationDate ? ` Created ${draft.creationDate}` : ""}${draft.lastUpdated ? `; updated ${draft.lastUpdated}` : ""}.`
    : "Complete the author, institution, date, and license fields to preview your attribution.";

  const continueToPreview = () => {
  if (!validateMetadata(draft)) {
    console.log(
      "Invalid metadata fields:",
      Object.keys(invalidFields).filter(
        (field) => invalidFields[field]
      )
    );
    setFormError("Please complete all required metadata fields before continuing.");
    return;
  }

  setFormError("");
  onContinue?.();
  };


  return (
    <div className="rm-page">
      <header className="rm-header">
        <h2 className="rm-page__title">Resource Metadata</h2>
        <p className="rm-muted">
          Help educators plan, find, adapt, and credit your teaching resource.
          Fields marked * are required.
        </p>
      </header>

      {/* 1. Author and Attribution */}
      <section className="rm-section rm-section--attribution" aria-labelledby="rm-attribution-heading">
        <h3 id="rm-attribution-heading" className="rm-section__heading">
          1. Author and Attribution
        </h3>

        <div className="rm-field">
          <label className={labelClass("authorName")} htmlFor="rm-author">
            Author Name *
          </label>
          <input
            id="rm-author"
            className="rm-input"
            value={draft.authorName || ""}
            onChange={(e) => set({ authorName: e.target.value })}
          />
        </div>

        <div className="rm-field">
          <label className={labelClass("institution")} htmlFor="rm-institution">
            Department/Institution *
          </label>
          <input
            id="rm-institution"
            className="rm-input"
            value={draft.institution || ""}
            onChange={(e) => set({ institution: e.target.value })}
          />
        </div>

        <div className="rm-field-grid">
          <div className="rm-field">
            <label className={labelClass("creationDate")} htmlFor="rm-created">
              Creation Date *
            </label>
            <input
              id="rm-created"
              type="date"
              className="rm-input"
              value={draft.creationDate || ""}
              max={draft.lastUpdated || undefined}
              onChange={(e) => set({ creationDate: e.target.value })}
            />
          </div>

          <div className="rm-field">
            <label className={labelClass("lastUpdated")} htmlFor="rm-updated">
              Last Updated *
            </label>
            <input
              id="rm-updated"
              type="date"
              className="rm-input"
              value={draft.lastUpdated || ""}
              min={draft.creationDate || undefined}
              onChange={(e) => set({ lastUpdated: e.target.value })}
            />
          </div>
        </div>

        <div className="rm-field">
          <label className={labelClass("license")} htmlFor="rm-license">
            Copyright/License Information *
          </label>
          <select
            id="rm-license"
            className="rm-input"
            value={draft.license || ""}
            onChange={(e) => set({ license: e.target.value })}
          >
            <option value="">Select a license</option>
            {LICENSES.map((license) => (
              <option key={license} value={license}>{license}</option>
            ))}
          </select>
        </div>

        <div className="rm-attribution-preview">
          <strong>How your attribution will appear</strong>
          <p>{attribution}</p>
        </div>
      </section>

      {/* 2. Curriculum Alignment */}
      <section className="rm-section rm-section--curriculum" aria-labelledby="rm-curriculum-heading">
        <h3 id="rm-curriculum-heading" className="rm-section__heading">
          2. Curriculum Alignment
        </h3>

        <div className="rm-field">
          <label className={labelClass("pillar")} htmlFor="rm-pillar">
            AI Literacy Pillar *
          </label>
          <select
            id="rm-pillar"
            className="rm-input"
            value={draft.pillar || ""}
            onChange={(e) => set({ pillar: e.target.value, module: "" })}
          >
            <option value="">Select a pillar</option>
            {PILLARS.map((pillar) => (
              <option key={pillar.value} value={pillar.value}>
                {pillar.label}
              </option>
            ))}
          </select>
          <small className="rm-muted">
            Select the pillar that best fits the resource.
          </small>
        </div>

        <div className="rm-field">
          <label className={labelClass("module")} htmlFor="rm-module">
            Module *
          </label>
          <input
            id="rm-module"
            className="rm-input"
            value={draft.module || ""}
            onChange={(e) => set({ module: e.target.value })}
            placeholder={
              draft.pillar
                ? `e.g., ${Number(draft.pillar) + 1}.2`
                : "e.g., 4.2"
            }
          />
          <small className="rm-muted">
            Enter the curriculum module code. Official module titles can be
            added when the curriculum list is available.
          </small>
        </div>

        <div className="rm-field">
          <label className={labelClass("category")} htmlFor="rm-category">
            Topic/Category *
          </label>
          <select
            id="rm-category"
            className="rm-input"
            value={draft.category || ""}
            onChange={(e) => set({ category: e.target.value })}
          >
            <option value="">Select a topic</option>
            {TOPICS.map((category) => (
              <option key={category} value={category}>{category}</option>
            ))}
          </select>
        </div>

        <div className="rm-field">
          <label className={labelClass("learningObjectives")} htmlFor="rm-objectives">
            Learning Objectives *
          </label>
          <textarea
            id="rm-objectives"
            rows={4}
            className="rm-input rm-textarea"
            value={draft.learningObjectives || ""}
            onChange={(e) => set({ learningObjectives: e.target.value })}
          />
          <small className="rm-muted">
            Use clear, measurable outcomes, one objective per line.
          </small>
        </div>
      </section>

      {/* 3. Learning Experience */}
      <section className="rm-section rm-section--experience" aria-labelledby="rm-experience-heading">
        <h3 id="rm-experience-heading" className="rm-section__heading">
          3. Learning Experience
        </h3>

        <div className="rm-field">
          <label className={labelClass("audience")} htmlFor="rm-audience">
            Intended Audience *
          </label>
          <select
            id="rm-audience"
            className="rm-input"
            value={(draft.audience || [])[0] || ""}
            onChange={(e) =>
              set({ audience: e.target.value ? [e.target.value] : [] })
            }
          >
            <option value="">Select intended audience</option>
            {AUDIENCES.map((audience) => (
              <option key={audience} value={audience}>{audience}</option>
            ))}
          </select>
        </div>

        <div className="rm-field">
          <label className={labelClass("difficulty")} htmlFor="rm-difficulty">
            Difficulty Level *
          </label>
          <select
            id="rm-difficulty"
            className="rm-input"
            value={draft.difficulty || ""}
            onChange={(e) => set({ difficulty: e.target.value })}
          >
            <option value="">Select difficulty level</option>
            {DIFFICULTY_LEVELS.map((level) => (
              <option key={level.value} value={level.value}>
                {level.label} — {level.description}
              </option>
            ))}
          </select>
        </div>

        <div className="rm-field">
          <label className={labelClass("completionTime")} htmlFor="rm-completion">
            Estimated Completion Time *
          </label>
          <select
            id="rm-completion"
            className="rm-input"
            value={draft.completionTime || ""}
            onChange={(e) => set({ completionTime: e.target.value })}
          >
            <option value="">Select duration</option>
            {[
              "15-MIN",
              "30-MIN",
              "45-MIN",
              "60-MIN",
              "90-MIN",
              "120-MIN",
              "Other"
            ].map((time) => (
              <option key={time} value={time}>{time}</option>
            ))}
          </select>
        </div>

        <div className="rm-field">
          <label className="rm-label" htmlFor="rm-prerequisites">
            Prerequisites (optional)
          </label>
          <input
            id="rm-prerequisites"
            className="rm-input"
            placeholder="e.g., No prior AI experience required"
            value={draft.prerequisites || ""}
            onChange={(e) => set({ prerequisites: e.target.value })}
          />
        </div>
      </section>

      {/* 4. Skills and Thinking Levels */}
      <section className="rm-section rm-section--skills" aria-labelledby="rm-skills-heading">
        <h3 id="rm-skills-heading" className="rm-section__heading">
          4. Skills and Thinking Levels
        </h3>

        <div className="rm-field">
          <p
            className={labelClass("learningSupported")}
            id="rm-learning-supported-label"
          >
            Learning Supported *
          </p>

          <div
            className="rm-checkbox-grid"
            role="group"
            aria-labelledby="rm-learning-supported-label"
          >
            {LEARNING_SUPPORTED_OPTIONS.map((option) => (
              <label key={option} className="rm-check-option">
                <input
                  type="checkbox"
                  checked={(draft.learningSupported || []).includes(option)}
                  onChange={() => toggleLearning(option)}
                />
                <span>{option}</span>
              </label>
            ))}

            <label className="rm-check-option">
              <input
                type="checkbox"
                checked={showOtherLearning}
                onChange={(e) => setShowOtherLearning(e.target.checked)}
              />
              <span>Other</span>
            </label>
          </div>

          {showOtherLearning && (
            <div className="rm-learning-other">
              <label className="rm-label" htmlFor="rm-learning-other">
                Specify other learning supported
              </label>
              <div className="rm-inline-input">
                <input
                  id="rm-learning-other"
                  className="rm-input"
                  placeholder="Enter another learning outcome"
                  value={customLearning}
                  onChange={(e) => setCustomLearning(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addCustomLearning();
                    }
                  }}
                />
                <button
                  type="button"
                  className="rm-button"
                  onClick={addCustomLearning}
                >
                  Add
                </button>
              </div>
            </div>
          )}

          {(draft.learningSupported || []).length > 0 && (
            <div
              className="rm-selected-list"
              aria-label="Selected learning supported"
            >
              {draft.learningSupported.map((item) => (
                <button
                  type="button"
                  className="rm-selected-tag"
                  key={item}
                  title={`Remove ${item}`}
                  onClick={() => toggleLearning(item)}
                >
                  {item} ×
                </button>
              ))}
            </div>
          )}

          <small className="rm-muted">
            Select as many as apply. Use Other to add any unlisted options.
          </small>
        </div>

        <div className="rm-field">
          <p className="rm-label" id="rm-bloom-label">
            Bloom's Taxonomy Levels (optional)
          </p>
          <div
            className="rm-checkbox-grid"
            role="group"
            aria-labelledby="rm-bloom-label"
          >
            {BLOOM_LEVELS.map((level) => (
              <label key={level} className="rm-check-option">
                <input
                  type="checkbox"
                  checked={(draft.bloomLevels || []).includes(level)}
                  onChange={() => toggleBloom(level)}
                />
                <span>{level}</span>
              </label>
            ))}
          </div>
          <small className="rm-muted">
            Choose the thinking skills students will use.
            You can select more than one.
          </small>
        </div>
      </section>

      {/* 5. AI Transparency */}
      <section className="rm-section rm-section--ai" aria-labelledby="rm-ai-heading">
        <h3 id="rm-ai-heading" className="rm-section__heading">
          5. AI Transparency
        </h3>

        <div className="rm-field">
          <p className="rm-label" id="rm-origin-label">
            Who created this resource? *
          </p>
          <div role="group" aria-labelledby="rm-origin-label">
            <Choice
              value={draft.origin}
              onChange={(origin) =>
                set({
                  origin,
                  aiTool: origin === ORIGIN.HUMAN ? "" : draft.aiTool,
                  aiUsageDescription:
                    origin === ORIGIN.HUMAN ? "" : draft.aiUsageDescription
                })
              }
              options={[
                { value: ORIGIN.HUMAN, label: "I created it" },
                { value: ORIGIN.AI_ASSISTED, label: "AI-assisted" },
                { value: ORIGIN.AI_GENERATED, label: "AI-generated" }
              ]}
            />
          </div>
        </div>

        {isAI && (
          <div className="rm-ai-conditional">
            <div className="rm-field">
              <label className={labelClass("aiTool")} htmlFor="rm-ai-tool">
                Which AI tool was used? *
              </label>
              <input
                id="rm-ai-tool"
                className="rm-input"
                placeholder="e.g., ChatGPT, Claude, Gemini"
                value={draft.aiTool || ""}
                onChange={(e) => set({ aiTool: e.target.value })}
              />
            </div>

            <div className="rm-field">
              <label className={labelClass("aiUsageDescription")} htmlFor="rm-ai-usage">
                How was AI used? *
              </label>
              <textarea
                id="rm-ai-usage"
                rows={3}
                className="rm-input rm-textarea"
                placeholder="Explain how AI helped create or adapt the material."
                value={draft.aiUsageDescription || ""}
                onChange={(e) =>
                  set({ aiUsageDescription: e.target.value })
                }
              />
            </div>
          </div>
        )}
      </section>

      {/* 6. Access and Teaching Notes */}
      <section className="rm-section rm-section--access" aria-labelledby="rm-access-heading">
        <h3 id="rm-access-heading" className="rm-section__heading">
          6. Access and Teaching Notes
        </h3>

        <div className="rm-field">
          <p className={labelClass("instructorOnly")} id="rm-instructor-label">
            Is this resource instructor-only? *
          </p>
          <p className="rm-muted">
            Mark answer keys, teaching notes, or materials
            that should not be shared with students.
          </p>
          <div role="group" aria-labelledby="rm-instructor-label">
            <Choice
              value={draft.instructorOnly}
              onChange={(instructorOnly) => set({ instructorOnly })}
              options={[
                { value: true, label: "Yes, instructors only" },
                { value: false, label: "No" }
              ]}
            />
          </div>
        </div>

        <div className="rm-field">
          <label className="rm-label" htmlFor="rm-notes">
            Teaching Notes (optional)
          </label>
          <textarea
            id="rm-notes"
            rows={3}
            className="rm-input rm-textarea"
            placeholder="How was it used? Any tips for other educators?"
            value={draft.teachingNotes || ""}
            onChange={(e) => set({ teachingNotes: e.target.value })}
          />
        </div>
      </section>

      {/* Validation error message */}
      {formError && (
        <p className="rm-error" role="alert">
          {formError}
        </p>
      )}

      {/* Navigation buttons */}
      <div className="rm-actions">
        <button
          type="button"
          className="rm-button"
          onClick={onBack}
        >
          Back to Resource Information
        </button>

        <button
          type="button"
          className="rm-button rm-button--primary"
          onClick={continueToPreview}
        >
          Continue to Preview
        </button>
      </div>
    </div>
  );
}

export default function ContributionMetadata({
  draft,
  set,
  onBack,
  onContinue,
}) {
  return (
    <MetadataStep
      draft={draft}
      set={set}
      onBack={onBack}
      onContinue={onContinue}
    />
  );
}
