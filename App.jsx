import { useMemo, useState } from "react";
import "./App.css";

// ==========================================
// LEARNING SUPPORTED OPTIONS
// ==========================================

const learningSupportedOptions = [
  "Creating / Design",
  "Communication",
  "Reflection",
];

// ==========================================
// SAMPLE RESOURCE DATA
// ==========================================

const resources = [
  {
    id: "1",
    topic: "AI Fundamentals",
    title: "Introduction to Generative AI",
    description:
      "Introduce core concepts, explore classroom examples, and discuss what generative AI can and cannot do.",
    author: "Dr. Elena Rivera",
    difficulty: "Beginner",
    type: "Document",
    format: "Lesson plan · Document",
    duration: 20,
    rating: 4.8,
    reviews: 24,
    uses: 1248,
    updated: "2026-11-12",
    learning_supported: ["Communication", "Reflection"],
  },
  {
    id: "2",
    topic: "Responsible AI",
    title: "AI Ethics in Education",
    description:
      "Guide a structured discussion on privacy, academic integrity, and responsible AI use in teaching.",
    author: "Dr. Maya Chen",
    difficulty: "Intermediate",
    type: "Document",
    format: "Discussion guide · Document",
    duration: 45,
    rating: 4.9,
    reviews: 18,
    uses: 862,
    updated: "2026-11-10",
    learning_supported: [
      "Creating / Design",
      "Communication",
      "Reflection",
    ],
  },
  {
    id: "3",
    topic: "Prompt Engineering",
    title: "Prompt Engineering for Educators",
    description:
      "Build better prompts with practical templates for lesson planning, feedback, and classroom activities.",
    author: "Prof. Daniel Okafor",
    difficulty: "Beginner",
    type: "Slides",
    format: "Workshop slides · PPTX",
    duration: 30,
    rating: 4.7,
    reviews: 32,
    uses: 1086,
    updated: "2026-11-08",
    learning_supported: ["Creating / Design", "Reflection"],
  },
  {
    id: "4",
    topic: "Responsible AI",
    title: "Understanding AI Bias",
    description:
      "Use real-world scenarios to identify biased outputs and evaluate their impact on learners.",
    author: "Dr. Priya Nair",
    difficulty: "Intermediate",
    type: "Article",
    format: "Activity pack · Article",
    duration: 60,
    rating: 4.8,
    reviews: 21,
    uses: 734,
    updated: "2026-10-22",
    learning_supported: ["Communication", "Reflection"],
  },
  {
    id: "5",
    topic: "AI Fundamentals",
    title: "Machine Learning Explained",
    description:
      "Explore how machine learning works through accessible examples and classroom activities.",
    author: "Dr. Elena Rivera",
    difficulty: "Beginner",
    type: "Video",
    format: "Video lesson · MP4",
    duration: 12,
    rating: 4.6,
    reviews: 15,
    uses: 621,
    updated: "2026-11-11",
    learning_supported: ["Communication"],
  },
  {
    id: "6",
    topic: "Prompt Engineering",
    title: "Creating Better AI Prompts",
    description:
      "Learn techniques for writing clear prompts and evaluating AI-generated responses.",
    author: "Prof. Daniel Okafor",
    difficulty: "Advanced",
    type: "Slides",
    format: "Workshop slides · PPTX",
    duration: 25,
    rating: 4.7,
    reviews: 12,
    uses: 512,
    updated: "2026-10-15",
    learning_supported: ["Creating / Design", "Reflection"],
  },
  {
    id: "7",
    topic: "Responsible AI",
    title: "AI and Student Privacy",
    description:
      "Understand privacy considerations when introducing AI tools into learning environments.",
    author: "Dr. Maya Chen",
    difficulty: "Intermediate",
    type: "Document",
    format: "Teaching guide · Document",
    duration: 35,
    rating: 4.9,
    reviews: 27,
    uses: 905,
    updated: "2026-09-10",
    learning_supported: [
      "Creating / Design",
      "Communication",
      "Reflection",
    ],
  },
  {
    id: "8",
    topic: "AI Fundamentals",
    title: "AI Literacy for Beginners",
    description:
      "An introductory resource covering AI concepts, applications, and limitations.",
    author: "Dr. Priya Nair",
    difficulty: "Beginner",
    type: "Article",
    format: "Reading material · Article",
    duration: 10,
    rating: 4.5,
    reviews: 11,
    uses: 430,
    updated: "2026-09-28",
    learning_supported: ["Communication", "Reflection"],
  },
];

