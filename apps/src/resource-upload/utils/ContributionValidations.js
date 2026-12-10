
export const validateResourceInformation = (draft) =>
  Boolean(
    (draft.file || draft.link?.trim()) &&
    draft.title?.trim() &&
    draft.description?.trim() &&
    draft.resourceType &&
    draft.usedInClass !== null &&
    draft.usedInClass !== undefined &&
    (!draft.usedInClass ||
      (Number.isInteger(Number(draft.studentCount)) &&
        Number(draft.studentCount) > 0))
  );


export const validateMetadata = (draft) =>
  Boolean(
    draft.authorName?.trim() &&
    draft.institution?.trim() &&
    draft.creationDate &&
    draft.lastUpdated &&
    draft.creationDate <= draft.lastUpdated &&
    draft.license &&
    draft.pillar &&
    draft.module?.trim() &&
    draft.category &&
    draft.learningObjectives?.trim() &&
    draft.audience?.length > 0 &&
    draft.difficulty &&
    draft.completionTime &&
    draft.learningSupported?.length > 0 &&
    draft.instructorOnly !== null &&
    draft.instructorOnly !== undefined &&
    (draft.origin === "human" ||
      (draft.aiTool?.trim() &&
        draft.aiUsageDescription?.trim()))
  );

