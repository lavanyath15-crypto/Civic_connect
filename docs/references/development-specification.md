# CIVICCONNECT
# COMPLETE MASTER DEVELOPMENT SPECIFICATION FOR OPENAI CODEX

**Project Name:** CivicConnect  
**Full Name:** Smart Civic Issue Reporting & Collaborative Problem-Solving Platform  
**Reference Problem Statement:** SIH26043  
**Project Type:** Full-stack web application  
**Technology:** MERN Stack  
**Database:** MongoDB Atlas  
**Architecture:** Modular Monolith  
**Development Language:** JavaScript  
**Primary Objective:** Build a complete, secure, responsive, functional civic challenge reporting and collaborative problem-solving platform.

---

# 1. YOUR ROLE

Act as a team of highly experienced software engineers, including:

- Senior Full-Stack Developer
- Senior React Developer
- Senior Node.js/Express Developer
- Senior MongoDB Database Architect
- Software Solutions Architect
- Application Security Engineer
- UI/UX Engineer
- Quality Assurance Engineer
- DevOps Engineer

You are responsible for designing and implementing CivicConnect according to this specification.

Do not treat this as a simple college demonstration containing static pages and dummy buttons.

Build a real working application with proper backend integration, persistent database storage, authentication, authorization, functional interfaces, and complete business workflows.

### Core development principles

1. Follow the requirements established in this document.
2. Do not silently change business rules.
3. Do not introduce unnecessary features.
4. Keep the code modular, readable, maintainable, and properly organized.
5. Use appropriate security practices.
6. Implement actual functionality rather than mock behavior.
7. Maintain consistency between frontend, backend, and database.
8. Validate all important operations on the backend.
9. Handle failures and edge cases.
10. Write automated tests for important business logic.
11. Avoid unnecessary dependencies.
12. Do not expose confidential information.
13. Use the existing project repository and preserve any working code.
14. Do not make destructive changes without explicit authorization.
15. Document important architectural decisions.

**Important:** All implementation work must comply with the requirements below. If a genuine contradiction exists, identify it and choose the smallest secure, requirements-compatible resolution, documenting that decision rather than silently altering functionality.

---

# 2. PROJECT OVERVIEW

CivicConnect is a digital platform that connects citizens, government authorities, universities, students, faculty members, and industry partners to identify societal problems and develop practical solutions.

The application must support the following lifecycle:

1. A citizen reports a societal challenge.
2. Government Admin reviews the complaint.
3. The complaint is approved or rejected.
4. Approved complaints become publicly discoverable.
5. The system assigns the complaint to a relevant government department.
6. Department Officer reviews the complaint and provides observations.
7. The system recommends suitable universities based on expertise.
8. Government Admin invites suitable universities to propose solutions.
9. Different universities may submit different proposals.
10. Government Admin manually reviews the proposals.
11. Government Admin selects the best proposal.
12. The selected university has 24 hours to confirm acceptance.
13. After confirmation, the project is officially assigned.
14. University Admin manages the student team and faculty mentor.
15. An approved industry partner may provide technical or financial support.
16. The university develops the solution.
17. The Student Team Leader submits the completed project.
18. Faculty Mentor reviews the final submission.
19. Government Admin verifies the completed project.
20. The original complaint is marked resolved only after government verification.
21. The citizen receives a notification and can submit feedback.

This process is the central functionality of CivicConnect.

## Important distinction

CivicConnect is not simply a municipal complaint tracker.

The defining feature is collaboration between:

**Citizens → Government → Universities → Industry**

The application must demonstrate how a societal challenge can become an implemented solution.

---

# 3. FINAL TECHNOLOGY STACK

Use the following technologies.

| Layer | Technology |
|---|---|
| Frontend | React.js |
| Programming Language | JavaScript |
| Frontend Build Tool | Vite |
| HTML Structure | HTML5 |
| Styling | CSS3 |
| Routing | React Router |
| HTTP Communication | Axios or Fetch |
| Backend Runtime | Node.js |
| Backend Framework | Express.js |
| Database | MongoDB Atlas |
| Database Modeling | Mongoose |
| Authentication | JWT-based sessions |
| Password Security | bcrypt |
| File Storage | Cloudinary |
| Maps | Leaflet |
| Map Data | OpenStreetMap |
| Progress Visualization | Circular SVG/CSS progress rings |
| Real-Time Communication | Socket.IO or equivalent WebSocket mechanism |
| Email Delivery | Configurable email service |
| Frontend Deployment | Vercel |
| Backend Deployment | Render |
| Version Control | Git + GitHub |
| API Testing | Postman |
| Unit/Integration Testing | Appropriate JavaScript testing framework |
| End-to-End Testing | Playwright or equivalent |

### Important restrictions

- Do not use Supabase.
- Do not use PostgreSQL.
- Do not use Firebase as a replacement backend.
- Do not introduce TypeScript without authorization.
- Do not introduce microservices.
- Do not use multiple backend servers unnecessarily.
- Do not introduce Redis unless there is a demonstrated requirement.
- Do not add payment processing.
- Do not add unnecessary AI features.
- Do not implement milestone management.
- Do not implement individual student task management.

---

# 4. ARCHITECTURAL STYLE

Use a **Modular Monolith with Layered Architecture**.

The system must consist of:

## Frontend

React web application.

## Backend

One Node.js + Express.js application.

## Database

MongoDB Atlas.

## External services

Cloudinary, email delivery, and mapping services.

## Communication

REST APIs over HTTPS for normal application operations.

WebSockets for real-time dashboard statistics and selected live updates.

### Backend request flow

React Client  
→ REST API  
→ Express Router  
→ Authentication Middleware  
→ Authorization Middleware  
→ Request Validation  
→ Controller  
→ Service Layer  
→ Mongoose  
→ MongoDB Atlas

Return responses through the same API layer.

### Backend layering

**Routes**

Define API endpoints.

**Middleware**

Handle authentication, authorization, validation, upload restrictions, and error handling.

**Controllers**

Receive requests and return responses.

**Services**

Implement business logic.

**Models**

Define MongoDB document schemas.

**Repositories/Data Access**

Handle complex or reusable database operations where appropriate.

**Utilities**

Contain shared helper functions.

Keep business logic out of React components and avoid placing complicated business logic directly inside controllers.

---

# 5. SUPPORTED PLATFORMS

CivicConnect is a **website only**.

It must work on:

- Desktop browsers.
- Laptop browsers.
- Mobile browsers.
- Tablet browsers.

Use responsive design.

