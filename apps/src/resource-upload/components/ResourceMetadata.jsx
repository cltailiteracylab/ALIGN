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

const LICENSES = [
  "Creative Commons Attribution 4.0 (CC BY 4.0)",
  "Creative Commons Attribution-ShareAlike 4.0 (CC BY-SA 4.0)",
  "Creative Commons Attribution-NonCommercial 4.0 (CC BY-NC 4.0)",
  "Creative Commons CC0 1.0",
  "All rights reserved",
  "Other",
];

const PILLARS = [
  {
    value: "1",
    label: "Pillar 1 — Understand the Scope and Technical Dimensions of AI",
    modules: [
      {
        value: "2.1",
        label: "2.1 Introduction to AI and Machine Learning",
        topics: [
          "Definitions and History of AI",
          "The Subfields of AI",
          "Applications of AI",
          "Categories of Machine Learning",
          "AI in Education vs. AI Education vs. AI Literacy",
        ],
      },
      {
        value: "2.2",
        label: "2.2 Knowledge vs Data in AI: Symbolic AI and Neural Networks",
        topics: [
          "Symbolic AI",
          "Neural Networks",
          "Symbolic AI and Cognitive Architectures",
          "Big Data and Deep Learning",
          "Neural Networks Applications",
          "Deep Learning",
        ],
      },
      {
        value: "2.3",
        label: "2.3 Generative AI and WWW Search Engines",
        topics: [
          "Search Engines",
          "Generative AI Models",
          "Retrieval Augmented Generation (RAG)",
        ],
      },
      {
        value: "2.4",
        label: "2.4 Large Language Models",
        topics: [
          "LLM Models Phases: Training and Generating",
          "Natural Language Processing",
          "Transformer Models",
          "Attention Mechanism",
          "Evaluation of Foundational AI Models",
        ],
      },
      {
        value: "2.5",
        label: "2.5 Training Large Language Models for Generative AI",
        topics: [
          "Pre-Training, Parameters, Features",
          "Fine-tuning and Reinforcement Learning",
          "Training Process for ChatGPT",
          "GPT Models 1–4 Journey",
        ],
      },
    ],
  },
  {
    value: "2",
    label: "Pillar 2 — Learn How to Interact with AI Technologies",
    modules: [
      {
        value: "3.1",
        label: "3.1 Human-AI Interaction Modes",
        topics: [
          "Human-AI Interaction and Modalities of Interaction",
          "Co-Creative AI: Human-AI Collaboration",
          "AI Identity Ecosystem",
          "Human-Centered AI",
        ],
      },
      {
        value: "3.2",
        label: "3.2 Interacting with Generative AI Models",
        topics: [
          "Open Source / Closed Source LLMs",
          "Gen AI Applications",
          "AI and Writing",
          "AI Content Generation",
          "Best Practices for Interacting with LLMs",
        ],
      },
      {
        value: "3.3",
        label: "3.3 Prompt Engineering to Enhance Student Learning",
        topics: [
          "Using AI for Learning Interventions",
          "Using Search, Generative AI, and RAG Models to Study",
          "Structure of a Prompt",
          "Using Gen AI for Testing and Assessment",
          "Learning to Code Using AI",
        ],
      },
      {
        value: "3.4",
        label: "3.4 Academic and Professional Integrity, Authorship, and Ownership in the AI Era",
        topics: [
          "Why Is Academic/Professional Integrity Important?",
          "Code of Student/Professional Conduct",
          "Types of Academic/Professional Misconduct Using AI",
          "Reasons and Strategies to Avoid Misconduct When Using AI",
          "Understanding AI Sanctions and Policies",
          "Intellectual Property: Authorship and Ownership",
        ],
      },
      {
        value: "3.5",
        label: "3.5 Developing Applications Using Large Language Models",
        topics: [
          "Vibe Coding/Programming with AI Tools",
          "The End of Programming?",
          "Programming Libraries for AI",
          "Building AI Applications Using APIs for LLMs",
        ],
      },
    ],
  },
  {
    value: "3",
    label: "Pillar 3 — Apply Principles of Critical, Ethical, and Responsible AI Usage",
    modules: [
      {
        value: "4.1",
        label: "4.1 Responsible Use of AI",
        topics: [
          "Responsible Use of AI",
          "Responsible Use of AI in Education",
          "AI Compliance",
          "Socio-Technical Frameworks",
          "Explainable Human-Centered AI",
          "Risks of Over-Reliance on Generative AI",
        ],
      },
      {
        value: "4.2",
        label: "4.2 Security and Privacy in AI",
        topics: [
          "Cyber Security and AI",
          "Physical Security and AI",
          "AI Security and Privacy vs. Secure AI",
          "Critiquing and Evaluating AI",
          "Fairness, Accountability, and Transparency in AI",
        ],
      },
      {
        value: "4.3",
        label: "4.3 Ethical Issues in AI",
        topics: [
          "A Framework for Ethical Decision Making",
          "Ethics of Data Work",
          "AI Bias",
          "Ethics and Values-Oriented AI Design",
          "GenAI Case Studies: Classroom/Workplace",
        ],
      },
    ],
  },
  {
    value: "4",
    label: "Pillar 4 — Analyze Implications of AI on Society",
    modules: [
      {
        value: "5.1",
        label: "5.1 Perception of AI",
        topics: [
          "Perception and Mental Models",
          "Public Perception of AI",
          "Culture, Trust and AI",
          "Misconceptions of AI",
          "AI and Media",
          "AI and Identity",
        ],
      },
      {
        value: "5.2",
        label: "5.2 Generative AI and the Future of Work",
        topics: [
          "Shifts in AI and Technology Industry",
          "Digital Economy and ICT",
          "Opportunities vs. Disruptions",
          "Un-AI-able: Human vs. AI",
          "Gen AI and Future of Work",
          "AI in Different Sectors and Fields",
        ],
      },
      {
        value: "5.3",
        label: "5.3 AI Policy, Governance and Standards",
        topics: [
          "Types of Policy and Institutions",
          "Science Policy: Policy and Technology",
          "History of AI Policy",
          "Actors in AI Policy, Executive Orders",
          "AI and Democracy",
          "AI Regulation and Governance",
        ],
      },
      {
        value: "5.4",
        label: "5.4 AI for Good, Sustainability, and Development",
        topics: [
          "Sustainable Development Goals",
          "Carbon Footprint and Energy Cost of Technology",
          "AI for Social Good",
          "Case Studies on AI for Good",
        ],
      },
    ],
  },
];

