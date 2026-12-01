# CivicConnect project guide

CivicConnect connects citizens, government departments, universities and industry partners to solve reported civic problems. The React client and Express server foundation are in place.

## Reading the requirements

Both original documents are preserved in full. Use the [development specification](references/development-specification.md) for detailed workflows, access rules, tests and completion criteria. Use the [functional architecture](references/functional-architecture.md) alongside it for role journeys, proposal fields, API examples and the damaged-road acceptance scenario. Where the documents disagree, use the open decisions below.

## Application structure and design

- Build a responsive English-language website using JavaScript, React and Vite in `client/`, one Express REST API in `server/`, and Mongoose with MongoDB Atlas. Group code by feature. Keep routes, validation, authorization and business rules easy to locate.
- The supplied architecture example shows React 19, Bootstrap 5, React Router 7, Vite 8, native fetch, Express 5, CommonJS, port 5000 and Mongoose 9. Use its client/server organization as a reference. CivicConnect retains its seven roles, civic categories, four priorities and approval workflows. Use CivicConnect names throughout.
- Keep code small and readable. Extend existing modules when practical, preserve working code and introduce dependencies only for a concrete need.
- Use simple neubrutalism with solid colors, strong borders, legible typography and restrained shadows. The two approved palettes are **dusty purple, charcoal and gold** and **forest, cream and coral**. Avoid purple gradients. Support keyboard navigation, accessible contrast, responsive left sidebar navigation, and light and dark themes. Start with the device preference and remember manual changes.
- Role dashboards have fixed layouts. Use circular progress rings for graphical statistics. Every visible action must work and every count must come from real records.

## Three-tier architecture

The two IronVault images show the same architectural view. CivicConnect uses that layout to describe where each responsibility belongs.

| Tier | CivicConnect responsibility |
|---|---|
| Presentation | One React application provides public complaint summaries and the public university leaderboard. Signed-in users reach the dashboard for their approved role. The browser requests data through the API. |
| Application | One Express application receives HTTPS requests. For protected actions it authenticates the user, checks account status, role and access to the specific record, then calls the relevant feature module. Complaint review, proposal selection and project verification each enforce their own workflow rules. |
| Data | The server uses Mongoose to read and write MongoDB Atlas records, including complaints, proposal versions, project decisions, audit history and file references. Backup and recovery belong in deployment planning. The evidence storage choice remains open below. |

## Interaction overview

The SAD assignment illustrates how to show actors, handoffs and decisions in a UML interaction overview. For CivicConnect, each decision should identify who makes it and where each outcome leads.

| Handoff | Decision and next step |
|---|---|
| Citizen → Government Admin | Approval publishes a safe summary and starts department routing. A clarification request returns to the reporter. After rejection the reporter may correct and resubmit the same complaint. |
| Department Officer → Government Admin → universities | The officer records observations. The Admin invites universities, compares their proposals and selects one. Acceptance within 24 hours creates the project. Refusal or expiry returns selection to the Admin. |
| Student Team Leader → Faculty Mentor | The leader submits the evidence. The mentor can return it for improvements or approve it for government verification. |
| Faculty Mentor → Government Admin → citizen | Government rejection cancels the project and leaves the complaint open for possible reassignment. Government approval completes the project. The Admin must also verify that the original problem was addressed before resolving the complaint and inviting citizen feedback. |

## Workflow and permissions