// ==========================================
// CURRICULUM PILLARS AND MODULES
// ==========================================

const pillars = [
  {
    id: "2",
    title: "Understand the Scope and Technical Dimensions of AI",
    modules: [
      {
        id: "2.1",
        title: "Introduction to AI and Machine Learning",
        topics: [
          "Definitions and history of AI",
          "The subfields of AI",
          "Applications of AI",
          "Categories of Machine Learning",
          "AI in Education vs AI Education vs AI Literacy",
        ],
        objectives: [
          "Describe the range of AI fields and subfields and historical developments.",
          "Discuss the History of AI and identify technological advances that were catalysts and barriers.",
          "Define contemporary AI paradigms and real-world applications.",
          "Define AI Literacy and explain how it differs from AI in Education and AI Education.",
        ],
      },
      {
        id: "2.2",
        title: "Knowledge vs Data in AI: Symbolic AI and Neural Networks",
        topics: [
          "Symbolic AI",
          "Neural Networks",
          "Symbolic AI and Cognitive Architectures",
          "Big Data and Deep Learning",
          "Neural Networks applications",
          "Deep Learning",
        ],
        objectives: [
          "Explain the difference between symbolic AI models and deep learning models.",
          "Explain how human cognition and models of the brain have inspired AI systems.",
          "Describe how Big Data enables contemporary AI models.",
          "Identify use cases where Symbolic AI is preferable over Deep Neural Networks.",
        ],
      },
      {
        id: "2.3",
        title: "Generative AI and WWW Search Engines",
        topics: [
          "Search Engines",
          "Generative AI Models",
          "Retrieval Augmented Generation (RAG)",
        ],
        objectives: [
          "Explain differences between search-based and generative approaches to information retrieval.",
          "Describe how RAG integrates external data into generative models.",
          "Analyze AI-driven search results.",
          "Critique AI hallucinations and how generative models prioritize probability over factuality.",
        ],
      },
      {
        id: "2.4",
        title: "Large Language Models",
        topics: [
          "LLM Models Phases: Training and Generating",
          "Natural Language Processing",
          "Transformer models",
          "Attention Mechanism",
          "Evaluation of Foundational AI Models",
        ],
        objectives: [
          "Describe deep neural networks, transformer algorithms, and the attention mechanism.",
          "Understand key LLM terminology, including prompt, token, and fine-tuning.",
          "Interpret the architecture of neural networks and large language models.",
        ],
      },
      {
        id: "2.5",
        title: "Training Large Language Models for Generative AI",
        topics: [
          "Pre-Training, Parameters, Features",
          "Fine-tuning and Reinforcement Learning",
          "Training process for ChatGPT",
          "GPT Models 1–4 Journey",
        ],
        objectives: [
          "Trace and describe an LLM training process using big data.",
          "Compare neural architectures on classification and generative tasks.",
          "Critique the design of large language models, including scalability and resource usage.",
        ],
      },
    ],
  },
  {
    id: "3",
    title: "Learn How to Interact with AI Technologies",
    modules: [
      {
        id: "3.1",
        title: "Human-AI Interaction Modes",
        topics: [
          "Human-AI interaction",
          "Co-Creative AI: Human-AI collaboration",
          "Modalities of Interaction",
          "AI Identity Ecosystem",
          "Human-Centered AI",
        ],
        objectives: [
          "Recognize modalities and examples of human-AI interaction.",
          "Summarize human-AI interaction principles.",
          "Differentiate between Human-AI and AI-AI interaction modes.",
          "Discuss how AI identity affects user trust.",
        ],
      },
      {
        id: "3.2",
        title: "Interacting with Generative AI Models",
        topics: [
          "Open Source and Closed Source LLMs",
          "Generative AI applications",
          "Best Practices for interacting with LLMs",
          "AI Content generation",
          "AI and writing",
        ],
        objectives: [
          "Compare open-source and closed-source LLMs.",
          "Analyze differences between multimodal and text-only models.",
          "Clarify intellectual property guidelines for generated content.",
          "Use generative AI tools for creative or professional tasks.",
        ],
      },
      {
        id: "3.3",
        title: "Prompt Engineering to Enhance Student Learning",
        topics: [
          "Using AI for Learning Interventions",
          "Using Search, Generative AI, and RAG models to study",
          "Structure of a Prompt",
          "Using Gen AI for testing and assessment",
          "Learning to code using AI",
        ],
        objectives: [
          "Describe how to construct effective prompts.",
          "Refine prompts or system parameters for better outputs.",
          "Explain how RAG can reduce hallucinations in learning contexts.",
          "Design a formative assessment or quiz using generative AI.",
        ],
      },
      {
        id: "3.4",
        title: "Academic and Professional Integrity, Authorship, and Ownership in the AI Era",
        topics: [
          "Why is Academic and Professional Integrity Important?",
          "Code of Student and Professional Conduct",
          "Types of Academic and Professional Misconduct using AI",
          "Reasons and Strategies to Avoid Misconduct when using AI",
          "Understanding AI Sanctions and Policies",
          "Intellectual Property: Authorship and Ownership",
        ],
        objectives: [
          "Compare plagiarism and the use of AI while writing a report.",
          "Develop ethical guidelines for academic integrity and AI-supported learning.",
          "Critique academic misconduct policies.",
          "Write a policy for authorship and acknowledgement when using AI-generated content.",
        ],
      },
      {
        id: "3.5",
        title: "Developing Applications Using Large Language Models",
        topics: [
          "Vibe Coding/Programming with AI tools",
          "The End of Programming?",
          "Programming Libraries for AI",
          "AI - APIs",
          "AI-Assisted Programming",
        ],
        objectives: [
          "Discuss how LLM coding tools change the developer's role.",
          "Identify platforms and tools needed to develop an LLM-based application.",
          "Generate a Python application using vibe coding.",
          "Audit and debug AI-generated code or content.",
        ],
      },
    ],
  },
  {
    id: "4",
    title: "Apply Principles of Critical, Ethical, and Responsible AI Usage",
    modules: [
      {
        id: "4.1",
        title: "Responsible Use of AI",
        topics: [
          "Responsible Use of AI",
          "Responsible Use of AI in Education",
          "AI Compliance",
          "Socio-Technical frameworks",
          "Explainable Human-Centered AI",
          "Risks of Over Reliance on Generative AI",
        ],
        objectives: [
          "Discuss why responsible AI is crucial for trust, fairness, and inclusivity.",
          "Recall major regulations and frameworks around Responsible AI.",
          "Write a case study on an ambiguous example of student use of AI.",
          "Draft responsible AI guidelines.",
        ],
      },
      {
        id: "4.2",
        title: "Security and Privacy in AI",
        topics: [
          "Cyber Security and AI",
          "Physical Security and AI",
          "AI Security and Privacy vs Secure AI",
          "Critiquing and evaluating AI",
          "Fairness, Accountability, and Transparency in AI",
        ],
        objectives: [
          "Explain privacy and security fundamentals in AI.",
          "Distinguish between AI Security and AI for Security.",
          "Identify security concerns such as adversarial attacks and data poisoning.",
          "Write a case study about fair use of artists' data.",
        ],
      },
      {
        id: "4.3",
        title: "Ethical Issues in AI",
        topics: [
          "A Framework for Ethical Decision Making",
          "Ethics of Data Work",
          "AI Bias",
          "Ethics and Values-oriented AI Design",
          "Generative AI Case Studies: Classroom and Workplace",
        ],
        objectives: [
          "List typical ethical dilemmas.",
          "Explain the importance of data provenance in training sets.",
          "Interpret ethical concerns in classroom or workplace case studies.",
          "Identify design requirements that prioritize human values.",
        ],
      },
    ],
  },
  {
    id: "5",
    title: "Analyze Implications of AI on Society",
    modules: [
      {
        id: "5.1",
        title: "Perception of AI",
        topics: [
          "Perception and Mental Models",
          "Public Perception of AI",
          "Culture, Trust and AI",
          "Misconceptions of AI",
          "AI and Media",
          "AI and Identity",
        ],
        objectives: [
          "Recall facts about AI's role in everyday life.",
          "Discuss how media shapes public perception of AI.",
          "Analyze common user mental models of AI.",
          "Critique the cultural alignment of major LLMs.",
        ],
      },
      {
        id: "5.2",
        title: "Generative AI and the Future of Work",
        topics: [
          "Shifts in AI and Technology Industry",
          "Digital Economy and ICT",
          "Opportunities vs Disruptions",
          "Un-AI-able: Human vs AI",
          "Generative AI and Future of Work",
          "AI in Different Sectors and Fields",
        ],
        objectives: [
          "Outline possible labor-market shifts due to generative AI.",
          "Investigate how AI automation might affect a chosen sector.",
          "Evaluate human competencies that remain resistant to automation.",
          "Envision future job structures adaptable to AI-driven change.",
        ],
      },
      {
        id: "5.3",
        title: "AI Policy, Governance and Standards",
        topics: [
          "Types of Policy and Institutions",
          "Science Policy: Policy and Technology",
          "History of AI Policy",
          "Actors in AI Policy and Executive Orders",
          "AI and Democracy",
          "AI Regulation and Governance",
        ],
        objectives: [
          "Recognize how AI policy can address accessibility and the digital divide.",
          "Describe the impact of local and global AI legislation.",
          "Discuss AI content generation and democratic processes.",
          "Critique different AI standards approaches.",
        ],
      },
      {
        id: "5.4",
        title: "AI for Good, Sustainability, and Development",
        topics: [
          "Sustainable Development Goals",
          "Carbon footprint and Energy cost of Technology",
          "AI for Social Good",
          "Case Studies on AI for Good",
        ],
        objectives: [
          "List examples of AI projects for social good or sustainability.",
          "Analyze trade-offs between energy costs and potential benefits of AI.",
          "Discuss how AI can advance sustainability goals.",
          "Integrate human-centered AI and AI for Social Good into application requirements.",
        ],
      },
    ],
  },
];