const OTHER = "__other__";

const ALL_TOPICS = [...new Set(
  PILLARS.flatMap((pillar) =>
    pillar.modules.flatMap((module) => module.topics)
  )
)];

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
  const [formError, setFormError] = useState("");

  // Keep the curriculum selections connected to the selected pillar and module.
  const availableModules = PILLARS.find(
    (pillar) => pillar.value === draft.pillar
  )?.modules || [];

  const selectedModule = availableModules.find(
    (module) => module.value === draft.module
  );

  const moduleIsOther = draft.moduleIsOther ?? Boolean(
    draft.module && !selectedModule
  );

  const availableTopics = moduleIsOther
    ? ALL_TOPICS
    : selectedModule?.topics || [];

  const categoryIsOther = draft.categoryIsOther ?? Boolean(
    draft.category && !availableTopics.includes(draft.category)
  );

  const handlePillarChange = (pillar) => {
    set({
      pillar,
      module: "",
      moduleIsOther: false,
      category: "",
      categoryIsOther: false,
    });
  };

  const handleModuleChange = (value) => {
    set({
      module: value === OTHER ? "" : value,
      moduleIsOther: value === OTHER,
      category: "",
      categoryIsOther: false,
    });
  };

  const handleCategoryChange = (value) => {
    set({
      category: value === OTHER ? "" : value,
      categoryIsOther: value === OTHER,
    });
  };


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
    category: !draft.category?.trim(),
    learningObjectives: !draft.learningObjectives?.trim(),
    audience: !draft.audience?.length,
    difficulty: !draft.difficulty,
    completionTime: !draft.completionTime,
    instructorOnly: draft.instructorOnly == null,
    aiTool: draft.origin !== "human" && !draft.aiTool?.trim(),
    aiUsageDescription:
      draft.origin !== "human" && !draft.aiUsageDescription?.trim(),
  };

  const labelClass = (field) =>
    `rm-label${formError && invalidFields[field] ? " rm-label--error" : ""}`;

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
  if (invalidFields.module || invalidFields.category || !validateMetadata(draft)) {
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
            onChange={(e) => handlePillarChange(e.target.value)}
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
          <select
            id="rm-module"
            className="rm-input"
            value={moduleIsOther ? OTHER : draft.module || ""}
            onChange={(e) => handleModuleChange(e.target.value)}
            disabled={!draft.pillar}
          >
            <option value="">Select a module</option>
            {availableModules.map((module) => (
              <option key={module.value} value={module.value}>
                {module.label}
              </option>
            ))}
            <option value={OTHER}>Other</option>
          </select>
          <small className="rm-muted">
            Select a module associated with the chosen pillar.
          </small>
        </div>

        {draft.pillar && moduleIsOther && (
          <div className="rm-field">
            <label className={labelClass("module")} htmlFor="rm-custom-module">
              Specify other module *
            </label>
            <input
              id="rm-custom-module"
              className="rm-input"
              placeholder="Enter module name"
              value={draft.module || ""}
              onChange={(e) => set({ module: e.target.value })}
            />
          </div>
        )}

        <div className="rm-field">
          <label className={labelClass("category")} htmlFor="rm-category">
            Topic/Category *
          </label>
          <select
            id="rm-category"
            className="rm-input"
            value={categoryIsOther ? OTHER : draft.category || ""}
            onChange={(e) => handleCategoryChange(e.target.value)}
            disabled={!draft.pillar || (!selectedModule && !moduleIsOther)}
          >
            <option value="">Select a topic</option>
            {availableTopics.map((category) => (
              <option key={category} value={category}>{category}</option>
            ))}
            <option value={OTHER}>Other</option>
          </select>
          {moduleIsOther && (
            <small className="rm-muted">
              All curriculum topics are available when Other is selected for the module.
            </small>
          )}
        </div>

        {draft.pillar && (selectedModule || moduleIsOther) && categoryIsOther && (
          <div className="rm-field">
            <label className={labelClass("category")} htmlFor="rm-custom-category">
              Specify other topic/category *
            </label>
            <input
              id="rm-custom-category"
              className="rm-input"
              placeholder="Enter topic or category"
              value={draft.category || ""}
              onChange={(e) => set({ category: e.target.value })}
            />
          </div>
        )}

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
          className="cr-btn"
          onClick={onBack}
        >
          Back to Resource Information
        </button>

        <button
          type="button"
          className="cr-btn cr-btn--primary"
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