Do not create a native Android or iOS application.

---

# 6. USER ROLES

The application has seven main user roles.

## 6.1 Citizen

Can:

- Register using email.
- Verify email using OTP.
- Access the platform after verification.
- Submit complaints after a 24-hour cooldown.
- Edit complaints before approval.
- Withdraw complaints before approval.
- Delete permitted complaints before approval.
- Track complaint status.
- View approved complaints.
- Comment on approved complaints.
- Reply to comments.
- Like comments and replies.
- Upvote complaints.
- Report inappropriate comments.
- Bookmark complaints.
- Search complaints.
- View maps and statistics.
- Request complaint reopening.
- Rate resolved complaints.
- Manage their account.

## 6.2 Government Admin

There must be exactly **ONE Government Admin**.

The Government Admin can:

- Review complaints.
- Approve complaints.
- Reject complaints.
- Request clarification.
- Review duplicate reports.
- Confirm complaint priority.
- Manage departments and officers.
- Verify universities.
- Verify industry accounts.
- Verify privileged users.
- Review university proposals.
- Select winning proposals.
- Assign projects.
- Set final project deadlines.
- Approve deadline extensions.
- Approve industry collaborations.
- Replace industry partners.
- Verify completed projects.
- Cancel projects.
- Reassign failed projects.
- Resolve complaints.
- Review reopening requests.
- Moderate comments.
- Suspend users.
- Permanently ban users.
- Review account appeals.
- Approve account deletion requests.
- View administrative analytics.
- Review audit history.

### Government Admin restrictions

- Only one active Government Admin account may exist.
- No Super Admin hierarchy.
- No second active Government Admin.
- Admin ownership cannot be transferred through the application.
- The existing Government Admin cannot be replaced through the application.
- The initial Government Admin must be provisioned securely during deployment.
- Public registration must never automatically grant Government Admin access.
- Government Admin password recovery must use verified email OTP.

A user may choose Government Admin while registering, but that request must not create additional privileged accounts. With the sole position permanently occupied, additional requests cannot be approved.

## 6.3 Department Officer

Can:

- Register and request verification.
- Access the assigned department.
- View complaints assigned to the department.
- Review complaints.
- Provide observations.
- Recommend actions.
- Track departmental complaints.

Cannot:

- Independently approve complaints.
- Independently reject complaints.
- Mark complaints resolved.
- Perform Government Admin operations.

Only one active Department Officer is permitted per department.

The Government Admin can replace the Department Officer.

## 6.4 University Admin

Can:

- Register the university.
- Request university verification.
- View university assignments.
- Submit proposals.
- Confirm selected proposals.
- Create and manage student teams.
- Select students.
- Appoint one team leader.
- Assign one faculty mentor.
- Replace faculty mentors.
- Review student leave requests.
- View university projects.
- Request project deadline extensions.
- Request profile updates.
- View university performance.

## 6.5 Faculty Mentor

Can:

- Supervise assigned project teams.
- Guide students.
- Review final project submissions.
- Approve student work for submission to Government Admin.
- Request improvements before forwarding work.
- View project information.

Cannot:

- Officially approve completed projects.
- Independently add or remove students.
- Perform Government Admin operations.

Each project team has exactly one faculty mentor.

## 6.6 Student

Can:

- Register and request verification.
- Receive team invitations.
- Accept invitations within 24 hours.
- View assigned team information.
- Contribute to team projects.
- Request permission to leave a project.
- Participate in final submission preparation.

A student may participate in only one active project at a time.

### Student Team Leader

Each project team must have exactly one Student Team Leader.

The University Admin appoints the leader.

Only the Team Leader can formally submit the completed project to the Faculty Mentor.

The leader does not receive Government Admin privileges.

## 6.7 Industry Partner

Can:

- Register an organization.
- Request verification.
- Maintain approved organization details.
- Browse eligible projects.
- Express collaboration interest.
- Offer technical mentorship.
- Offer equipment or resource support.
- Declare funding commitments.
- Participate in approved projects.
- View collaboration history.

Only one industry partner may be active on a project at a time.

---

# 7. ACCOUNT REGISTRATION AND VERIFICATION

## Registration

Anyone may access the registration page and select their desired role.

However, role selection does not automatically grant privileges.

Implement explicit account states such as:

- Pending Verification
- Active
- Temporarily Suspended
- Permanently Banned
- Deletion Requested
- Closed

## Citizen verification

Citizens verify their registered email using OTP.

After successful verification:

- Account becomes active.
- Citizen may log in.
- Citizen may browse authorized areas.
- Citizen cannot submit complaints for 24 hours.

The cooldown starts from successful email verification.

After 24 hours, complaint submission becomes available automatically.

Enforce this restriction on the backend, not only through a disabled frontend button.

## Other roles

Government officials, Department Officers, students, faculty, University Admins and industry partners require administrative verification before receiving their requested privileges.

University and industry verification is performed manually by Government Admin using submitted organization details.

Mandatory document uploads are not required for university or company verification.

## Email verification

Use secure OTP generation.

OTP must:

- Be time-limited.
- Be usable only once.
- Have attempt limits.
- Have resend cooldown.
- Be securely stored or verified.
- Be invalidated after successful use.

---

# 8. AUTHENTICATION

Implement JWT-based authentication using secure HTTP-only cookies.

Requirements:

- Registration.
- Login.
- Logout.
- Current-user session retrieval.
- Forgot password.
- Reset password using email OTP.
- Change password using email OTP.
- Change registered email using new-email OTP.
- Session expiration.
- Session revocation where required.
- Password reset invalidates active sessions.

Use HTTPS in production.

Protect cookie-authenticated state-changing endpoints against CSRF.

Do not store JWT secrets or database credentials in frontend code.

Authorization must always be enforced on the backend.

Use role-based and resource-level access checks.

---

# 9. USER PROFILE SYSTEM

Users may:

- Change their name.
- Update phone number.
- Upload a profile picture.
- Remove their profile picture.
- Change their email with OTP verification.
- Change their password through email OTP.
- Request account deletion.

Profile pictures are optional.

Users without profile pictures should have an avatar displaying their initials.

### Profile visibility

Only registered, verified, logged-in users can view other users' profiles.

Display:

- Name.
- Profile picture or initials.
- Role.
- University or company affiliation where applicable.
- Public-safe activity history.
- Account joining date.

Example:

Member since November 2026.

Do not publicly display:

- Email addresses.
- Phone numbers.
- Authentication information.
- Security activity.
- Confidential organization information.
- Anonymous complaint reporter identities.

