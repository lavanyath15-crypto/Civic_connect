# CivicConnect handoff

Updated 1 December 2026.

## 1. Goals

Build a MERN website backed by MongoDB Atlas that takes a citizen report through government review, university proposals, team delivery, faculty review, government verification and citizen feedback. Keep each change small and test each feature before moving on. Both specifications and the rules in [AGENTS.md](AGENTS.md) guide implementation. The decisions recorded in [architecture.md](docs/architecture.md) override the specifications where they differ.

## 2. Current state

**Done and tested:** accounts for every public role (register, login, current session, logout, password change), the Government Admin setup and reset scripts, the dashboard shell with a collapsible left sidebar and mobile menu, the Account page, and the redesigned homepage in soft neubrutalism. Light and dark themes both work.

**Citizen complaint reporting (done and tested, 30 Nov):**
- The report form takes a title, description, category (auto-suggested by keywords, changeable), severity, 1–3 photos (JPG, PNG or WebP, up to 2 MB, checked by their actual bytes), a typed address, an optional map pin (Leaflet with free OpenStreetMap tiles, opening on India, with GPS), and an anonymous option.
- Photos are stored in Atlas (`files` collection) and served only to the reporter and the Government Admin through `GET /api/v1/files/:id`.
- My Complaints, the details page, edit before approval (photos can be replaced as a set; only changed fields are saved and audited), withdraw with a one-line reason, and soft delete, all with confirmation dialogs.
- The citizen dashboard has progress rings (pending, approved, resolved) built from real counts, refreshing every 30 seconds while the tab is visible.
- Every submit, edit, withdraw and delete is written to the audit log. The 72-hour review deadline is stored as `reviewDueAt`; overdue handling comes with government review.

**Government review (done and tested, 30 Nov):**
- Admin dashboard: rings for waiting, awaiting citizen, approved and rejected, plus an overdue alert, refreshed every 30 seconds.
- Review queue with tabs by status. The waiting tab sorts by deadline, so overdue complaints come first, and shows the reporter (even if anonymous), severity and suggested priority.
- On a complaint, the Admin can approve (confirm the category, set the final priority, write a public summary and general area), reject with a reason, or ask a clarification question. Decisions apply only while the complaint is Pending review, so two decisions can't both succeed.
- The citizen can edit and resubmit a rejected complaint, or answer a clarification (answer required). Each round restarts the 72-hour review period and is recorded in the complaint's review history with the same ID. There is no limit on rounds.
- Overdue complaints show a badge in the queue and on the citizen's list and details. Nothing is approved automatically, and no notifications are sent (user decision).
- Approved complaints: logged-out visitors see only the title, category, status, the Admin's summary and the general area, in the homepage section "Recently approved problems". Signed-in users can open the full complaint and its photos, but not the typed address, the review notes or the reporter's name when the complaint is anonymous.

**Department routing (done and tested, 30 Nov):**
- Approval routes a complaint to its category's department automatically. Other waits in the Admin's "Needs routing" tab, with a dashboard alert, until the Admin assigns a department.
- The Admin can re-route any approved complaint. Every routing goes into the complaint history and the audit log.
- Department Officers get a dashboard (rings for complaints with and without their notes, plus the list) and see routed complaints with the typed address. The reporter's name shows only if the complaint isn't anonymous.
- The current department's officer adds dated notes (observation and recommended action) that can't be edited or deleted. Only the Admin and that officer can read them; after a re-route, the new department's officer sees the earlier notes and the old officer loses access.
- Admin "Departments" page: current officer, routed count, previous officers, and Remove officer (with confirmation). A removed officer becomes a citizen with the same login, their sessions are revoked, their notes stay attributed to them, and the department opens for a new officer to register.

