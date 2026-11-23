# ChoraNami Learning Hub: database and access design

**Status: review only.** No tables, policies, accounts, storage buckets, or authentication settings will be changed until this design is approved.

## 1. Boundaries

- Preserve all current website pages, the existing 23 database tables and their data, guardian/Marketplace accounts, Shop, and current sign-in.
- Use the existing Lovable Cloud Auth project, not a second Auth service. Each learner gets a distinct Auth identity and UUID, never a shared parent login.
- Use the confirmed ChoraNami-owned domain for non-deliverable, email-shaped learner aliases. Learners enter their unique learner ID and password; personal email is not required. The exact owned domain/subdomain and alias format can be selected during implementation.
- Authorized staff provision learner accounts through server-only logic. Learners cannot assign themselves a Hub role. Keep global email confirmation and parent signup settings unchanged; confirm each staff-created alias account individually. Since aliases cannot receive mail, account recovery is performed by authorized staff, with passwords reset securely rather than emailed.
- The existing Auth signup trigger creates a basic `profiles` row for each Auth identity. A learner's row remains tied to that learner's own UUID and is not a guardian or Marketplace creator profile.
- Store only the learner information needed for classes and learning. Do not add parent-account links, birth dates, home addresses, or public child portfolios in this phase.

## 2. Roles

Keep the existing `user_roles` table and its `admin`, `editor`, and `viewer` roles unchanged. Add a separate `learning_roles` table for Hub-only `learner` and `facilitator` assignments. This avoids changing the website's existing role system and makes the Hub boundary explicit.

`learning_roles` will contain a unique user UUID, role (`learner` or `facilitator`), who assigned it, and assignment time. User UUIDs in new application tables remain plain UUIDs rather than foreign keys to Auth. Only an existing site admin may assign or remove Hub roles, through a server-side function that verifies the existing admin role. No client-side role changes or user-editable metadata determine access. One Auth identity may hold only one Learning Hub role; learner status takes precedence in every route and data-access check.

## 3. Proposed tables and relationships

All new tables use UUID primary keys, timestamps, appropriate indexes, and constrained status values. Relationships are summarized below; no existing data table is renamed or removed.

| Table | Core fields and relationships |
|---|---|
| `learning_roles` | `user_id` (unique plain UUID), `role` (`learner` or `facilitator`), `assigned_by`, `assigned_at`. Roles are managed by admins only. |
| `learning_schools` | School name and active status. One school has many learner records and classes. |
| `learning_facilitators` | Unique Auth user UUID, display name, and active status. One facilitator may be assigned multiple classes. |
| `learning_learners` | Unique Auth user UUID, unique ChoraNami learner ID, display name, school, and account status. No guardian-account link. |
| `learning_classes` | School, assigned facilitator, class name, term, active status, and optional link to an existing programme slug. |
| `learning_enrollments` | Join between learner and class, with enrollment status and a unique learner/class pair. |
| `learning_lessons` | Class, title, instructions/content, display order, and draft/published status. |
| `learning_resources` | Lesson, title, file metadata, private storage key, and display order. |
| `learning_submissions` | Learner, lesson, submitted text/file, submission status, facilitator feedback, and reviewer. A learner may submit only for an active enrollment in that lesson's class. |
| `learning_portfolio_items` | Learner, optional source submission, title, description, and private media key. Items are private by default; no public child portfolio in this phase. |
| `learning_progress` | Learner, lesson, completion state and facilitator notes; one progress row per learner/lesson. Learners can read, not alter official progress. |

Relationships: schools own classes and learner records; facilitators own assigned classes; learners join classes through enrollments; classes contain lessons; lessons contain resources and submissions; submissions may be selected into a learner's private portfolio; progress is tracked per learner and lesson. Database validation will ensure a learner, enrollment, class, and lesson belong to the same school/class path.

A new private `learning-hub` storage bucket will hold lesson resources, submission files, and portfolio media. File access follows the same class/learner rules as its related database record; public file URLs are not used.

## 4. Row Level Security and grants

Every new application table has RLS enabled, explicit grants for authenticated use and server-role operations, and **no anonymous grants or policies**. Grants are added immediately after each table is created and before its RLS policies. Small security-definer helpers with fixed search paths will check Hub role, facilitator assignment, and learner enrollment; they will not trust browser claims or user-editable metadata.

| Data | ChoraNami admin | Assigned facilitator | Learner | Parent / other user / anonymous |
|---|---|---|---|---|
| Schools | Read/write all | Read schools containing assigned classes | Read own school only | No access |
| Facilitators | Read/write all | Read own record | Read names of facilitators for own enrolled classes only | No access |
| Learners | Read/write all; deactivate accounts | Read assigned-class roster; update permitted roster details only | Read own record | No access |
| Classes and enrollments | Manage all | Read/manage assigned classes and their enrollments | Read own classes and enrollment only | No access |
| Lessons and resources | Manage all | Read/write assigned classes | Read published material for own enrolled classes only | No access |
| Submissions | Read/review all | Read/review learners in assigned classes | Create and read own submissions; edit only allowed unreviewed work | No access |
| Portfolios | Read all | Read work of learners in assigned classes | Create/read/update own private items | No access |
| Progress | Read/write all | Read/write assigned learners | Read own progress; no official-progress edits | No access |
| Hub roles | Assign/remove roles | Read own assignment only | Read own assignment only | No access |

Learners cannot change their own learner ID, school, enrollment, role, review state, feedback, or official progress. Database-side safeguards will protect review fields even if a request bypasses the page. Storage policies will restrict uploads and downloads to authorized staff, the owning learner, or a learner enrolled in the resource's published lesson.

## 5. Existing website and Marketplace protections

- Add a learner-role check to the existing signed-in route gate: learners enter Hub routes, while the parent dashboard and other guardian-only areas reject learner sessions. Add the reciprocal learner-only Hub gate. Keep server-function checks as well as page guards.
- Existing guardian records are scoped to the guardian's Auth UUID. Learners have a different UUID and no guardian link, so they cannot read another user's creator profiles, consent, creations, or orders. Every guardian Marketplace function will also explicitly reject learner-role sessions.
- Current Marketplace policies intentionally allow anonymous storefront reads and public order requests. Preserve that public visitor behavior, but split public policies so a signed-in learner session cannot use Marketplace data or order actions as an authenticated account. Existing guardians, admins, and anonymous visitors retain their present access.
- **Limit:** because the storefront is public today, a learner can still sign out and browse or use public visitor flows like any other visitor. Preventing access to those public pages entirely would change the existing Marketplace and needs separate approval.
- Parent accounts, public website content, bookings, Shop behavior, and existing administrator roles remain unchanged. Any policy adjustment is narrowly scoped to excluding the new learner role from authenticated Marketplace access.

## 6. Verification before release

Test direct database/API access, not only page visibility:

1. A learner cannot read another learner, another school, or guardian/Marketplace account records; cannot assign roles or alter review/progress fields.
2. A learner sees only published lessons/resources for enrolled classes and can submit only to those classes.
3. A facilitator can manage assigned classes and learners but cannot read or change another facilitator's classes.
4. An admin can manage Hub data and provision/reset learner accounts.
5. Existing guardians retain their current dashboard, Marketplace, and account access; anonymous visitors retain the public storefront behavior.
6. The learner login has no self-signup, uses the learner ID alias, handles invalid credentials uniformly, and does not change global email settings.

Implementation, migrations, storage creation, auth-account provisioning, and any code changes remain on hold until this database and security design is approved.