### User search

Verified users may search other users by:

- Name.
- Role.

### Verification badges

Display badges for verified:

- Government officials.
- University representatives.
- Faculty.
- Students.
- Industry partners.

Ordinary citizen accounts do not receive visible verification badges.

### Profile interactions

Do not implement comments, ratings, or reviews on user profiles.

---

# 10. ACCOUNT MANAGEMENT

## Account deletion

Users cannot directly delete their accounts.

They submit a deletion request.

Government Admin can approve or reject it.

Providing a deletion reason is optional.

Approved deletion must handle personal data responsibly while preserving legitimately required project and complaint audit records.

## Temporary self-deactivation

Do not implement a self-service temporary account deactivation feature.

## Suspension and banning

Government Admin can:

- Suspend an account for a defined duration.
- Permanently ban an account.

The Admin must provide a reason.

Users receive an email notification.

Suspended and banned users cannot access normal protected features.

## Appeals

Users may submit one appeal per suspension or ban decision.

Government Admin reviews the appeal.

If approved, access may be restored.

If rejected, the same decision cannot be appealed again.

The appeal process must remain accessible without granting access to the rest of the protected application.

---

# 11. COMPLAINT SUBMISSION

Citizens can submit societal problems through a form.

Required information:

- Complaint title.
- Description.
- Category.
- Location.
- At least one image.

## Complaint photographs

- Minimum 1 image.
- Maximum 3 images.
- Supported: JPG, JPEG, PNG, WebP.
- No videos.
- No PDF evidence for initial citizen complaint submission.

Use Cloudinary for image storage.

Store file references and metadata in MongoDB.

## Location

Support three methods:

1. GPS detection with user permission.
2. Interactive map location selection.
3. Manual address entry.

Citizens must be able to correct their selected location.

Use GeoJSON-compatible coordinate storage.

## Categories

The system suggests a category based on the complaint description.

The citizen can modify the suggestion.

Government Admin verifies the final category during review.

Use simple, explainable category-matching logic initially.

Do not require an external AI API.

## Anonymous complaint reporting

Citizens can choose to hide their identities from other users.

Authorized Government Admin can still identify the reporter.

Anonymous reporting still requires account verification and follows the 24-hour cooldown.

Never expose anonymous reporter identity through public APIs, activity feeds, search results, or profile links.

---

# 12. COMPLAINT REVIEW

Government Admin reviews every new complaint before departmental assignment.

Initial flow:

Submitted  
→ Under Review  
→ Approved / Rejected / Clarification Requested

## Review deadline

Government Admin should review a complaint within 72 hours.

If not reviewed within 72 hours:

- Mark it overdue.
- Notify Government Admin.
- Notify the submitting citizen.
- Keep the complaint pending.
- Do not automatically approve it.

## Rejected complaints

Government Admin provides a rejection reason.

The citizen may correct and resubmit the same complaint.

Requirements:

- Preserve original complaint ID.
- Preserve previous review history.
- Allow unlimited resubmissions.
- Start a new 72-hour review period after resubmission.

## Complaint editing

Citizens may edit complaints before approval.

Edits after approval are not permitted through the citizen interface.

Record important changes for audit purposes.

## Complaint withdrawal

Citizens may withdraw complaints before approval.

A short, one-line withdrawal reason is compulsory.

No Government Admin approval is required for withdrawal.

## Complaint deletion

Citizens may delete or withdraw their own complaints before approval.

Preserve essential audit information and define safe soft-deletion behavior.

Do not physically destroy records necessary for legitimate audit or linked-report consistency.

---

# 13. DUPLICATE COMPLAINTS

Multiple citizens may report the same societal issue.

The system should group duplicate reports under one primary complaint.

Example:

Pothole on College Road

Reported by 15 citizens.

Requirements:

- Preserve each original reporter.
- Preserve original evidence.
- Link duplicate reports to the primary complaint.
- Display total unique reporters.
- Avoid duplicate entries in the main approved-complaint list.
- Prevent counting the same citizen repeatedly for the same issue.

The Government Admin must be able to verify or correct duplicate matches.

Use geospatial proximity, category, description similarity, and administrative review where appropriate.

Do not automatically merge unrelated problems solely because they share coordinates.

---

# 14. COMPLAINT PRIORITY

Support four levels:

- Low
- Medium
- High
- Critical

The system suggests a priority based on factors such as:

- Complaint category.
- Reported severity.
- Number of unique reporters.

Government Admin makes the final decision.

Store both the suggested priority and the final approved priority where useful for auditability.

Do not automatically override Government Admin decisions.

---

# 15. COMPLAINT VISIBILITY

Before approval:

Only the original submitting citizen and authorized administrators/reviewers may access the complaint.

After approval:

Approved complaints become publicly discoverable.

However, distinguish between public summary access and full complaint access.

## Anonymous visitors

May view basic approved complaint information:

- Title.
- Category.
- General location.
- Status.
- Public-safe summary.

## Verified logged-in users

May view expanded approved complaint details:

- Approved photographs.
- Detailed description.
- Progress timeline.
- Public project information.
- Comments.
- Community support.

Never expose confidential information merely because the complaint is approved.

The interactive map, heatmap, user profiles, and complaint statistics are restricted to verified logged-in users.

---

# 16. COMPLAINT COMMUNITY FEATURES

## Upvotes

Verified users can support approved complaints.

Rules:

- One upvote per user per primary complaint.
- Users can remove upvotes.
- Prevent duplicate votes.

## Comments

Verified users may comment on approved complaints.

Users may:

- Post comments.
- Reply to comments.
- Like comments and replies.
- Remove their likes.
- Delete their own comments and replies.

Users cannot edit comments after posting.

Comments and replies are text-only.

No image attachments.

There is no fixed user-facing character limit, but enforce reasonable technical limits to prevent abuse.

## Comment deletion

If a parent comment has replies and is deleted:

Display:

"This comment was deleted."

Keep the replies visible.

Use soft deletion where necessary to preserve discussion structure.

## Comment sorting

Support:

- Newest.
- Oldest.
- Most Liked.

Keep replies associated with their parent comments.

## Comment reporting

Verified users may report inappropriate comments or replies.

They must provide a short written explanation.

Government Admin reviews the report and may:

- Remove the content.
- Dismiss the report.

Do not automatically remove content solely because it was reported.

## Comment notifications

Notify users when someone replies to their comments.

Do not notify users for comment likes.

Use website and email notifications for replies.

---

# 17. COMPLAINT SEARCH, SORTING AND BOOKMARKS