**University proposals (done and tested, 30 Nov):**
- On an approved complaint, the Admin uses "Open to universities": writes the requirements, sets a deadline and ticks universities from the full list. There's no expertise data or recommendation (user decision). The Admin's "University proposals" page lists challenges; each challenge page can extend the deadline (later only) and invite more universities (never twice).
- University Admins see their invitations on their dashboard (rings for submitted, and for selected or accepted) and submit one proposal per invitation: a title, a summary and exactly one photo. The Admin can request changes, and every revision is kept as a numbered version. A revision may keep the previous photo. Submissions and revisions after the deadline are blocked until the Admin extends it.
- The Admin selects a proposal by hand, with confirmation. That university has 24 hours to accept or decline. Declining or running out of time frees the challenge for another selection, and the expired proposal is recorded as expired. Acceptance closes the challenge; no project record is created yet (user decision).
- Proposal photos are visible only to the Admin and the proposing university. Other universities can't see competing proposals.
- Selections and acceptance are conditional updates in transactions. Tests confirm that two simultaneous selections, or a double accept, can't both succeed.

**Simplified completion and resolution (done and tested, 1 Dec):**
- This replaces projects, teams and final submissions (user decision). After accepting, the university's admin uses "Mark as complete" with one photo and a short note. The challenge becomes "Completed · awaiting verification".
- The Government Admin verifies it, which resolves the complaint (status `resolved`, `resolvedAt`, a history entry, audit), or uses "Not done yet" with a reason, which sends it back so the university can mark it complete again. Every attempt and decision is kept.
- Resolved complaints show a "How it was resolved" section (university, note, photo, date) to every signed-in user, and a Resolved badge on the homepage. They appear in the Admin's Resolved tab, the Admin and citizen Resolved rings, and the officer list. Officers can still read notes but cannot add new ones.
- Completion photos: the Admin and the completing university; after verification, any signed-in user, but only for the verified attempt.
- Faculty Mentor and Student accounts still have nothing to do, because teams are deferred.

**Deployed (1 Dec):** https://civicconnect-three.vercel.app. The code is at https://github.com/lavanyath15-crypto/Civic_connect (public; commits use the owner's GitHub private email). Vercel project `civic_connect` in team "Lavanya Uikey" (Hobby) uses the **Other** preset with root `./`, and redeploys on every push to `main`. The user set the environment variables `MONGODB_URI` and `JWT_SECRET` in Vercel. Atlas allows `0.0.0.0/0` (user-approved). The API Function runs in `bom1` (Mumbai) to sit next to Atlas `ap-south-1`. The first deploy ran in `sfo1`, where each database query added about 0.25 s. Photos are shrunk in the browser to stay under Vercel's 4.5 MB request limit. Verified live without writing any data: the pages and deep links load; health, departments (read from Atlas), the public list, a wrong login (401), a protected route without a token (401) and an unknown route (404) all respond correctly; no console errors, and nothing but start-up info in the runtime logs.

**Government Admin (created on Atlas, 30 Nov):** name `admin_1`, login email `admin_1@civicconnect.gov`. The password was chosen by the user and is not recorded here. Verified on Atlas: the login works, a wrong password returns 401, a second admin is refused by the script and the database index, and public registration cannot choose the role. At the user's request, the admin password minimum is now 8 characters, matching other accounts. University Admins: one per university (registration creates the university and refuses a duplicate name); none are registered yet.

**Atlas connected (30 Nov):** the API starts against database `civicconnect`. It seeded and read back the 4 departments, and Atlas built the unique indexes (one Government Admin, one officer per department). No users exist yet. Feature tests still run on a temporary in-memory database.

The app now connects as a dedicated database user, `civicconnect_app`, with `readWrite` on `civicconnect` only. It was created through the Atlas plugin and verified: it can see only `civicconnect` and cannot read `sample_mflix`. The personal Atlas admin user is no longer in `.env`.

