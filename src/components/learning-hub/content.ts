import {
  BookOpen,
  Inbox,
  CalendarCheck,
  CalendarDays,
  ClipboardList,
  School,
  TrendingUp,
  UserCheck,
  Users,
  LayoutDashboard,
  type LucideIcon,
} from "lucide-react";

// Editorial copy only. None of this is database content, and no figures are implied.

export const HUB_MODULES = [
  {
    number: "01",
    title: "Understand Technology",
    text: "Introduction to technology, digital literacy and understanding how technology works.",
  },
  {
    number: "02",
    title: "Create with Technology",
    text: "Developing creative confidence through digital tools and practical technology projects.",
  },
  {
    number: "03",
    title: "Innovate with AI",
    text: "Exploring artificial intelligence, responsible use and creative problem-solving.",
  },
] as const;

export type HubArea = {
  to: string;
  label: string;
  short: string;
  summary: string;
  Icon: LucideIcon;
  rules: string[];
};

export const HUB_AREAS: HubArea[] = [
  {
    to: "/admin/learning-hub/requests",
    label: "Access Requests",
    short: "Requests",
    summary: "Confirm students, tutors and reviewers. Every decision is recorded with its reason.",
    Icon: Inbox,
    rules: [
      "Nobody learns or teaches until an administrator confirms them.",
      "A rejected application must include a reason.",
    ],
  },
  {
    to: "/admin/learning-hub/schools",
    label: "Schools",
    short: "Schools",
    summary: "Register partner schools. Learners, classes and enrolments belong to one school.",
    Icon: School,
    rules: ["A learner and their class must belong to the same school."],
  },
  {
    to: "/admin/learning-hub/facilitators",
    label: "Facilitators & Staff",
    short: "Facilitators",
    summary: "Invite facilitators, deactivate them, and assign tutors and reviewers to modules.",
    Icon: UserCheck,
    rules: [
      "One person may be both tutor and reviewer for a module.",
      "A reviewer can never approve a lesson they authored.",
      "Only active facilitators can be assigned to classes or modules.",
    ],
  },
  {
    to: "/admin/learning-hub/learners",
    label: "Learners & Consent",
    short: "Learners",
    summary: "Create learner records, record guardian consent, and activate or suspend learners.",
    Icon: Users,
    rules: [
      "Guardians do not have accounts. Administrators record their details and consent.",
      "Consent must be recorded before a learner can be activated. Withdrawing it suspends access.",
      "Learner registration and sign-in are not available at launch.",
    ],
  },
  {
    to: "/admin/learning-hub/classes",
    label: "Terms & Classes",
    short: "Classes",
    summary: "Plan terms, run AI for Teens classes, and manage each class roster.",
    Icon: CalendarDays,
    rules: [
      "Only the AI for Teens programme runs learner classes at launch.",
      "Learners can only be enrolled in a class at their own school.",
    ],
  },
  {
    to: "/admin/learning-hub/modules",
    label: "Modules & Lessons",
    short: "Modules",
    summary:
      "Shape the modules, write lessons, attach materials, and route lessons through review.",
    Icon: BookOpen,
    rules: [
      "Modules are purchased independently. Finishing one never unlocks another.",
      "A lesson cannot be published without approval, and nobody approves a lesson they authored.",
    ],
  },
  {
    to: "/admin/learning-hub/assignments",
    label: "Assignments & Projects",
    short: "Assignments",
    summary: "Publish assignments and projects to classes, then review learner submissions.",
    Icon: ClipboardList,
    rules: [
      "Assignments must use a lesson that the class delivers.",
      "Only published assignments are visible to learners.",
    ],
  },
  {
    to: "/admin/learning-hub/attendance",
    label: "Attendance",
    short: "Attendance",
    summary: "Record attendance for each class session.",
    Icon: CalendarCheck,
    rules: ["Attendance can only be recorded for learners enrolled in that class."],
  },
  {
    to: "/admin/learning-hub/progress",
    label: "Progress",
    short: "Progress",
    summary: "Track each learner's progress through the lessons their class delivers.",
    Icon: TrendingUp,
    rules: ["Progress covers the published lessons delivered to the class."],
  },
];

export const HUB_OVERVIEW = {
  label: "Overview",
  short: "Overview",
  Icon: LayoutDashboard,
  to: "/admin/learning-hub",
} as const;