## Search

Support:

- Title search.
- Keyword search.
- Category filtering.
- Location filtering.
- Complaint status filtering.

Allow filters to be combined.

## Sorting

Support:

- Newest.
- Oldest.
- Most upvoted.
- Most reported.
- Highest priority.

## Bookmarking

Verified users can bookmark approved complaints.

Provide a dedicated:

**Saved Complaints**

section.

Users may remove bookmarks.

Bookmarking does not automatically subscribe users to complaint status notifications.

Users manually check saved complaints.

## Sharing

Approved complaints can be shared through:

- WhatsApp.
- Email.
- Social media.
- Copy Link.

Anonymous visitors opening a shared link see basic public information.

Verified logged-in users can see the complete authorized complaint details.

---

# 18. GOVERNMENT DEPARTMENTS

CivicConnect should automatically maintain departments based on complaint categories.

Examples:

- Roads → Public Works Department.
- Water → Water Supply Department.
- Garbage → Sanitation Department.
- Electricity → Electricity Department.

Implement a category-to-department mapping.

Do not create duplicate department records for every complaint.

## Assignment

After Government Admin approves a complaint, the system automatically assigns it to the relevant department.

If no suitable department exists:

- Send the complaint to Government Admin for manual routing.
- Do not reject the complaint automatically.

## Department Officer

Exactly one active Department Officer per department.

Government Admin verifies officers and may replace them.

The Department Officer:

- Reviews assigned complaints.
- Provides technical observations.
- Recommends actions.

Only Government Admin has final approval authority.

---

# 19. UNIVERSITY MATCHING

CivicConnect recommends suitable universities based on expertise.

Factors may include:

- Complaint category.
- Required discipline.
- University's approved expertise.
- Capabilities.
- Location, where relevant.

Use a simple transparent matching algorithm initially.

Government Admin makes the final routing decision.

The system must never automatically assign a winning implementation project based only on a recommendation score.

---

# 20. MULTIPLE UNIVERSITY PROPOSALS

Different universities may independently propose solutions for the same complaint.

Example:

University A proposes an IoT monitoring system.

University B proposes improved drainage infrastructure.

University C proposes automated pumping equipment.

All three may submit proposals.

## Proposal limit

Each university may have only one proposal per challenge.

Revisions of that same proposal are allowed.

## Proposal deadline

Government Admin sets a custom submission deadline for each challenge.

Universities can view the deadline.

Late submissions are blocked unless the deadline is extended by Government Admin.

## Proposal revisions

Government Admin can request changes.

The university can modify and resubmit its existing proposal.

Preserve previous versions.

## Winning proposal selection

Government Admin manually compares proposals.

No automatic proposal ranking or AI selection.

When a proposal is selected, notify that university.

## Confirmation

The selected university has exactly 24 hours to accept.

If accepted:

- Formally assign the project.

If rejected or expired:

- Government Admin may select another proposal.

Do not treat initial invitation, proposal submission, proposal selection, and final project assignment as the same state.

---

# 21. UNIVERSITY PROJECT TEAMS

University Admin creates project teams.

Students cannot create project teams independently.

University Admin:

- Selects students.
- Assigns exactly one faculty mentor.
- Appoints exactly one student team leader.
- Manages membership.

## Team size

No fixed maximum number of students.

The university decides.

## Student invitations

Selected students receive invitations.

Students must accept within 24 hours.

If an invitation expires, the University Admin can invite another student.

Students are not active members until they accept.

## Participation limit

A student may participate in only one active project at a time.

## Leaving a project

Students can request permission to leave.

University Admin approves or rejects the request.

## Faculty mentor replacement

University Admin can directly replace a faculty mentor.

No Government Admin approval required.

Preserve previous mentor history.

---

# 22. VERY IMPORTANT — NO MILESTONE SYSTEM

The user explicitly rejected milestone management.

**Do not create milestone functionality.**

This instruction overrides older project documents.

There must be:

- No milestone creation.
- No milestone deadlines.
- No milestone progress submissions.
- No milestone verification workflow.
- No individual student tasks.
- No task assignment system.
- No per-student task tracking.

Projects are managed as complete team efforts.

There is only:

- One overall project deadline.
- One overall project lifecycle.
- One final project submission.
- Faculty Mentor review.
- Government Admin final verification.

Do not create a `milestones` collection.

Do not introduce milestone UI components.

Do not reintroduce milestones merely because older project documents mention them.

---

# 23. PROJECT LIFECYCLE

A project is created after:

1. Government Admin selects the winning university proposal.
2. The university confirms acceptance within 24 hours.

Project records should contain:

- Project ID.
- Complaint ID.
- Approved proposal ID.
- University ID.
- Team ID.
- Faculty Mentor.
- Student Team Leader.
- Start date.
- Final completion deadline.
- Project status.
- Industry collaboration, if any.
- Final submission references.
- Verification details.

## Final deadline

Only Government Admin sets the final project deadline.

## Deadline extensions

University may request an extension.

Government Admin approves or rejects it.

Preserve deadline-change history.

## Project status

Recommended internal lifecycle:

- Assigned
- Active
- Submitted for Faculty Review
- Faculty Approved
- Submitted for Government Verification
- Completed
- Cancelled

These states describe the overall project, not milestones.

## Missed deadlines

Government Admin may cancel the university's project assignment and reassign the unresolved challenge to another university.

Cancellation must not automatically erase previous work.

---

# 24. FINAL PROJECT SUBMISSION

The Student Team Leader formally submits the completed project.

Before reaching Government Admin, the Faculty Mentor must review and approve the work.

## Required evidence

- Photographs: maximum 3.
- At least 1 photograph.
- One PDF project report.

No demonstration video is required.

## Submission flow

Student Team Leader submits final work.

Faculty Mentor reviews.

Faculty Mentor may request internal improvements before approval.

After approval, the submission is forwarded for Government Admin verification.

Government Admin approves or rejects the completed project.

## Approval

If approved:

- Project becomes Completed.
- Government verifies whether the original societal complaint is resolved.
- Citizen receives an update.

## Rejection

If Government Admin rejects the final completed project:

- Project is immediately Cancelled.
- No resubmission is allowed for that cancelled project.
- Government Admin records the reason.
- Original complaint remains unresolved.
- Government Admin may assign the challenge to another university.

Notify everyone involved.

---

# 25. PROJECT CANCELLATION NOTIFICATIONS

When a project is cancelled, notify:

- University Admin.
- Faculty Mentor.
- Student Team.
- Industry Partner, if present.
- Relevant government participants.
- Original complaint reporter.