Atlas network access (`sample_mflix` was deleted on 30 Nov at the user's request; only `civicconnect` remains): the developer's own IP addresses are on the access list. Because Vercel's servers have changing IP addresses, the user approved allowing `0.0.0.0/0` on 1 Dec for the deployed site. The database stays protected by the restricted app user's password.

Two local `.env` fixes were needed:
- The `<` `>` placeholder brackets were removed from the username and password, which caused "bad auth".
- `DNS_SERVERS=8.8.8.8,1.1.1.1` was added because Node on this PC sees only 127.0.0.1 for DNS, so `mongodb+srv` lookups failed with `querySrv ECONNREFUSED`. [database.js](server/src/config/database.js) applies `DNS_SERVERS` only when it is set.

**Verification results (30 Nov):**
- `npm --prefix server test`: 52 of 52 tests pass (11 for accounts and the API foundation, 10 for complaints, 9 for review, 7 for routing, 9 for proposals, 6 for completion).
- `npm --prefix client run build`: passes.
- In the browser at desktop and 375 px mobile widths, in light and dark themes:
  - University Admin and Student registration, including the passwords-do-not-match message.
  - The session survives a reload.
  - Sidebar collapse, mobile drawer and Escape to close.
  - Password change: the wrong current password is rejected, and the correct one succeeds and keeps the session.
  - Logout clears the session.
  - Complaints (in-memory database): submit with photos, pin and anonymity; keyword suggestion; edit; withdraw; delete; dashboard rings; dark mode.
  - Review (in-memory database, seeded with a test admin and citizen): admin dashboard and overdue alert, queue order, approve, reject, citizen resubmit, history, and the homepage public card with no private address. Polling was confirmed to make one request per 30 seconds; extra requests happen only when the tab becomes visible again.
  - Routing (in-memory database, seeded): the Admin's "needs a department" alert led to the Needs routing tab; manual routing to Public Works; the officer dashboard listed both routed complaints; adding a note; officer removal, after which the department showed as vacant with the previous officer listed and the old session was rejected.
  - Proposals (in-memory database, seeded with two universities): opening a complaint to both universities, the university dashboard, submitting with a photo, a change request, a revision as version 2 keeping the photo, selection with the 24-hour countdown, and acceptance.
  - Completion (1 Dec, in-memory API on port 5001 with a test site on 5176 via `API_PROXY_TARGET`, so the user's API on 5000 was untouched): mark complete with a photo and note, the Admin's verify, the "How it was resolved" section, the homepage Resolved badge for logged-out visitors, and no sideways scrolling at 375 px.
- Atlas: the API started with the restricted user and created the `complaints` collection with all its indexes (including `location_2dsphere`) and the `files` collection. No test complaints were written to Atlas.

## 3. Decisions made this session (user)

- No email or phone verification for anyone, and no OTP or email delivery. Notifications will be in-app only.
- Every public role is active at registration. There is no Government Admin approval of roles and no 24-hour citizen cooldown. Public registration can never create a Government Admin.
- Password: change only, using the current password. There is no forgot-password flow. The Government Admin's password is reset with `npm run admin:reset-password`.
- Files (photos, PDFs) will be stored inside MongoDB Atlas, at most 2 MB per image and 5 MB per PDF.
- Dashboards refresh with 30-second polling.
- Categories: Roads, Water, Garbage and Electricity, each mapped to one department, plus Other for manual routing.
- Look: soft neubrutalism, using both approved palettes.
- Completion (1 Dec): the University Admin marks the work complete with one photo and a note, and the Government Admin verifies it, which resolves the complaint, or sends it back with a reason.
- Deferred for now (1 Dec): projects, teams, mentors, project deadlines, faculty review, cancellation and reassignment, citizen feedback and reopening, notifications, duplicate grouping, industry, community features, maps, heatmap, analytics and the leaderboard.
- Proposals: no expertise or recommendations; acceptance only recorded, with no project yet; a proposal is a title, a summary and exactly one photo; any approved complaint can be opened to universities.
- Routing: dated, permanent officer notes (the user had no preference, so the recommended option was used). Only the Admin and the current officer can read them. Officers see full details except an anonymous reporter's identity. A removed officer becomes a citizen.
- Review: no notifications, duplicate grouping or department routing in this feature. The Admin writes the public summary and area. Answering a clarification restarts the 72-hour period. Priority is suggested from severity, raised one level at 5 or more reporters.
- Complaint location: a typed address that isn't validated (to revisit in a later sprint), plus an optional pin on a free map opening on India. Citizens choose severity. This feature covers the citizen side only.

## 4. How it works now

| Area | Files |
|---|---|
| API setup, security headers, error handling | [app.js](server/src/app.js), [server.js](server/src/server.js), [errorHandler.js](server/src/middleware/errorHandler.js), [validate.js](server/src/middleware/validate.js) |
| Accounts and sessions | [auth.routes.js](server/src/modules/auth/auth.routes.js), [auth.service.js](server/src/modules/auth/auth.service.js), [authenticate.js](server/src/middleware/authenticate.js), [authorize.js](server/src/middleware/authorize.js), [User.model.js](server/src/modules/users/User.model.js) |
| Organizations | [Organization.model.js](server/src/modules/organizations/Organization.model.js), [departments.service.js](server/src/modules/departments/departments.service.js) (category map, seeded at startup), [universities.service.js](server/src/modules/universities/universities.service.js) |
| Admin scripts | [createGovernmentAdmin.js](server/scripts/createGovernmentAdmin.js), [resetGovernmentAdminPassword.js](server/scripts/resetGovernmentAdminPassword.js) |
| Complaints and files | [Complaint.model.js](server/src/modules/complaints/Complaint.model.js), [complaints.service.js](server/src/modules/complaints/complaints.service.js), [complaints.routes.js](server/src/modules/complaints/complaints.routes.js), [File.model.js](server/src/modules/files/File.model.js), [files.service.js](server/src/modules/files/files.service.js), [analytics.service.js](server/src/modules/analytics/analytics.service.js) |
| Government review | [review.service.js](server/src/modules/complaints/review.service.js), [review.routes.js](server/src/modules/complaints/review.routes.js), [ReviewQueue.jsx](client/src/features/admin/ReviewQueue.jsx), [ReviewPanel.jsx](client/src/features/admin/ReviewPanel.jsx), [GovernmentDashboard.jsx](client/src/features/admin/GovernmentDashboard.jsx) |
| Department routing | [officers.service.js](server/src/modules/departments/officers.service.js), [officers.routes.js](server/src/modules/departments/officers.routes.js), [DepartmentNote.model.js](server/src/modules/departments/DepartmentNote.model.js), [RoutePanel.jsx](client/src/features/departments/RoutePanel.jsx), [DepartmentNotes.jsx](client/src/features/departments/DepartmentNotes.jsx), [OfficerDashboard.jsx](client/src/features/departments/OfficerDashboard.jsx), [DepartmentsAdmin.jsx](client/src/features/admin/DepartmentsAdmin.jsx) |
| University proposals | [Challenge.model.js](server/src/modules/universities/Challenge.model.js), [challenges.service.js](server/src/modules/universities/challenges.service.js), [Proposal.model.js](server/src/modules/proposals/Proposal.model.js), [proposals.service.js](server/src/modules/proposals/proposals.service.js), [proposals.routes.js](server/src/modules/proposals/proposals.routes.js), [files.routes.js](server/src/modules/files/files.routes.js) (access per file purpose), [ChallengePanel.jsx](client/src/features/proposals/ChallengePanel.jsx), [ChallengeAdmin.jsx](client/src/features/proposals/ChallengeAdmin.jsx), [ChallengesAdmin.jsx](client/src/features/proposals/ChallengesAdmin.jsx), [UniversityChallenge.jsx](client/src/features/proposals/UniversityChallenge.jsx), [UniversityDashboard.jsx](client/src/features/university/UniversityDashboard.jsx) |
| Completion | [completion.service.js](server/src/modules/universities/completion.service.js), routes in [proposals.routes.js](server/src/modules/proposals/proposals.routes.js), [Completion.jsx](client/src/features/proposals/Completion.jsx) |
| Tests | [completion.test.js](server/tests/completion.test.js), [proposals.test.js](server/tests/proposals.test.js), [routing.test.js](server/tests/routing.test.js), [review.test.js](server/tests/review.test.js), [auth.test.js](server/tests/auth.test.js), [complaints.test.js](server/tests/complaints.test.js) (in-memory replica set via `mongodb-memory-server`), [http.test.js](server/tests/http.test.js) |
| Complaint client | [ReportComplaint.jsx](client/src/features/complaints/ReportComplaint.jsx) (create and edit), [ComplaintDetails.jsx](client/src/features/complaints/ComplaintDetails.jsx), [MyComplaints.jsx](client/src/features/complaints/MyComplaints.jsx), [CitizenDashboard.jsx](client/src/features/citizen/CitizenDashboard.jsx), [LocationPicker.jsx](client/src/features/maps/LocationPicker.jsx), [ProgressRing.jsx](client/src/components/ProgressRing.jsx), [AuthImage.jsx](client/src/components/AuthImage.jsx), [usePolling.js](client/src/hooks/usePolling.js) |
| Client | [App.jsx](client/src/App.jsx), [AuthContext.jsx](client/src/context/AuthContext.jsx), [ThemeContext.jsx](client/src/context/ThemeContext.jsx), [api.js](client/src/services/api.js), [Home.jsx](client/src/pages/Home.jsx), [Login.jsx](client/src/features/auth/Login.jsx), [Register.jsx](client/src/features/auth/Register.jsx), [DashboardLayout.jsx](client/src/layouts/DashboardLayout.jsx), [DashboardHome.jsx](client/src/pages/DashboardHome.jsx), [Profile.jsx](client/src/features/profile/Profile.jsx), [theme.css](client/src/styles/theme.css) |

Key rules enforced in the database:
- A partial unique index on `role: government_admin` allows only one Government Admin.
- A partial unique index allows one active officer per department.
- A unique index on organization type plus normalized name prevents duplicate organizations.

Registration runs in a transaction, so a failed signup leaves no orphaned organization. Changing the password or logging out increments `tokenVersion`, which revokes every session. Tokens last 8 hours. Bootstrap is loaded inside a CSS layer so the custom styles always override it.

## 5. What failed and why

- `test.after` registered inside `test.before` ran too early and closed the server. Moving it to top level fixed it.
- Organization names kept doubled spaces. Names are now normalized before saving.
- A stale Vite lock from a process on port 5173 blocked a second dev server. The preview used `--bypass-lock` on port 5175.
- The account panel broke words mid-word, and the phone role picker was too long. Both are fixed in theme.css.
- The officer's complaint list showed no reporter names because the query didn't load them. A test caught it and the query was fixed.
- The class name `ring` collided with Tailwind's `ring` utility, which drew a box around each progress ring. The classes were renamed to `progress-ring` and `pr-*`. Avoid Tailwind utility names (ring, shadow, border, hidden, …) as custom class names.

## 6. What to do next

1. Register a citizen through the real UI, submit one complaint, and confirm the complaint and its photos appear in Atlas.
2. Log in as the Government Admin and review that complaint through the real UI on Atlas.
3. Register a Department Officer through the real UI, approve a Roads complaint, and confirm the officer can add a note on Atlas.
4. Register two University Admins through the real UI, open an approved complaint to them, then submit, select, accept, mark complete and verify on Atlas.
5. Restart the API (the one on port 5000 still runs code from 30 Nov) so the completion routes are live. `client/vite.config.js` now reads an optional `API_PROXY_TARGET` (default `http://127.0.0.1:5000`).
6. Remaining, not deferred: profiles (name, phone, picture), account deletion requests, suspensions and appeals, Faculty, Student and Industry dashboards (placeholders), and before launch removing `0.0.0.0/0` in Atlas, Git, backups, hosting and an end-to-end test.
7. `client/src/features/auth/ForgotPassword.jsx` and the per-role dashboard files are still empty placeholders. Forgot-password was dropped by user decision, so ask before deleting it.
