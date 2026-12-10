// ALIGN CONTENT CATALOG
// Add or edit built-in materials in the RESOURCES array below. Each R(...) entry is one resource.
// Keep each resource id unique. Required fields: id, title, module, type, topic, author, audience,
// updated, used, downloads, students, rating, reviews, origin, description, objectives.
// Put a local file in public/materials/ and pass its path as the final optional R(...) argument.
// Example below. Catalog resources are served as static files; no backend is required.
export const MODULES=[
 {id:'foundations',name:'AI Foundations',icon:'Brain',blurb:'How AI and large language models work.'},
 {id:'ethics',name:'Ethics & Responsible Use',icon:'Scale',blurb:'Bias, privacy, fairness and transparency.'},
 {id:'prompting',name:'Prompting & Tools',icon:'MessageSquare',blurb:'Effective prompting and evaluating outputs.'},
 {id:'teaching',name:'Teaching with AI',icon:'GraduationCap',blurb:'Course design and assessment with AI.'},
 {id:'integrity',name:'Academic Integrity',icon:'ShieldCheck',blurb:'Policies, citation and honest AI use.'}]
export const COMPETENCIES=['Understanding AI systems','Evaluating AI-generated information','Recognizing bias','Responsible AI use','Prompt engineering','Privacy & data protection','Academic integrity','AI-supported teaching & assessment']
export const DURATIONS=['Under 15 minutes','15–30 minutes','30–60 minutes','1–2 hours','Multi-session']
export const FORMATS=['Lesson Plan','Worksheet','Guide','Video','Slide Deck','Case Study','Interactive Activity','Toolkit']
export const TYPES=['Lesson Plan','Worksheet','Video','Guide','Case Study','Slide Deck']
export const TOPICS=['Basics','Bias','Prompting','Assessment','Policy','Research']
export const AUDIENCES=['Students','Faculty','Both']
const R=(id,title,module,_legacyLevel,type,topic,author,audience,updated,used,downloads,students,rating,reviews,origin,description,objectives,fileUrl="")=>({id,title,module,competencies:(({r1:['Understanding AI systems','Evaluating AI-generated information'],r2:['Understanding AI systems','Evaluating AI-generated information'],r3:['Understanding AI systems','Evaluating AI-generated information'],r4:['Recognizing bias','Responsible AI use'],r5:['Privacy & data protection','Responsible AI use'],r6:['Prompt engineering','Evaluating AI-generated information'],r7:['Evaluating AI-generated information','Prompt engineering'],r8:['Prompt engineering','Evaluating AI-generated information'],r9:['AI-supported teaching & assessment','Responsible AI use'],r10:['AI-supported teaching & assessment','Academic integrity'],r11:['Academic integrity','Responsible AI use'],r12:['Academic integrity','Responsible AI use']})[id]||['Responsible AI use']),duration:({r1:'30–60 minutes',r2:'30–60 minutes',r3:'Under 15 minutes',r4:'1–2 hours',r5:'15–30 minutes',r6:'1–2 hours',r7:'15–30 minutes',r8:'30–60 minutes',r9:'1–2 hours',r10:'15–30 minutes',r11:'30–60 minutes',r12:'1–2 hours'})[id]||'30–60 minutes',format:type,type,topic,author,audience,updated,used,downloads,students,rating,reviews,origin,description,objectives,fileUrl})
// To add a resource in code, copy an R(...) entry and give it a new unique id.
// Optional final argument: a file path inside public/, for example "/materials/my-resource.pdf".
// Example:
// R("r13", "My New Activity", "foundations", "Beginner", "Worksheet", "Basics",
//   "Your Name", "Faculty", "2026-12-08", 0, 0, 0, 0, 0, "Human-created",
//   "A short description of the material.", ["Learning objective one"], "/materials/my-new-activity.pdf"),
export const RESOURCES=[
R('r1','What Is Generative AI? A First Lesson','foundations','Beginner','Lesson Plan','Basics','Dr. A. Rivera','Students','2026-09-20',48,312,1240,4.8,41,'Human-created','A 50-minute lesson introducing generative AI, tokens and training data.',['Define generative AI','Explain how LLMs predict text','Identify common limitations']),
R('r2','How Large Language Models Work','foundations','Intermediate','Slide Deck','Basics','Prof. L. Chen','Both','2026-08-02',31,220,780,4.6,28,'Human-created with AI assistance','Slides and notes explaining transformers, training and hallucination.',['Describe training vs inference','Explain hallucinations','Discuss model limits']),
R('r3','AI Myths vs Reality Worksheet','foundations','Beginner','Worksheet','Basics','M. Okafor','Students','2026-10-11',22,154,undefined,4.2,12,'AI-generated','Fact-check common claims about AI in small groups.',['Separate hype from evidence','Practice source checking']),
R('r4','Spotting Bias in AI Outputs','ethics','Intermediate','Case Study','Bias','Dr. S. Patel','Both','2026-09-05',39,265,910,4.9,52,'Human-created','Case studies of biased outputs in hiring, imaging and search.',['Identify sources of bias','Propose mitigations','Evaluate fairness tradeoffs']),
R('r5','Privacy and Data in AI Tools','ethics','Beginner','Guide','Policy','J. Alvarez','Both','2026-07-14',27,190,540,4.4,19,'Human-created','Guide to what happens to data you enter into AI tools.',['Understand data retention','Apply privacy-safe habits']),
R('r6','Prompting Fundamentals Workshop','prompting','Beginner','Lesson Plan','Prompting','Dr. K. Nguyen','Students','2026-10-01',55,402,1680,4.7,63,'Human-created with AI assistance','Hands-on workshop on role, context, task and format prompting.',['Write clear prompts','Iterate on outputs','Compare model responses']),
R('r7','Evaluating AI Answers Critically','prompting','Intermediate','Worksheet','Prompting','Prof. T. Brooks','Students','2026-08-28',33,241,860,4.5,30,'Human-created','Checklist and exercises for verifying AI claims and citations.',['Verify facts and sources','Detect fabricated references']),
R('r8','Advanced Prompt Chains for Research','prompting','Advanced','Video','Research','Dr. M. Haddad','Faculty','2026-06-19',12,98,undefined,4.0,8,'AI-generated','Video walkthrough of multi-step prompting for literature review.',['Design prompt chains','Audit research outputs']),
R('r9','Redesigning Assignments for the AI Era','teaching','Intermediate','Guide','Assessment','Dr. E. Martin','Faculty','2026-10-18',44,330,undefined,4.8,47,'Human-created','Frameworks for AI-resilient and AI-integrated assignments.',['Redesign an assessment','Set AI-use levels','Write clear instructions']),
R('r10','Syllabus Language for AI Use','teaching','Beginner','Guide','Policy','R. Singh','Faculty','2026-09-30',61,455,undefined,4.6,36,'Human-created with AI assistance','Template statements for allowing, limiting or prohibiting AI.',['Draft a course AI policy','Communicate expectations']),
R('r11','Citing and Disclosing AI Use','integrity','Beginner','Lesson Plan','Policy','L. Fischer','Both','2026-08-15',37,278,1020,4.5,33,'Human-created','Teaches APA/MLA styles for AI and honest disclosure statements.',['Cite AI tools correctly','Write disclosure statements']),
R('r12','Academic Integrity Case Clinic','integrity','Advanced','Case Study','Assessment','Prof. D. Osei','Both','2026-07-30',18,132,360,4.3,14,'Human-created','Debate-based scenarios on ambiguous AI use in coursework.',['Weigh integrity scenarios','Apply policy to cases'])]
export const RESEARCH=[{title:'Generative AI in Higher Education: A Review (sample)',url:'https://scholar.google.com'},{title:'Student Perceptions of AI Literacy (sample)',url:'https://scholar.google.com'}]
export const QUIZ=[
 {q:'Large language models mainly work by…',o:['Looking up facts in a database','Predicting likely next tokens','Reasoning like humans'],a:1},
 {q:'A "hallucination" is…',o:['A confident but false output','A slow response','An image artifact'],a:0},
 {q:'Best habit before using an AI claim in your work?',o:['Trust it','Verify with reliable sources','Ask the AI if it is right'],a:1},
 {q:'Which is a privacy-safe practice?',o:['Paste student records into a chatbot','Remove personal data before prompting','Share your password for context'],a:1},
 {q:'Biased training data can lead to…',o:['Fairer outputs','Unequal or skewed outputs','No effect'],a:1}]