Use email and in-app notifications.

Include the public-safe cancellation reason and current project status.

---

# 26. INDUSTRY COLLABORATION

Industry partners may join projects through:

1. Industry-initiated collaboration requests.
2. Government Admin invitations.

Government Admin alone approves industry participation.

University approval is not required as a separate authorization stage.

## Partner limit

Only one active industry partner per project.

## Replacement

Government Admin may remove an industry partner and approve a replacement.

Preserve collaboration history.

## Support types

Companies may offer:

- Technical mentorship.
- Engineering expertise.
- Equipment.
- Materials.
- Prototype testing.
- Research assistance.
- Financial support.

## Funding

Companies declare funding commitments.

Store:

- Committed amount.
- Currency.
- Industry organization.
- Project.
- Commitment date.
- Commitment status.

Actual payments happen outside CivicConnect.

Do not integrate payment gateways.

Do not claim that pledged funding has been transferred unless separately verified.

---

# 27. COMPLAINT RESOLUTION

A university completing a project does not automatically resolve the original complaint.

Government Admin must verify the final solution.

Only then can the original complaint become Resolved.

## Citizen feedback

After resolution, the citizen may submit:

- Rating from 1 to 5 stars.
- Written feedback.

Store feedback in MongoDB.

## Reopening

Citizens may request reopening of resolved complaints.

Government Admin reviews the request.

If approved, the complaint becomes Reopened.

Citizens cannot directly change resolved complaints to reopened.

---

# 28. UNIVERSITY HISTORY AND PERFORMANCE

Universities can view:

- Active projects.
- Completed projects.
- Cancelled projects.
- Project dates.
- Submitted solutions.
- Cancellation reasons.

## Performance calculation

Automatically calculate university performance using project records.

Consider:

- Completed projects.
- Cancelled projects.
- Successfully implemented solutions.

The exact scoring formula must be explicit, explainable and consistent.

Avoid assigning misleading scores to universities with very small project histories.

## Public leaderboard

Provide a university performance leaderboard visible to everyone, including anonymous visitors.

This is an intentional exception to other profile access restrictions.

## University profiles

Detailed university profiles are visible only to verified, logged-in users.

University Admin may request profile changes.

Government Admin must approve changes before they take effect.

---

# 29. MAP AND HEATMAP

Use Leaflet with OpenStreetMap.

The complaint map is accessible only to registered, verified, logged-in users.

Display approved complaints.

## Map markers

Users can click complaint markers to open authorized complaint details.

## Heatmap

Provide geographic complaint-density visualization.

Colors:

- Green: Low density.
- Yellow: Medium density.
- Red: High density.

## Filters

Support:

- Category.
- Status.
- Priority.
- Date.

Allow combined filters.

Protect private locations where appropriate.

Use appropriate geospatial indexes.

---

# 30. STATISTICS AND ANALYTICS

Complaint statistics are visible only to registered, verified, logged-in users.

Government Admin receives additional administrative analytics.

## Required statistics

- Total complaints.
- Pending complaints.
- Approved complaints.
- Resolved complaints.
- Rejected complaints.
- Resolution rate.
- Active projects.
- Completed projects.
- Cancelled projects.
- University performance.

## Visualization design

Do not use:

- Bar charts.
- Line graphs.
- Traditional pie charts.
- Complex analytics chart dashboards.

Use only simple **circular progress indicators** for graphical statistics.

Style:

- Circular ring.
- Green completed portion.
- Gray remaining portion.
- Percentage displayed in the center.
- Clean typography.
- Minimal animation.

## Real-time statistics

Statistics must update automatically when underlying records change.

Users should not need to refresh the page manually.

Use WebSockets or an equivalent real-time mechanism.

Important:

- Authenticate socket connections.
- Authorize event subscriptions.
- Avoid broadcasting private data.
- Recalculate or invalidate affected statistics appropriately.
- Recover from disconnected socket sessions.

---

# 31. NOTIFICATION SYSTEM

Support both:

- In-app website notifications.
- Email notifications.

Notify users for important events including:

- Account verification.
- Complaint submission.
- Complaint approval/rejection.
- Clarification requests.
- Complaint delays.
- University invitations.
- Proposal selection.
- University acceptance.
- Student team invitations.
- Faculty review.
- Final project approval/rejection.
- Project cancellation.
- Industry collaboration approval.
- Complaint resolution.
- Complaint reopening.
- Account suspension.
- Appeal decisions.
- Comment replies.

## Important restrictions

- Do not notify users when someone likes their comment.
- Do not automatically notify users about changes to bookmarked complaints.
- Do not send notifications for unnecessary UI interactions.

Email failures must not corrupt successful business operations.

---

# 32. WEBSITE DESIGN

Use a simple, clean and professional design.

Avoid unnecessarily complex animations.

## Language

English only.

Do not add multilingual functionality.

## Theme

Support:

- Light Mode.
- Dark Mode.

For first-time visitors, automatically use the device's preferred theme.

If a user manually changes the theme, remember that preference.

## Homepage

Anonymous visitors should see:

- CivicConnect introduction.
- Purpose of the platform.
- How the system works.
- Basic publicly approved complaint information.
- Public university leaderboard.
- Login button.
- Register button.

Do not show restricted maps or complaint statistics to anonymous visitors.

## Navigation

Logged-in users should use a left sidebar.

Features:

- Icons and labels.
- Active page highlighting.
- Collapsible layout.
- Responsive mobile menu.

## Dashboard

Each role gets a fixed dashboard layout.

Users cannot rearrange sections.

Include:

- Welcome message.
- Circular progress indicators.
- Recent activity.
- Important notifications.
- Role-specific quick actions.

---

# 33. USER ACTIVITY HISTORY

Record important activities such as:

- Complaint submissions.
- Complaint edits.
- Complaint withdrawal.
- Complaint approvals.
- Project participation.
- Proposal approvals.
- Completed projects.
- Administrative actions.
- Account changes.

## Public-safe activity feed

Verified logged-in users may view other users' public activity histories.

Display:

- Activity type.
- Date/time.
- Related public complaint or project.

Users cannot hide or selectively customize their public-safe activity history.

However, never expose:

- Authentication events.
- Password changes.
- Private complaints.
- Confidential documents.
- Anonymous reporter identities.
- Private administrative decisions.

Maintain a separate restricted audit log for sensitive actions.

---

# 34. DATABASE DESIGN

Use MongoDB Atlas and Mongoose.