1. There is no email or phone verification for anyone (user decision, 30 Nov 2026). Every account chosen at registration is active immediately: citizens can submit complaints at once (no 24-hour cooldown), and Department Officers, University Admins, Faculty, Students and Industry Partners receive their role without Government Admin approval. Registration rejects a second officer for an occupied department. Securely provision the sole Government Admin during deployment with a server script. Public registration, transfer and replacement cannot grant another person that position.
2. A complaint requires a title, description, category, correctable location and 1–3 supported images. Anonymous reports still have a private owner. Government reviews within a target of 72 hours. Overdue reports stay pending and trigger notifications. Before approval, citizens may edit, delete or withdraw with a withdrawal reason. Rejected reports retain their ID and history through unlimited resubmissions.
3. Government confirms category, priority and duplicate groupings. Preserve individual evidence and count each reporter once. Approval publishes a limited summary and triggers department routing. Unmapped categories require manual routing. Each department has at most one active officer. Officers provide observations.
4. Government invites universities using transparent expertise recommendations and sets a proposal deadline. Each invited university may submit one proposal per challenge and revise it with version history. Government manually selects a proposal. Only acceptance within 24 hours creates the project. Expiry or refusal permits another selection.
5. University Admin manages the team, appoints exactly one Student Team Leader and one Faculty Mentor, and handles leave requests. Student invitations expire after 24 hours. A student may participate in one active project. Team size has no fixed upper limit.
6. Government sets the overall deadline and decides extension requests. Projects have no milestones or individual student tasks. Government approves industry collaborations, with one active partner per project and replacement history. Track funding commitments only. Payments occur externally.
7. Only the Team Leader submits final evidence of 1–3 photos and one PDF. Faculty may request improvements or forward approved work. Government rejection cancels the project permanently, records the reason and leaves the complaint unresolved. Government may reassign the challenge. Government verifies the outcome before resolving the complaint. The reporter can rate it, provide feedback or request reopening. Government decides reopening.

## Supporting features

Use the source documents for full field lists and permissions. They cover public discovery, signed-in-only details, maps and heatmaps, university rankings, profiles, account deletion requests, suspensions and appeals, comments and moderation, votes, bookmarks, sharing, notifications, analytics and audit history. Preserve anonymous identities across search, activity feeds, maps and API responses. Keep sensitive audit events private. Protect state transitions with resource-level authorization, database constraints and transactions where needed. Because no account is verified separately, read every specification reference to a “verified user” as a signed-in user with an active account, and show role badges instead of verification badges.

## Technical decisions