// ==========================================
// REUSABLE COMPONENTS
// ==========================================

function StatsCard({ title, value, subtitle, icon }) {
  return (
    <div className="stat-card">
      <div className="stat-heading">
        <span>{title}</span>
        <span className="stat-icon">{icon}</span>
      </div>
      <div className="stat-value">{value}</div>
      <p>{subtitle}</p>
    </div>
  );
}

function CategoryTag({ children }) {
  return <span className="category-tag">{children}</span>;
}

// RESOURCE CARD
function ResourceCard({ resource, saved, onToggleSave }) {
  return (
    <article className="resource-card">
      <div className="card-top">
        <CategoryTag>{resource.topic}</CategoryTag>

        <button
          type="button"
          className={`bookmark-button ${saved ? "saved" : ""}`}
          onClick={() => onToggleSave(resource.id)}
          aria-label="Toggle bookmark"
        >
          {saved ? "★" : "☆"}
        </button>
      </div>

      <h3>{resource.title}</h3>

      <p className="resource-description">
        {resource.description}
      </p>

      <p className="author">By {resource.author}</p>

      <div className="resource-tags">
        <span className="difficulty">
          {resource.difficulty}
        </span>

        <span>{resource.format}</span>

        <span className="difficulty">
          Potential duration: {resource.duration} min
        </span>
      </div>

      {/* LEARNING SUPPORTED TAGS */}
      <div className="learning-supported-tags">
        <span className="learning-supported-label">
          Learning supported:
        </span>

        {(resource.learning_supported || []).map((item) => (
          <span className="learning-supported-tag" key={item}>
            {item}
          </span>
        ))}
      </div>

      <div className="resource-metrics">
        <span>
          ★ {resource.rating} ({resource.reviews} reviews)
        </span>

        <span>{resource.uses.toLocaleString()} uses</span>
      </div>

      <div className="card-bottom">
        <span>
          Updated{" "}
          {new Date(
            resource.updated + "T12:00:00"
          ).toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric",
          })}
        </span>

        <a
          href={`/resources/${resource.id}`}
          className="details-button"
        >
          View Details
        </a>
      </div>
    </article>
  );
}