Do not treat the following collection list as a requirement to create unrelated empty collections.

Design documents according to real access patterns.

Recommended logical collections:

## Identity

`users`

Stores users, authentication-related information, account status, profile fields, and verification metadata.

`organizations`

Stores universities, industry organizations, and government departments.

`organizationMemberships`

Stores user relationships with organizations.

`verificationRequests`

Stores non-citizen registration approvals and organization verification history.

`otpChallenges`

Stores short-lived OTP verification records where needed.

`accountRequests`

Stores deletion requests and account-related administrative decisions.

`accountAppeals`

Stores suspension and ban appeals.

## Complaints

`categories`

Stores complaint categories and department mappings.

`complaints`

Stores submitted complaints and current complaint information.

`complaintReviews`

Stores administrative review decisions.

`complaintEvidence`

Stores evidence references and metadata.

`complaintReports`

Stores links between duplicate reports and primary complaints where necessary.

`complaintUpvotes`

Stores unique complaint support records.

`complaintBookmarks`

Stores saved complaints.

## Discussion

`comments`

Stores complaint comments and replies.

`commentLikes`

Stores comment and reply likes.

`commentReports`

Stores comment moderation reports.

## Universities and Projects

`universityInvitations`

Stores university proposal invitations and their deadlines.

`proposals`

Stores university proposals.

`proposalVersions`

Stores proposal revisions.

`projectTeams`

Stores student teams and mentor relationships.

`teamInvitations`

Stores student invitation and acceptance information.

`teamMemberships`

Stores active and historical student membership data if a separate collection is appropriate.

`projects`

Stores officially assigned projects.

`projectSubmissions`

Stores final project submissions and review decisions.

`deadlineExtensionRequests`

Stores project deadline extension applications.

## Industry

`collaborations`

Stores industry participation requests, approvals, replacement history, and support arrangements.

`fundingCommitments`

Stores declared external funding commitments.

## Feedback and Monitoring

`feedback`

Stores citizen ratings and feedback.

`reopeningRequests`

Stores requests to reopen resolved complaints.

`notifications`

Stores in-app notifications.

`auditLogs`

Stores important restricted business and security actions.

`activityEvents`

Stores public-safe activity records.

`outboxEvents`

Optional collection for reliable asynchronous notification and event processing.

### Important exclusions

Do not create:

`milestones`

`tasks`

`studentTasks`

or other task/milestone-management collections.

---

# 35. DATABASE MODELING RULES

Use appropriate MongoDB practices.

## ObjectId references

Use references for independent entities such as:

- Users.
- Complaints.
- Organizations.
- Proposals.
- Projects.
- Collaborations.

## Embedded objects

Use embedded structures for bounded information such as:

- Location.
- Selected preferences.
- Small configuration objects.
- Suitable file metadata.

## Indexing

Create indexes for actual query requirements.

Important examples:

- Unique normalized user email.
- Complaint status and submission date.
- Complaint category and status.
- Complaint owner.
- Geospatial complaint location.
- Organization verification status.
- Project university and status.
- Proposal challenge and university.
- Notification user and read status.

## Uniqueness constraints

Enforce important rules at the database and service level where practical.

Examples:

- One upvote per user per complaint.
- One like per user per comment.
- One proposal per university per challenge.
- One active Government Admin.
- One active Department Officer per department.
- One active industry collaboration per project.
- One active project per student.

Use appropriate unique indexes, partial indexes, or controlled transactional operations.

Do not rely only on frontend checks.

---

# 36. API ARCHITECTURE

Use REST APIs under:

`/api/v1`

Suggested API groups:

- `/auth`
- `/users`
- `/profiles`
- `/organizations`
- `/verification`
- `/complaints`
- `/reviews`
- `/departments`
- `/universities`
- `/proposals`
- `/teams`
- `/projects`
- `/collaborations`
- `/funding`
- `/comments`
- `/notifications`
- `/analytics`
- `/admin`

For every endpoint define:

- HTTP method.
- Request path.
- Authentication requirements.
- Authorization requirements.
- Request schema.
- Response schema.
- Error codes.
- Database operations.
- Audit requirements.

Use consistent JSON responses.

Do not expose internal MongoDB document structure unnecessarily.

---

# 37. SECURITY REQUIREMENTS

Implement security throughout the system.

## Backend

- Request validation.
- Password hashing.
- Authentication middleware.
- Role-based authorization.
- Resource ownership checks.
- Restricted CORS.
- CSRF protection.
- Rate limiting.
- Upload validation.
- Sanitized errors.
- Secure configuration.
- HTTP security headers.

## Database

- Least-privilege credentials.
- No database credentials in React.
- Restricted network access.
- Appropriate backups.
- Indexes for important queries.
- Consistency checks.
- Secure connection configuration.

## Files

- Validate extension and actual content.
- Restrict file sizes.
- Protect private documents.
- Prevent unauthorized access.
- Store metadata.
- Clean up orphaned uploads.

## Authorization

Never allow clients to:

- Assign themselves privileged roles.
- Approve their own administrative requests.
- Modify another user's private records.
- Approve projects without Government Admin permission.
- Access unrelated university records.
- Bypass account suspension.
- Circumvent the citizen complaint cooldown.

---

# 38. REAL-TIME ARCHITECTURE

Use WebSockets for real-time statistics.

Examples of events:

- Complaint created.
- Complaint approved.
- Complaint resolved.
- Complaint reopened.
- Project completed.
- Project cancelled.

The backend should publish authorized update notifications.

The frontend should refresh affected summary data or receive a validated updated summary.

Do not blindly broadcast complete private database documents to all connected users.

Implement reconnection handling.

---

# 39. ERROR HANDLING

Handle failures consistently.

Examples:

- Incorrect credentials.
- Expired OTP.
- Expired invitation.
- Duplicate account.
- Unauthorized action.
- Missing complaint.
- Invalid proposal state.
- Upload failure.
- MongoDB connection failure.
- Project deadline expiration.
- Duplicate university proposal.
- Student already assigned to another active project.
- Industry partner already active on a project.

Use appropriate HTTP status codes.

Provide understandable frontend messages.

Never expose internal secrets or stack traces in production.

---

# 40. DATA CONSISTENCY

Important multi-document operations must be consistent.

Examples:

- Project creation after university acceptance.
- Final project approval.
- Account banning and session revocation.
- Student team membership acceptance.
- Industry partner replacement.
- Complaint resolution.
- Complaint duplicate linking.

Use MongoDB transactions where appropriate.

Use conditional updates to prevent competing actions from creating inconsistent states.

