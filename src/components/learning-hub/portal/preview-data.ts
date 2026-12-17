// PREVIEW ONLY. Sample data for /preview/learning-hub so the portal screens can be
// reviewed before the Learning Hub migrations are applied. Not used by any live route.
// Remove this file, src/routes/preview.learning-hub.tsx and the `preview` props before merge.
import type { Portal } from "./StudentPortal";
import type { Workspace } from "./TutorWorkspace";
import type { Request } from "../RequestsPanel";

export const PREVIEW_STUDENT: Portal = {
  learner: {
    id: "preview-learner",
    learnerCode: "CHR-26-0014",
    displayName: "Amani Otieno",
    status: "active",
    schoolName: "Nairobi Academy",
    dateOfBirth: "2011-05-14",
    guardianName: "Grace Otieno",
    consentRecorded: true,
  },
  classes: [
    { id: "c1", name: "AI Explorers · Saturday", programSlug: "ai-for-teens", facilitatorName: "Wanjiru Kamau", termName: "Term 2" },
  ],
  modules: [
    {
      id: "m1",
      title: "Understand Technology",
      description: "How computers think, how AI learns from data, and how to use it responsibly.",
      lessons: [
        { id: "l1", title: "What is an algorithm?", content: "An algorithm is a clear set of steps that solves a problem.\n\nTry writing the steps for making a sandwich, then give them to a friend who must follow them exactly.", state: "completed", notes: "Great detective work." },
        { id: "l2", title: "How machines learn from examples", content: "Machine learning finds patterns in many examples.\n\nSort 20 photos into 'cat' and 'not cat' and notice what helped you decide.", state: "in_progress", notes: null },
        { id: "l3", title: "Spotting AI-made images", content: "Look for small errors: hands, text, reflections.", state: "not_started", notes: null },
      ],
    },
    {
      id: "m2",
      title: "Create with Technology",
      description: "Digital tools for making posters, stories and short films.",
      lessons: [
        { id: "l4", title: "Designing a poster with AI help", content: "Write a prompt, judge the result, then improve it.", state: "not_started", notes: null },
      ],
    },
  ],
  progress: { completed: 1, total: 4, percent: 25 },
  assignments: [
    { id: "a1", classId: "c1", title: "Algorithm recipe", instructions: "Write the steps for a task at home. Include at least five steps and one step that could go wrong.", kind: "assignment", dueAt: "2026-07-12T09:00:00.000Z", lessonTitle: "What is an algorithm?", submitted: true },
    { id: "a2", classId: "c1", title: "AI story poster", instructions: "Design one poster for a short story using an AI image tool. Explain which prompt you used and what you changed.", kind: "project", dueAt: "2026-07-26T09:00:00.000Z", lessonTitle: "Designing a poster with AI help", submitted: false },
  ],
  submissions: [
    { id: "s1", assignmentId: "a1", status: "reviewed", feedback: "Clear steps and a smart failure case.", submittedAt: "2026-07-05T10:20:00.000Z" },
  ],
  attendanceRate: 92,
};

const lessonBase = { content: "", sortOrder: 0, reviewNotes: null, isAuthor: false };

export const PREVIEW_TUTOR: Workspace = {
  modules: [
    {
      id: "m1", title: "Understand Technology", description: "How computers think, how AI learns from data, and how to use it responsibly.", programSlug: "ai-for-teens", status: "published", role: "tutor",
      lessons: [
        { ...lessonBase, id: "l1", title: "What is an algorithm?", content: "An algorithm is a clear set of steps that solves a problem.", status: "published", approvalStatus: "approved", isAuthor: true, sortOrder: 1 },
        { ...lessonBase, id: "l2", title: "How machines learn from examples", content: "Machine learning finds patterns in many examples.", status: "submitted", approvalStatus: "pending_review", isAuthor: true, sortOrder: 2 },
        { ...lessonBase, id: "l3", title: "Spotting AI-made images", content: "", status: "draft", approvalStatus: "rejected", reviewNotes: "Add two worked examples before resubmitting.", isAuthor: true, sortOrder: 3 },
      ],
    },
    {
      id: "m2", title: "Create with Technology", description: "Digital tools for making posters, stories and short films.", programSlug: "ai-for-teens", status: "published", role: "both",
      lessons: [
        { ...lessonBase, id: "l4", title: "Mood boards with an image tool", content: "Collect five images that match a feeling, then explain your choices.", status: "submitted", approvalStatus: "pending_review", sortOrder: 1 },
      ],
    },
    {
      id: "m3", title: "Innovate with AI", description: "Exploring responsible use and creative problem solving with AI.", programSlug: "ai-for-teens", status: "draft", role: "tutor",
      lessons: [],
    },
  ],
  classes: [{ id: "c1", name: "AI Explorers · Saturday" }, { id: "c2", name: "AI Explorers · Weekday" }],
  assignments: [
    { id: "a1", classId: "c1", className: "AI Explorers · Saturday", lessonId: "l1", lessonTitle: "What is an algorithm?", title: "Algorithm recipe", kind: "assignment", dueAt: "2026-07-12T09:00:00.000Z", status: "published" },
  ],
};

export const PREVIEW_REQUESTS: Request[] = [
  { id: "r1", requestedRole: "student", displayName: "Kevin Mwangi", email: null, phone: null, dateOfBirth: "2012-02-08", schoolName: "Riara Springs School", guardianName: "Esther Mwangi", guardianPhone: "0712 000 111", guardianEmail: "esther@example.com", bio: null, status: "pending", decisionReason: null, createdAt: "2026-07-01T08:00:00.000Z" },
  { id: "r2", requestedRole: "tutor", displayName: "Joy Achieng", email: null, phone: "0722 555 010", dateOfBirth: null, schoolName: null, guardianName: null, guardianPhone: null, guardianEmail: null, bio: "Primary-school ICT teacher. Has run robotics clubs for four years.", status: "pending", decisionReason: null, createdAt: "2026-07-02T08:00:00.000Z" },
  { id: "r3", requestedRole: "reviewer", displayName: "Daniel Njoroge", email: null, phone: "0733 444 222", dateOfBirth: null, schoolName: null, guardianName: null, guardianPhone: null, guardianEmail: null, bio: "Software engineer working on applied machine learning.", status: "pending", decisionReason: null, createdAt: "2026-07-03T08:00:00.000Z" },
];