// ==========================================
// MAIN APPLICATION
// ==========================================

function App() {
  const [search, setSearch] = useState("");
  const [topic, setTopic] = useState("All");
  const [difficulty, setDifficulty] = useState("All");
  const [type, setType] = useState("All");
  const [updated, setUpdated] = useState("All");
  const [duration, setDuration] = useState("All");

  const [sort, setSort] = useState("highest-rated");

  // MULTI-SELECT LEARNING SUPPORTED FILTER
  const [selectedLearning, setSelectedLearning] = useState([]);

  const [saved, setSaved] = useState(["2"]);
  const [page, setPage] = useState(1);

  const topics = [...new Set(resources.map((r) => r.topic))];
  const types = [...new Set(resources.map((r) => r.type))];

  // UPDATE FILTERS
  function updateFilter(setter, value) {
    setter(value);
    setPage(1);
  }

  // TOGGLE MULTI-SELECT OPTIONS
  function toggleLearningSupported(option) {
    setSelectedLearning((previous) =>
      previous.includes(option)
        ? previous.filter((item) => item !== option)
        : [...previous, option]
    );

    setPage(1);
  }

  // SEARCH, FILTER, AND SORT RESOURCES
  const filteredResources = useMemo(() => {
    let result = resources.filter((r) => {
      const query = search.toLowerCase().trim();

      const matchesSearch = [
        r.title,
        r.description,
        r.author,
        r.topic,
        r.type,
      ]
        .join(" ")
        .toLowerCase()
        .includes(query);

      const matchesTopic =
        topic === "All" || r.topic === topic;

      const matchesDifficulty =
        difficulty === "All" || r.difficulty === difficulty;

      const matchesType =
        type === "All" || r.type === type;

      const cutoff = Number(updated);

      const matchesDate =
        updated === "All" ||
        new Date(r.updated + "T12:00:00") >=
          new Date(Date.now() - cutoff * 86400000);

      const matchesDuration =
        duration === "All" ||
        (duration === "under15" && r.duration < 15) ||
        (duration === "15to30" &&
          r.duration >= 15 && r.duration <= 30) ||
        (duration === "31to60" &&
          r.duration > 30 && r.duration <= 60) ||
        (duration === "over60" && r.duration > 60);

      // A resource matches if it has AT LEAST ONE selected competency.
      const matchesLearning =
        selectedLearning.length === 0 ||
        selectedLearning.some((item) =>
          (r.learning_supported || []).includes(item)
        );

      return (
        matchesSearch &&
        matchesTopic &&
        matchesDifficulty &&
        matchesType &&
        matchesDate &&
        matchesDuration &&
        matchesLearning
      );
    });

    // HIGHEST RATED FIRST
    if (sort === "highest-rated") {
      result.sort(
        (a, b) =>
          (b.rating - a.rating) ||
          (b.reviews - a.reviews)
      );
    }

    // LOWEST RATED FIRST
    if (sort === "lowest-rated") {
      result.sort(
        (a, b) =>
          (a.rating - b.rating) ||
          (b.reviews - a.reviews)
      );
    }

    // MOST REVIEWS FIRST
    if (sort === "most-reviewed") {
      result.sort((a, b) => b.reviews - a.reviews);
    }

    // FEWEST REVIEWS FIRST
    if (sort === "least-reviewed") {
      result.sort((a, b) => a.reviews - b.reviews);
    }

    // MOST RECENTLY UPDATED FIRST
    if (sort === "newest") {
      result.sort((a, b) =>
        b.updated.localeCompare(a.updated)
      );
    }

    // MOST POPULAR FIRST
    if (sort === "popular") {
      result.sort((a, b) => b.uses - a.uses);
    }

    return result;
  }, [
    search,
    topic,
    difficulty,
    type,
    updated,
    duration,
    sort,
    selectedLearning,
  ]);

  // PAGINATION
  const perPage = 4;

  const totalPages = Math.max(
    1,
    Math.ceil(filteredResources.length / perPage)
  );

  const visibleResources = filteredResources.slice(
    (page - 1) * perPage,
    page * perPage
  );

  const first = filteredResources.length
    ? (page - 1) * perPage + 1
    : 0;

  const last = Math.min(
    page * perPage,
    filteredResources.length
  );

  // BOOKMARKS
  function toggleSave(id) {
    setSaved((previous) =>
      previous.includes(id)
        ? previous.filter((item) => item !== id)
        : [...previous, id]
    );
  }

  // CLEAR FILTERS
  function clearFilters() {
    setSearch("");
    setTopic("All");
    setDifficulty("All");
    setType("All");
    setUpdated("All");
    setDuration("All");
    setSort("highest-rated");
    setSelectedLearning([]);
    setPage(1);
  }

  return (
    <div className="app-shell">

      {/* MAIN NAVIGATION SIDEBAR */}
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-icon">A</span>
          <span>ALIGN</span>
        </div>

        <nav className="sidebar-nav">
          <button type="button">
            ▦ <span>Dashboard</span>
          </button>

          <button type="button" className="active">
            ▣ <span>Materials Repository</span>
          </button>

          <button type="button">
            ☆ <span>Saved Resources</span>
          </button>

          <button type="button">
            ＋ <span>Contribute a Resource</span>
          </button>

          <button type="button">
            ▤ <span>My Contributions</span>
          </button>
        </nav>

        <div className="sidebar-profile">
          <div className="profile-avatar">MC</div>

          <div>
            <strong>Dr. Maya Chen</strong>
            <span>Faculty</span>
          </div>
        </div>

        <button type="button" className="settings-button">
          ⚙ <span>Settings</span>
        </button>
      </aside>

      {/* LEARNING MODULES SIDEBAR */}
      <aside className="modules-sidebar">
        <div className="modules-heading">
          <h3>Learning modules</h3>
          <p>
            Explore the four curriculum pillars and their modules.
          </p>
        </div>

        <div className="module-list">
          {pillars.map((pillar) => (
            <details
              className="pillar-accordion"
              key={pillar.id}
            >
              <summary className="pillar-accordion-summary">
                <span className="pillar-number">
                  PILLAR {pillar.id}
                </span>

                <strong className="pillar-title">
                  {pillar.title}
                </strong>

                <span className="pillar-count">
                  {pillar.modules.length} modules
                </span>
              </summary>

              <div className="pillar-modules">
                {pillar.modules.map((module) => (
                  <details
                    className="module-accordion"
                    key={module.id}
                  >
                    <summary className="module-accordion-summary">
                      <span className="module-number">
                        {module.id}
                      </span>

                      <strong>{module.title}</strong>
                    </summary>

                    <div className="module-information">
                      <h4>Topics</h4>

                      <ul>
                        {module.topics.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>

                      <h4>Learning Objectives</h4>

                      <ul>
                        {module.objectives.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  </details>
                ))}
              </div>
            </details>
          ))}
        </div>
      </aside>

      {/* MATERIALS REPOSITORY MAIN PAGE */}
      <main className="main-content">
        <div className="topbar">
          <span>Faculty workspace</span>

          {/* RENAMED AI LITERACY LABEL */}
          <span className="workspace-tag">
            FACULTY RESOURCES
          </span>

          <div className="university">
            ♧ &nbsp; University of North Carolina Charlotte
          </div>
        </div>

        {/* WELCOME */}
        <section className="welcome-section">
          <div>
            <h1>Materials Repository</h1>

            <p>
              Browse, save, and share AI literacy teaching resources
              aligned to the approved course modules.
            </p>
          </div>

          <button
            type="button"
            className="contribute-button"
            onClick={() => alert("Contribution form coming soon!")}
          >
            Contribute a Resource + →
          </button>
        </section>

        {/* STATISTICS */}
        <section className="stats-grid">
          <StatsCard
            title="Total Resources"
            value="128"
            subtitle="Across 8 teaching topics"
            icon="▥"
          />

          <StatsCard
            title="Saved Resources"
            value={12 + saved.length - 1}
            subtitle="Your personal teaching collection"
            icon="☆"
          />

          <StatsCard
            title="My Contributions"
            value="6"
            subtitle="3 approved resources"
            icon="▤"
          />

          <StatsCard
            title="Pending Reviews"
            value="1"
            subtitle="Awaiting a reviewer"
            icon="◷"
          />
        </section>

        {/* SEARCH AND FILTERS */}
        <section className="filter-panel">
          <div className="search-box">
            <span>⌕</span>

            <input
              type="search"
              placeholder="Search AI literacy resources..."
              value={search}
              onChange={(e) =>
                updateFilter(setSearch, e.target.value)
              }
            />
          </div>

          <div className="filter-grid">
            {/* TOPIC */}
            <select
              value={topic}
              onChange={(e) =>
                updateFilter(setTopic, e.target.value)
              }
            >
              <option value="All">Topic</option>

              {topics.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>

            {/* DIFFICULTY */}
            <select
              value={difficulty}
              onChange={(e) =>
                updateFilter(setDifficulty, e.target.value)
              }
            >
              <option value="All">Difficulty Level</option>
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>

            {/* RESOURCE TYPE */}
            <select
              value={type}
              onChange={(e) =>
                updateFilter(setType, e.target.value)
              }
            >
              <option value="All">Resource Type</option>

              {types.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>

            {/* LAST UPDATED */}
            <select
              value={updated}
              onChange={(e) =>
                updateFilter(setUpdated, e.target.value)
              }
            >
              <option value="All">Last Updated</option>
              <option value="7">Last 7 Days</option>
              <option value="30">Last 30 Days</option>
              <option value="90">Last 90 Days</option>
            </select>
          </div>

          {/* ADDITIONAL FILTERS */}
          <div className="extra-filters">

            {/* POTENTIAL DURATION */}
            <select
              value={duration}
              onChange={(e) =>
                updateFilter(setDuration, e.target.value)
              }
              aria-label="Filter by potential duration"
            >
              <option value="All">Potential Duration</option>
              <option value="under15">Under 15 minutes</option>
              <option value="15to30">15–30 minutes</option>
              <option value="31to60">31–60 minutes</option>
              <option value="over60">Over 60 minutes</option>
            </select>

            {/* MULTI-SELECT LEARNING SUPPORTED */}
            <details className="learning-supported-filter">
              <summary>
                Learning Supported
                {selectedLearning.length > 0 && (
                  <span className="selected-count">
                    {selectedLearning.length}
                  </span>
                )}
              </summary>

              <div className="learning-supported-options">
                <p>Select one or more competencies:</p>

                {learningSupportedOptions.map((option) => (
                  <label key={option}>
                    <input
                      type="checkbox"
                      checked={selectedLearning.includes(option)}
                      onChange={() =>
                        toggleLearningSupported(option)
                      }
                    />
                    <span>{option}</span>
                  </label>
                ))}

                <button
                  type="button"
                  onClick={() => {
                    setSelectedLearning([]);
                    setPage(1);
                  }}
                >
                  Clear selections
                </button>
              </div>
            </details>

            {/* RESOURCE SORTING */}
            <select
              value={sort}
              onChange={(e) =>
                updateFilter(setSort, e.target.value)
              }
              aria-label="Sort resources"
            >
              <option value="highest-rated">
                Sort: Highest Rated
              </option>
              <option value="lowest-rated">
                Lowest Rated
              </option>
              <option value="most-reviewed">
                Most Reviews
              </option>
              <option value="least-reviewed">
                Fewest Reviews
              </option>
              <option value="newest">
                Recently Updated
              </option>
              <option value="popular">
                Most Popular
              </option>
            </select>

            <button
              type="button"
              className="clear-button"
              onClick={clearFilters}
            >
              Clear Filters
            </button>
          </div>
        </section>

        {/* RESOURCE SECTION */}
        <section className="resources-section">
          <div className="section-heading">
            <h2>Teaching Resources</h2>

            <div className="result-controls">
              Showing {first}–{last} of {filteredResources.length}
            </div>
          </div>

          <div className="resource-tabs">
            <button
              type="button"
              className="tab-active"
              onClick={clearFilters}
            >
              All Resources
            </button>

            <button
              type="button"
              onClick={() =>
                alert("Saved Resources view can be integrated later.")
              }
            >
              Saved Resources
            </button>
          </div>

          {/* RESOURCE CARDS */}
          <div className="resource-grid">
            {visibleResources.length > 0 ? (
              visibleResources.map((resource) => (
                <ResourceCard
                  key={resource.id}
                  resource={resource}
                  saved={saved.includes(resource.id)}
                  onToggleSave={toggleSave}
                />
              ))
            ) : (
              <div className="empty-state">
                <h3>No resources found</h3>

                <p>
                  Try changing your search or filters.
                </p>

                <button
                  type="button"
                  onClick={clearFilters}
                >
                  Clear All Filters
                </button>
              </div>
            )}
          </div>
        </section>

        {/* PAGINATION */}
        <footer className="pagination">
          <span>
            {filteredResources.length} sample resources
          </span>

          <div className="pagination-buttons">
            <button
              type="button"
              disabled={page === 1}
              onClick={() => setPage((p) => p - 1)}
            >
              Previous
            </button>

            {Array.from(
              { length: totalPages },
              (_, i) => i + 1
            ).map((number) => (
              <button
                type="button"
                key={number}
                className={page === number ? "current-page" : ""}
                onClick={() => setPage(number)}
              >
                {number}
              </button>
            ))}

            <button
              type="button"
              disabled={page === totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </button>
          </div>
        </footer>
      </main>
    </div>
  );
}

export default App;