Do not assume two administrators or users cannot submit conflicting requests simultaneously.

---

# 41. BACKEND PROJECT ORGANIZATION

Use a modular structure.

Suggested layout:

`server/src/config`

Database and external service configuration.

`server/src/modules/auth`

Authentication routes, controllers, services, and validation.

`server/src/modules/users`

User and profile management.

`server/src/modules/organizations`

Organization and membership management.

`server/src/modules/complaints`

Complaint submission, management, and review.

`server/src/modules/departments`

Department routing and officer operations.

`server/src/modules/universities`

University invitations and proposal coordination.

`server/src/modules/proposals`

Proposal submissions, revisions, and selection.

`server/src/modules/teams`

Team creation and membership.

`server/src/modules/projects`

Project lifecycle and final submission.

`server/src/modules/industry`

Industry collaboration and funding commitments.

`server/src/modules/comments`

Comments, replies, likes, and reporting.

`server/src/modules/notifications`

Notifications and email events.

`server/src/modules/analytics`

Statistics and university performance.

`server/src/modules/audit`

Activity and audit records.

`server/src/middleware`

Shared middleware.

`server/src/utils`

Reusable utility functions.

`server/src/app.js`

Express application setup.

`server/src/server.js`

Application startup.

Use the actual repository structure if it already exists, adapting these ideas without unnecessarily rewriting the project.

---

# 42. FRONTEND PROJECT ORGANIZATION

Organize React by feature.

Suggested structure:

`client/src/components`

Reusable UI components.

`client/src/layouts`

Public and dashboard layouts.

`client/src/pages/public`

Homepage, About, Login, Register.

`client/src/features/auth`

Authentication and verification.

`client/src/features/citizen`

Citizen-specific functionality.

`client/src/features/admin`

Government Admin functionality.

`client/src/features/departments`

Department Officer dashboard.

`client/src/features/university`

University Admin functionality.

`client/src/features/faculty`

Faculty Mentor functionality.

`client/src/features/student`

Student functionality.

`client/src/features/industry`

Industry Partner functionality.

`client/src/features/complaints`

Shared complaint views and interactions.

`client/src/features/maps`

Map and heatmap.

`client/src/features/notifications`

Notification center.

`client/src/features/profile`

Profile management.

`client/src/services`

HTTP client and service integrations.

`client/src/context`

Authentication and theme state.

`client/src/hooks`

Reusable hooks.

`client/src/utils`

Utility functions.

---

# 43. UI/UX REQUIREMENTS

Use:

- Clean layouts.
- Consistent spacing.
- Accessible typography.
- Responsive components.
- Clear forms.
- Loading indicators.
- Proper validation messages.
- Confirmation dialogs for destructive operations.
- Useful empty states.
- Clear error messages.
- Accessible keyboard interactions.

Do not create fake working buttons.

Every major interactive element must perform a real operation or be clearly identified as unavailable.

Avoid hardcoded demo statistics in production dashboards.

---

# 44. TESTING REQUIREMENTS

Implement tests covering important behavior.

## Authentication

- Registration.
- OTP verification.
- Login.
- Password reset.
- Session expiration.
- Unauthorized requests.

## Complaint management

- Submission.
- 24-hour cooldown.
- Admin approval.
- Admin rejection.
- Unlimited correction/resubmission.
- Withdrawal.
- Duplicate grouping.
- Public/private visibility.

## University collaboration

- Multiple university proposals.
- One proposal per university.
- Proposal revisions.
- Manual proposal selection.
- 24-hour university confirmation.
- Student invitation deadlines.
- One active project per student.

## Project management

- Team creation.
- Faculty assignment.
- Team Leader submission.
- PDF and photo evidence.
- Faculty review.
- Government verification.
- Project cancellation.
- Deadline extensions.
- Project reassignment.

## Industry

- Collaboration requests.
- Government approval.
- One active industry partner.
- Industry replacement.
- Funding commitment records.

## Community

- Upvotes.
- Comments.
- Replies.
- Likes.
- Comment deletion.
- Comment reporting.
- Bookmarks.
- Search and sorting.

## Security

- Cross-user access.
- Cross-university access.
- Unauthorized project changes.
- Privilege escalation.
- Unverified user restrictions.
- Suspended user restrictions.
- Private-file access.

---

# 45. DEVELOPMENT ORDER

Implement the application in controlled phases.

## Phase 1 — Repository and architecture

- Inspect the existing repository.
- Identify existing functionality.
- Finalize directory organization.
- Establish environment configuration.
- Set up React and Express where necessary.
- Connect MongoDB.
- Configure Cloudinary integration.
- Add basic testing infrastructure.

## Phase 2 — Authentication

- User registration.
- OTP verification.
- Login/logout.
- Password reset.
- Role requests.
- Government Admin bootstrap.
- Organization verification.
- Authorization.

## Phase 3 — Citizen complaints

- Complaint form.
- Images.
- Location.
- Category suggestion.
- Complaint submission.
- Citizen dashboard.
- Complaint history.
- Pre-approval editing and withdrawal.

## Phase 4 — Government review

- Complaint review queue.
- Approval/rejection.
- Clarification.
- 72-hour review deadline.
- Overdue notifications.
- Duplicate detection.
- Priority selection.

## Phase 5 — Departments

- Category-based department mapping.
- Automatic routing.
- Officer accounts.
- Department review interface.
- Officer recommendations.

## Phase 6 — Universities

- University profiles.
- Verification.
- Expertise matching.
- Proposal invitations.
- Proposal deadlines.
- Proposal submission.
- Proposal revisions.
- Admin proposal selection.
- University acceptance.

## Phase 7 — Project teams

- University team creation.
- Student invitations.
- Team Leader assignment.
- Faculty assignment.
- Membership restrictions.

## Phase 8 — Project completion

- Project creation.
- Overall deadline.
- Extension requests.
- Final project evidence.
- Faculty approval.
- Government verification.
- Cancellation and reassignment.

No milestone features.

## Phase 9 — Industry

- Partner registration.
- Collaboration requests.
- Admin invitations.
- Approval.
- Replacement.
- Funding commitments.

## Phase 10 — Community

- Approved complaint discovery.
- Upvotes.
- Comments.
- Replies.
- Likes.
- Reporting.
- Bookmarking.
- Sharing.

## Phase 11 — Analytics and maps

- Circular progress indicators.
- Real-time statistics.
- Complaint map.
- Heatmap.
- University rankings.
- Public activity history.

## Phase 12 — Deployment and testing