| Topic | Choices recorded in the supplied material |
|---|---|
| Sessions (decided) | Bearer JWT in localStorage. |
| Evidence storage (decided) | Store images and PDFs inside MongoDB Atlas and serve them only through permission-checked API endpoints. Limits: 2 MB per image, 5 MB per PDF, because the Atlas free tier holds 512 MB in total. |
| Dashboard refresh (decided) | 30-second REST polling that pauses while the tab is hidden. User actions refresh affected data immediately. |
| Email and phone verification (decided) | None, for any role. No OTP and no email delivery. Notifications are in-app only. |
| Password recovery (decided) | Signed-in users change their password with the current one. There is no forgot-password flow. The Government Admin's password is reset with a server script. |
| Session length (default) | JWT expires after 8 hours. Changing the password or logging out revokes every session for that user. |
| Categories (decided) | Roads → Public Works Department; Water → Water Supply Department; Garbage → Sanitation Department; Electricity → Electricity Department; Other → no department, Government Admin routes manually. |
| Complaint location (decided, temporary) | A typed address is required and is not validated or geocoded. A map pin (click or GPS) is optional and is stored as GeoJSON when given. The map is Leaflet with free OpenStreetMap tiles, no API key, opening on all of India. The user will revisit location rules in a later sprint. |
| Complaint severity (decided) | Citizens choose Low, Medium, High or Critical. It only feeds the priority suggestion; the Government Admin sets the final priority. |
| Complaint editing (default) | Before approval, the reporter may edit the text, category, severity, address, pin and anonymity, and may replace all photos at once. Withdrawing needs a one-line reason and keeps the complaint visible as Withdrawn. Deleting is a soft delete: it hides the complaint from the reporter but keeps the record for audit. |
| Government review (decided) | The Admin approves, rejects (with a reason) or requests clarification (with a question), only while a complaint is Pending review. On approval the Admin confirms the category and final priority and writes a public summary and general area. Anonymous visitors see only the title, category, status, that summary and area; signed-in users may open the full approved complaint and its photos. The reporter's name is shown to others only if they did not choose anonymity. The reporter may edit and resubmit a rejected complaint, or answer a clarification request (a message is required), any number of times. Either way the complaint returns to Pending review with a new 72-hour deadline. Its ID and full review history are kept. |
| Overdue reviews (decided, for now) | A complaint still pending after 72 hours is shown as Overdue to the Admin and the reporter. It is never approved automatically. Notifications are not part of this feature. |
| Priority suggestion (decided) | The suggestion starts from the citizen's severity and goes up one level (at most to Critical) when 5 or more different citizens report the problem. Until duplicate grouping exists, every complaint counts as one reporter. The suggestion and the final priority are both stored at approval. |
| Department routing (decided) | On approval, a complaint goes automatically to its category's department. Other, or a category without a department, waits in the Admin's "Needs routing" list for manual assignment. The Admin may re-route an approved complaint at any time; every routing is kept in the complaint's history. |
| Officer notes (default, user had no preference) | The current department's officer adds dated notes, each with an observation and a recommended action. Notes cannot be edited or deleted. Only the Government Admin and that department's officer can read them. Officers cannot approve, reject or resolve. |
| Officer view (decided) | The officer sees complaints routed to their department with full details (typed address, pin, photos, description). The reporter's name appears only if the citizen did not choose anonymity. |
| Officer replacement (decided) | The Admin removes a department's officer. That account becomes a citizen account with the same login, its past notes stay attributed to it, and the department is free for a new officer to register. Removals are kept in the audit log and shown as previous officers. |
| University challenges (decided) | The Government Admin opens any approved complaint to universities. There is one open challenge per complaint, with written requirements and a proposal deadline that the Admin may extend. The Admin chooses universities from the full list; universities have no expertise data and receive no recommendations for now. More universities can be invited later. |
| Proposals (decided) | One proposal per invited university per challenge, containing a title, a short summary and exactly one photo (JPG, PNG or WebP, up to 2 MB, stored in Atlas). Any submission or revision after the deadline is blocked. The Admin may request changes; each revision is kept as a version. Only the Government Admin and the proposing university's admin can see a proposal and its photo. |
| Selection and acceptance (decided) | The Admin selects one proposal by hand. The university then has 24 hours to accept or decline. If it declines or the time runs out, the Admin may select another proposal. Acceptance is only recorded for now; the project record is created in a later feature. |
| Simplified completion (decided 1 Dec 2026) | Instead of projects, teams and faculty-reviewed final submissions, the University Admin of the accepting university marks the work complete with one photo and a short note. The Government Admin then verifies it, which makes the complaint Resolved, or rejects it with a reason, which sends it back so the university can mark it complete again. Every attempt is kept. Completion photos are visible to the Government Admin and that university; after verification, any signed-in user can see the evidence on the resolved complaint. |
| Deferred features (decided 1 Dec 2026) | Not being built for now: project records, student teams and invitations, Team Leader and Faculty Mentor, project deadlines and extensions, faculty review, cancellation and reassignment, citizen feedback and reopening, notifications, duplicate grouping, industry collaboration and funding, community features (upvotes, comments, likes, reports, bookmarks, sharing, search), maps, heatmap, analytics and the university leaderboard. |
| Styling dependencies (decided) | Tailwind utilities and Bootstrap 5 with custom styling in soft neubrutalism: 2px borders, rounded corners, small solid shadows and generous white space. |
| Hosting | Vercel frontend and Render backend are specified in one document. The other leaves hosting open. Persistent uploads require durable storage if selected. |

Settle each conflict before implementing the affected feature. The sample's campus roles, default admin address, generic assignment toggle and unrestricted status update do not fit CivicConnect. Its package versions, DNS settings, OTP parameters and endpoint examples are reference details, not installed configuration.

