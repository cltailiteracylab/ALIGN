export function resourceFromContribution(item) {
  const d = item?.data || {};
  const moduleValue = d.pillar || d.module || "foundations";
  const moduleMap = {
    "1": "foundations", "2": "understanding", "3": "prompting", "4": "ethics",
    foundations: "foundations", understanding: "understanding", prompting: "prompting", ethics: "ethics",
  };
  const module = moduleMap[moduleValue] || "foundations";
  const competencies = d.learningSupported?.length ? d.learningSupported : (d.tags?.length ? d.tags : ["AI literacy"]);
  const objectives = String(d.learningObjectives || "").split(/\r?\n/).map(x => x.trim()).filter(Boolean);
  const duration = d.completionTime || "Not specified";
  return {
    id: item.id, title: item.title || d.title || "Untitled resource",
    module, curriculumModule: d.module || "", pillar: d.pillar || "", level: d.difficulty || "Literacy", format: item.format || d.resourceType || "Material",
    type: d.resourceType || item.type || "Teaching material",
    topic: d.category || "AI literacy", author: d.authorName || item.author || "ALIGN educator",
    audience: (d.audience || []).join(", ") || "Educators", updated: d.lastUpdated || item.detailDate || "",
    duration, used: 0, downloads: 0, rating: 0, reviews: 0,
    origin: d.origin === "ai_generated" ? "AI-generated" : d.origin === "ai_assisted" ? "Human-created with AI assistance" : "Human-created",
    description: d.description || "Educator-contributed teaching material.",
    competencies, objectives, fileName: d.fileName || "", file: d.file || null, link: d.link || "",
    fileData: d.fileData || "", status: item.status || "Submitted",
    contribution: true,
    institution: d.institution || "",
    prerequisites: d.prerequisites || "",
    license: d.license || "",
    researchTitle: d.researchTitle || d.researchLink || "",
    researchLink: d.researchLink || "",
    teachingNotes: d.teachingNotes || "",
    studentCount: d.studentCount || "",
    usedInClass: Boolean(d.usedInClass),
    aiTool: d.aiTool || "",
    tags: d.tags || [],
    fileUrl: d.fileUrl || "",
  };
}