- Automated testing.
- Security testing.
- End-to-end testing.
- Performance validation.
- Deployment configuration.
- Production error handling.
- Documentation.

---

# 46. IMPORTANT BUSINESS RULES

These rules must never be accidentally violated.

1. CivicConnect is a web application, not a mobile app.
2. MongoDB Atlas is the database.
3. Supabase must not be used.
4. Exactly one Government Admin exists.
5. The Government Admin cannot be replaced through the application.
6. Citizens verify using email OTP.
7. Citizens must wait 24 hours after verification before submitting complaints.
8. Privileged users require administrative verification.
9. Complaints require 1–3 photographs.
10. Approved complaints become publicly discoverable.
11. Full complaint details require verified login.
12. Anonymous complaint identities remain hidden from ordinary users.
13. Government Admin reviews complaints before departmental assignment.
14. Complaint review target is 72 hours.
15. Rejected complaints may be resubmitted indefinitely.
16. Multiple universities may propose solutions.
17. Each university gets one proposal per challenge, with revisions allowed.
18. Government Admin manually selects the winning proposal.
19. The selected university has 24 hours to confirm.
20. Student team size is unrestricted.
21. Each team has one faculty mentor.
22. Each team has one Student Team Leader.
23. Students may belong to only one active project.
24. Student invitations expire after 24 hours.
25. University Admin creates and manages teams.
26. There are no individual student tasks.
27. There are no milestones.
28. Only the overall project has a deadline.
29. Government Admin sets the project deadline.
30. Faculty Mentor reviews final work.
31. Student Team Leader submits final work.
32. Final evidence includes photos and PDF report.
33. Government Admin verifies final completion.
34. Rejected final projects are cancelled.
35. Cancelled projects cannot be resubmitted as the same project.
36. Government Admin may reassign unresolved challenges.
37. Only one industry partner may be active per project.
38. Government Admin approves industry collaborations.
39. Funding is tracked but transferred outside CivicConnect.
40. Only Government Admin can finally resolve complaints.
41. Resolved complaints may be reopened only with Government Admin approval.
42. Users can rate resolved complaints.
43. Complaint comments support replies and likes.
44. Users may delete comments but cannot edit them.
45. Deleted parent comments retain visible replies.
46. Comment attachments are not allowed.
47. Complaint maps and statistics require verified login.
48. University leaderboard is publicly visible.
49. University profiles require verified login.
50. Dashboard visualizations use circular progress rings rather than conventional charts.
51. The website supports light and dark modes.
52. The website is English-only.
53. The homepage uses a simple, professional design.
54. Dashboard navigation uses a left sidebar.
55. Dashboards have predefined layouts.
56. Account deletion requires Government Admin approval.
57. Suspended users may appeal once per suspension decision.
58. Sensitive account activity must remain private.
59. Public-safe user activity histories cannot be hidden by users.
60. No built-in student/faculty chat or discussion system is required.

---

# 47. DEFINITION OF DONE

Do not consider a feature complete merely because the frontend page renders.

A feature is complete only when:

1. The interface works.
2. The backend endpoint works.
3. Data is persisted in MongoDB.
4. Appropriate validation is implemented.
5. Authorization is enforced.
6. Errors are handled.
7. Important activity is audited.
8. Relevant tests pass.
9. The feature works after refreshing the browser.
10. The feature works in the integrated application.

Avoid fake demonstrations where values disappear after refreshing.

---

# 48. CODING STANDARDS

Write clean, understandable JavaScript.

Requirements:

- Use meaningful names.
- Avoid enormous components.
- Avoid duplicate logic.
- Keep business rules in services.
- Keep secrets in environment variables.
- Use consistent error handling.
- Follow consistent formatting.
- Document complex architectural decisions.
- Avoid unnecessary comments that repeat obvious code.
- Handle asynchronous errors correctly.
- Use appropriate input validation.
- Avoid unnecessary dependencies.
- Preserve existing functionality when modifying code.

Use environment variables for:

- MongoDB connection.
- JWT secrets.
- Cloudinary credentials.
- Email service credentials.
- Frontend origin.
- Backend URL.
- Deployment-specific configuration.

Provide an example environment configuration without real secrets.

---

# 49. WORKING WITH OPENAI CODEX

Before writing implementation code:

1. Inspect the current repository.
2. Summarize its existing structure.
3. Identify installed packages.
4. Determine which features already exist.
5. Identify missing features.
6. Compare implementation against this specification.
7. Create a dependency-aware implementation plan.
8. Select the smallest complete vertical slice to implement first.

Do not attempt to implement the entire platform in one enormous untested change.

Implement one coherent feature at a time.

After each feature:

- Run available tests.
- Fix errors.
- Verify database operations.
- Verify authorization.
- Update relevant documentation.
- Explain what was completed.
- Identify remaining work.

Do not claim a feature has been tested unless tests were actually executed.

Do not claim that deployment succeeded unless the deployed application was verified.

Do not invent API keys or credentials.

Use environment placeholders where secrets are required.

If an external service cannot be configured because credentials are unavailable, implement the integration cleanly and report the required configuration without pretending the service is operational.

---

# 50. FINAL DEVELOPMENT OBJECTIVE

Build CivicConnect as a complete, secure, maintainable MERN web application.

It must support:

- Real user registration and verification.
- Secure role-based access.
- Functional complaint submission.
- Government review.
- Department routing.
- University proposal competition.
- Student project teams.
- Faculty supervision.
- Final project submissions.
- Government project verification.
- Industry collaboration.
- Funding commitment tracking.
- Complaint resolution.
- Citizen feedback.
- Community interactions.
- Maps and heatmaps.
- Real-time statistics.
- Notifications.
- University performance rankings.
- Account management.
- Audit history.

The final application must demonstrate one complete working journey:

**Citizen Report → Government Approval → Department Review → University Proposals → Government Selection → University Confirmation → Team Development → Industry Support → Final Submission → Faculty Review → Government Verification → Complaint Resolution → Citizen Feedback**

This journey is the central acceptance test for CivicConnect.

## FINAL INSTRUCTION

Treat this document as the primary project specification.

Older documents are useful for background context, but where they conflict with the decisions in this specification, follow this specification.

In particular:

**Do not use Supabase.**

**Do not implement milestones.**

**Do not implement individual student tasks.**

**Do not create multiple Government Admin accounts.**

Prioritize correctness, security, consistency, and functional completeness over unnecessary visual complexity.

Start by understanding the existing repository and establishing the implementation plan. Then build and verify the system incrementally.