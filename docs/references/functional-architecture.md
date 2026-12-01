
# CIVICCONNECT
## Complete Master System Specification, Functional Architecture and Technical Design

**Project:** CivicConnect  
**Reference:** Smart India Hackathon — SIH26043  
**Application Type:** Full-Stack Web Application  
**Technology Stack:** MERN  
**Frontend:** React.js + Vite  
**Backend:** Node.js + Express.js  
**Database:** MongoDB Atlas  
**Architecture:** Feature-Based Modular Monolith  
**API:** REST  
**Language:** JavaScript  
**Document Status:** Consolidated Requirements Baseline  
**Total Finalized Decisions:** 144  
**Purpose:** Development reference for OpenAI Codex and the project team

---

# PART 1 — PROJECT OVERVIEW

## 1.1 What Is CivicConnect?

CivicConnect is a web-based civic problem-reporting and collaborative problem-solving platform.

Its purpose is to connect citizens who identify problems in their communities with government authorities, universities, faculty mentors, student teams, and industry organizations capable of developing solutions.

Unlike an ordinary complaint-management application, CivicConnect does more than register and track civic issues.

It transforms approved civic complaints into opportunities for university-led projects.

The platform supports the complete journey from identifying a problem to proposing, developing, verifying, and evaluating a solution.

### Central Idea

A citizen reports a problem.

The government verifies the problem.

Universities propose solutions.

The government chooses a university.

Students develop the selected solution under faculty supervision.

Industry organizations may provide technical or financial support.

The government verifies the final outcome.

The citizen receives a resolution update and can provide feedback.

### Core Collaboration Model

**Citizens → Government → Universities → Student Teams → Industry Support → Government Verification → Citizen Feedback**

Government authorities control administrative approvals and final verification.

Universities provide research and student expertise.

Industry partners contribute resources and professional support.

Citizens identify problems and evaluate outcomes.

---

# PART 2 — PROJECT OBJECTIVES

## 2.1 Primary Objectives

CivicConnect aims to:

1. Provide citizens with a simple platform for reporting societal problems.
2. Improve transparency in complaint handling.
3. Connect government-identified problems with academic institutions.
4. Encourage universities to solve real-world challenges.
5. Enable structured collaboration between students and faculty.
6. Allow industry partners to support selected projects.
7. Give government authorities control over approvals and implementation.
8. Track the complete complaint-to-resolution process.
9. Encourage citizen participation through comments and upvotes.
10. Evaluate university contributions through completed projects and performance records.

## 2.2 What CivicConnect Is Not

CivicConnect is not:

- A native mobile application.
- A payment-processing platform.
- A student task-management application.
- A university learning-management system.
- A general-purpose messaging application.
- An AI-powered autonomous government decision-maker.

The software may recommend complaint categories, priorities, and universities, but the final decisions remain with authorized humans.

---

# PART 3 — SYSTEM USERS

CivicConnect contains **seven primary user roles**.

| Role | Main Responsibility |
|---|---|
| Citizen | Report and track civic problems |
| Government Admin | Manage and approve the entire civic resolution process |
| Department Officer | Review complaints assigned to a government department |
| University Admin | Manage university participation, proposals, and teams |
| Faculty Mentor | Guide student teams and review final work |
| Student | Participate in university projects |
| Industry Partner | Support approved projects through expertise or funding |

Each role receives a different dashboard and different permissions.

Role permissions must be enforced by the backend.

Frontend restrictions alone are not sufficient.

---

# PART 4 — CITIZEN MODULE

## 4.1 Citizen Registration

A citizen visits the CivicConnect website.

They select the Citizen role and complete the registration form.

The system creates an account in MongoDB.

### Final Production Behavior

Citizens must verify their email using OTP.

After successful verification, the system starts a 24-hour cooldown.

During this period, the citizen may use permitted website features but cannot submit complaints.

After the cooldown expires, complaint submission becomes available.

### Current Sprint Behavior

Email OTP verification is postponed to Sprint 2.

For the current development sprint:

- Basic registration will work.
- Basic login will work.
- Email OTP delivery will not be implemented.
- The final production verification rules remain part of the specification.

The 24-hour cooldown must be implemented when actual email verification becomes operational. It should not be falsely presented as verified behavior before that point.

## 4.2 Citizen Dashboard

After logging in, the citizen sees:

- Welcome message.
- Total complaints submitted.
- Pending complaints.
- Approved complaints.
- Resolved complaints.
- Recent complaint activity.
- Notifications.
- Quick action to submit a complaint.
- Saved Complaints section.

Statistics use circular progress indicators.

## 4.3 Complaint Submission

A citizen clicks **Report a Problem**.

The complaint form contains:

| Field | Requirement |
|---|---|
| Title | Required |
| Description | Required |
| Category | Required |
| Location | Required |
| Images | Minimum 1, maximum 3 |
| Anonymous Reporting | Optional |
| Submission | Only eligible verified citizens in the final system |

### Supported Images

- JPG
- JPEG
- PNG
- WebP

Videos are not permitted.

PDFs are not permitted as initial complaint evidence.

## 4.4 Location Selection

Citizens can provide a location using:

1. GPS detection with permission.
2. An interactive map marker.
3. A manually entered address.

The citizen can correct the location before submission.

The backend stores location coordinates and address information.

## 4.5 Automatic Category Suggestion

The system analyzes the complaint description and suggests an appropriate category.

Example:

**Complaint:** Large pothole on a public road.

**Suggested Category:** Roads and Infrastructure.

The citizen can change the suggested category.

Government Admin verifies the category before approval.

The initial implementation should use simple category-matching logic rather than requiring paid AI services.

## 4.6 Complaint Priority

The system suggests one of four priority levels:

- Low
- Medium
- High
- Critical

Factors may include severity, category, and number of citizens reporting the same problem.

Government Admin has final authority over the priority.

## 4.7 Anonymous Reporting

Citizens may choose to hide their identity from other users.

The Government Admin can still see the original reporter.

Anonymous reporting does not mean unregistered reporting.

The citizen must still use a valid account.

The system must prevent anonymous identities from leaking through public APIs, activity histories, comments, or user profile links.

---

# PART 5 — COMPLAINT APPROVAL SYSTEM

## 5.1 Initial Complaint Status

After submission, a complaint enters the government review process.

Recommended statuses:

- Pending Review
- Clarification Requested
- Rejected
- Approved
- Withdrawn

The complaint is not automatically published.

## 5.2 Complaint Visibility Before Approval

Only:

- The original reporter.
- Authorized Government Admin.

can access the submitted complaint.

Department Officers and general users must not access unapproved complaints unless an explicitly authorized review assignment permits it.

## 5.3 Government Review

Government Admin can:

- View complaint details.
- Inspect uploaded images.
- Verify the category.
- Determine final priority.
- Review duplicates.
- Approve the complaint.
- Reject the complaint.
- Request clarification.

## 5.4 Review Deadline

The target review period is **72 hours**.

If the Government Admin does not review the complaint within this period:

- Mark the complaint as overdue.
- Notify the citizen.
- Notify the Government Admin.
- Keep the complaint pending.

There must be no automatic approval.

## 5.5 Rejected Complaints

When rejecting a complaint, Government Admin provides a reason.

The citizen may correct the complaint and resubmit it.

Requirements:

- Preserve the original complaint ID.
- Retain review history.
- Permit unlimited resubmissions.
- Restart the 72-hour review timer after resubmission.

## 5.6 Editing and Deleting

Citizens can edit their complaints only before approval.

Citizens can delete or withdraw their complaints before approval.

Important actions should be recorded in audit history.

## 5.7 Withdrawal

A citizen may withdraw a complaint before approval.

They must provide a short explanation.

Government Admin approval is not required.

---

# PART 6 — DUPLICATE COMPLAINT MANAGEMENT

## 6.1 Why Duplicate Handling Is Needed

Multiple citizens may report the same problem.

Example:

Twenty citizens report the same damaged road.

Instead of displaying twenty unrelated problems, CivicConnect groups related reports.

## 6.2 Duplicate Processing

The system identifies potentially related complaints using:

- Complaint category.
- Location proximity.
- Description similarity.

Potential duplicates are suggested for government review.

Government Admin confirms the grouping.

## 6.3 Primary Complaint

The original or selected complaint becomes the primary complaint.

Other reports are linked to it.

The application displays the number of unique reporters.

Example:

**Damaged Road Near College**

Reported by 20 citizens.

## 6.4 Data Preservation

The system retains:

- All original reporter identities privately.
- Evidence submitted by each reporter.
- Submission timestamps.
- Complaint relationships.
- Individual report history.

The system must not discard evidence simply because complaints were grouped.

---

# PART 7 — GOVERNMENT ADMIN MODULE

## 7.1 Government Admin Authority

Government Admin is the highest administrative role.

There must be exactly **one active Government Admin** in the entire application.

## 7.2 Government Admin Capabilities

Government Admin manages:

- User verification.
- University verification.
- Industry verification.
- Department Officer verification.
- Complaint approval.
- Complaint rejection.
- Complaint priority.
- Complaint category.
- Duplicate complaints.
- Government departments.
- University proposal invitations.
- Proposal review.
- Winning proposal selection.
- Project assignments.
- Project deadlines.
- Deadline extensions.
- Industry collaboration.
- Final project verification.
- Project cancellation.
- Complaint resolution.
- Reopening requests.
- User suspensions.
- Account deletion requests.
- Appeals.
- Comment moderation.
- Administrative audit records.

## 7.3 Single Government Admin Rule

Exactly one Government Admin may be active.

There is no additional Super Admin role.

The Government Admin cannot be transferred or replaced through the application.

## 7.4 Initial Admin Creation

The initial Government Admin account must be securely created during application setup.

Recommended implementation:

A controlled backend bootstrap script creates the first Government Admin.

The script checks whether an active Government Admin already exists.

If one exists, the script refuses to create another.

Public registration cannot directly create an active Government Admin.

Users may request that role, as previously specified, but the system cannot approve an additional active Government Admin while the sole position is occupied.

This preserves the single-admin rule without allowing privilege escalation.

---

# PART 8 — DEPARTMENT MANAGEMENT

## 8.1 Purpose

After a complaint is approved, it is assigned to an appropriate government department.

Examples:

| Complaint Category | Department |
|---|---|
| Roads | Public Works |
| Water Supply | Water Department |
| Waste Management | Sanitation |
| Electricity | Electricity Department |
| Streetlights | Relevant Infrastructure Department |

These mappings are configurable application data, not claims about the official jurisdiction of every real government agency.

## 8.2 Automatic Department Assignment

The system uses the approved complaint category to identify the relevant department.

The complaint is assigned only after Government Admin approval.

If no suitable department is available, the complaint is routed to Government Admin for manual assignment.

## 8.3 Department Officer

A Department Officer can:

- View assigned complaints.
- Study submitted evidence.
- Provide observations.
- Suggest possible actions.
- Record departmental recommendations.

The officer cannot independently approve, reject, or resolve complaints.

## 8.4 Department Officer Limit

Each department may have only one active Department Officer.

Government Admin can replace an officer.

Previous assignment history must remain available.

---

# PART 9 — UNIVERSITY COLLABORATION

## 9.1 Purpose

This is one of CivicConnect's most important features.

Approved government-identified problems can be presented to universities as real-world challenges.

Universities compete by proposing different solutions.

## 9.2 University Recommendation

The system recommends potentially suitable universities using:

- University expertise.
- Relevant academic disciplines.
- Problem category.
- University capabilities.

Government Admin decides which universities to invite.

The system does not automatically appoint universities.

## 9.3 University Invitations

Government Admin sends proposal invitations to selected universities.

The invitation contains:

- Challenge details.
- Complaint information.
- Proposal requirements.
- Submission deadline.

Government Admin controls the proposal deadline.

## 9.4 Multiple Proposals

Several universities may submit proposals for the same challenge.

However:

**Each university may submit only one proposal per challenge.**

This rule does not prevent revisions of that proposal.

## 9.5 Proposal Information

A proposal should contain:

- University identification.
- Related challenge.
- Proposed solution title.
- Problem analysis.
- Proposed methodology.
- Expected solution.
- Required resources.
- Estimated completion period.
- Supporting information.

## 9.6 Proposal Revisions

Government Admin can request improvements.

The university edits its original proposal and resubmits it.

Previous versions are preserved.

Do not create multiple competing proposal records for the same university and challenge.

## 9.7 Proposal Selection

Government Admin reviews submitted proposals.

The system does not automatically select a winner.

Government Admin manually selects the winning proposal.

Other proposals remain in history.

## 9.8 University Confirmation

The selected university receives a confirmation request.

It must accept within **24 hours**.

If accepted, the project is officially assigned.

If rejected or expired, Government Admin can select another eligible proposal.

---

# PART 10 — UNIVERSITY ADMIN MODULE

## 10.1 Responsibilities

University Admin manages the institution's participation.

Capabilities:

- Maintain university information.
- View available invitations.
- Submit proposals.
- Revise proposals.
- Confirm selected proposals.
- View assigned projects.
- Create student teams.
- Invite students.
- Assign faculty mentors.
- Appoint team leaders.
- Manage team membership.
- Request deadline extensions.
- View project history.
- View university performance.

## 10.2 University Verification

University Admin accounts require Government Admin verification.

Verification uses submitted university information.

Mandatory document verification is not required.

## 10.3 University Profile Updates

A University Admin can propose changes to the university profile.

Changes require Government Admin approval before becoming active.

---

# PART 11 — STUDENT TEAM MANAGEMENT

## 11.1 Team Creation

Only University Admin creates and manages project teams.

Students cannot independently create official teams.

## 11.2 Team Structure

Every project team contains:

- One or more students.
- Exactly one Student Team Leader.
- Exactly one Faculty Mentor.

There is no fixed maximum number of students.

## 11.3 Student Invitations

University Admin invites students to join the team.

Students have **24 hours** to accept.

If the invitation expires, it becomes invalid.

## 11.4 Student Participation Limit

A student can participate in only one active project at a time.

Backend validation must enforce this.

## 11.5 Student Team Leader

University Admin selects exactly one Team Leader.

The Team Leader is responsible for officially submitting the team's completed project work.

## 11.6 Faculty Mentor

Exactly one Faculty Mentor is assigned to each team.

The mentor:

- Guides students.
- Reviews final work.
- Provides feedback.
- Approves the final submission before government verification.

University Admin may replace the mentor.

The system preserves the replacement history.

## 11.7 Leaving a Team

Students may request permission to leave.

University Admin approves or rejects the request.

---

# PART 12 — PROJECT MANAGEMENT

## 12.1 Important Restriction

**CivicConnect will not contain milestone management.**

This decision overrides any older documents mentioning milestones.

There will be:

- No project milestones.
- No milestone creation.
- No milestone deadlines.
- No milestone-based submissions.
- No individual student tasks.
- No task assignments.
- No task tracking boards.

Teams work collectively on their assigned project.

## 12.2 Project Creation

A project is created after:

1. Government Admin selects a university proposal.
2. The university confirms within 24 hours.

## 12.3 Project Information

Each project stores:

- Project ID.
- Original complaint.
- Selected proposal.
- Assigned university.
- University Admin.
- Student team.
- Faculty Mentor.
- Team Leader.
- Start date.
- Overall completion deadline.
- Current project status.
- Industry partnership.
- Final submission details.
- Government verification.

## 12.4 Overall Project Deadline

Government Admin sets one completion deadline for the entire project.

Universities cannot independently modify this deadline.

## 12.5 Deadline Extension

University Admin can request additional time.

Government Admin approves or rejects the request.

The system preserves the old and new deadlines.

## 12.6 Project Statuses

Recommended internal project states:

1. Assigned.
2. Active.
3. Submitted for Faculty Review.
4. Faculty Approved.
5. Under Government Verification.
6. Completed.
7. Cancelled.

These are project lifecycle states, not milestones.

## 12.7 Project Failure

If the university misses the deadline, Government Admin may cancel the project and reassign the original complaint to another university.

Past project history must be preserved.

---

# PART 13 — FINAL PROJECT SUBMISSION

## 13.1 Who Submits?

Only the designated Student Team Leader can formally submit the completed project for faculty review.

## 13.2 Required Submission Evidence

The final submission contains:

- Project photographs.
- Maximum 3 photographs.
- PDF project report.

The final project report is mandatory.

No video submission is required.

## 13.3 Faculty Review

The Faculty Mentor reviews the Team Leader's completed submission.

The mentor may request improvements before granting faculty approval.

Once the mentor approves, the final submission proceeds to Government Admin.

## 13.4 Government Verification

Government Admin reviews:

- Final project report.
- Project photographs.
- University information.
- Proposed solution.
- Completion evidence.

Government Admin makes the final decision.

## 13.5 Approval

If approved:

- Project becomes Completed.
- Government verifies the original complaint's resolution.
- The citizen is notified.
- University performance records are updated.

## 13.6 Rejection

If Government Admin rejects the final project:

- The project is Cancelled.
- The submission cannot be resubmitted as the same project.
- The reason is recorded.
- Stakeholders are notified.
- The original complaint remains unresolved.
- Government Admin may assign the problem to another university.

---

# PART 14 — INDUSTRY COLLABORATION

## 14.1 Purpose

Industry organizations may support university projects.

Support may include:

- Technical guidance.
- Engineering mentorship.
- Materials.
- Equipment.
- Research support.
- Financial contributions.

## 14.2 Collaboration Initiation

Two methods are supported:

**Industry Request:** An industry organization requests to join a project.

**Government Invitation:** Government Admin invites an industry organization.

## 14.3 Approval

Only Government Admin approves industry partnerships.

## 14.4 Industry Partner Limit

Each project may have exactly zero or one active industry partner.

Multiple active industry partners on the same project are not allowed.

## 14.5 Partner Replacement

Government Admin may replace the current industry partner.

The system preserves previous partnership history.

## 14.6 Financial Support

CivicConnect tracks financial pledges.

Examples:

- Company.
- Project.
- Pledged amount.
- Commitment date.
- Commitment status.

Actual financial transfers happen outside the application.

There is no payment gateway.

---

# PART 15 — COMPLAINT RESOLUTION

## 15.1 Resolution Authority

Only Government Admin can officially mark a complaint Resolved.

A university completing a project is not sufficient.

Government Admin must verify that the solution addresses the civic problem.

## 15.2 Citizen Notification

After resolution, the citizen receives an update.

The complaint status changes to Resolved.

## 15.3 Citizen Feedback

After resolution, the citizen can submit:

- Rating from 1 to 5 stars.
- Written feedback.

## 15.4 Reopening Complaints

A citizen may request reopening of a resolved complaint.

Government Admin reviews the request.

If approved, the complaint becomes Reopened.

Citizens cannot directly reopen complaints without approval.

---

# PART 16 — COMMUNITY FEATURES

## 16.1 Complaint Upvotes

Verified logged-in users can upvote approved complaints.

One user can give only one active upvote to a complaint.

Users can remove their upvotes.

## 16.2 Comments

Verified users may comment on approved complaints.

Comments are text-only.

Users can write long comments.

Long comments should have Read More / Show Less functionality.

There is no fixed user-facing character limit, but the backend must enforce reasonable request-size restrictions.

## 16.3 Replies

Users can reply to comments.

Replies are displayed beneath the corresponding parent comment.

## 16.4 Likes

Users can like comments and replies.

One like per user per comment or reply.

Likes can be removed.

## 16.5 Editing and Deleting

Users cannot edit existing comments or replies.

Users can delete their own comments and replies.

If a deleted comment has replies, show:

"This comment was deleted."

Existing replies remain visible.

## 16.6 Comment Sorting

Support:

- Newest.
- Oldest.
- Most Liked.

## 16.7 Comment Reporting

Users can report inappropriate comments or replies.

A short explanation is mandatory.

Government Admin manually reviews reported content.

Reports do not automatically remove content.

## 16.8 Comment Notifications

Users receive notifications when someone replies to their comments.

Users do not receive notifications when someone likes their comments.

---

# PART 17 — COMPLAINT DISCOVERY

## 17.1 Search

Users can search approved complaints using keywords.

## 17.2 Filters

Support filtering by:

- Category.
- Location.
- Status.
- Priority.
- Date where relevant.

## 17.3 Sorting

Support sorting by:

- Newest.
- Oldest.
- Upvotes.
- Number of reports.
- Priority.

## 17.4 Bookmarks

Verified users may bookmark approved complaints.

Saved complaints appear in the **Saved Complaints** section.

Users can remove bookmarks.

Bookmarks do not generate automatic complaint-status notifications.

## 17.5 Sharing

Users can share approved complaints through:

- WhatsApp.
- Email.
- Social media.
- Copy Link.

Anonymous visitors opening a shared link see basic public details.

Full authorized details require login and verification.

---

# PART 18 — USER PROFILES

## 18.1 Profile Information

Profiles display:

- Name.
- Profile photograph or initials.
- User role.
- Organization, where applicable.
- Verification badge, where applicable.
- Joining month and year.
- Public-safe activity history.

## 18.2 Profile Editing

Users may update:

- Name.
- Phone number.
- Profile photograph.

Registered email changes require verification in the final system.

## 18.3 Profile Visibility

Profiles are available only to verified logged-in users.

Sensitive contact and security details are private.

## 18.4 Activity History

Profiles may display public-safe activities such as:

- Participation in public projects.
- Contributions to approved complaints.
- Completed projects.

Users cannot hide their public-safe activity history.

However, private activity and anonymous-reporting identities must remain protected.

## 18.5 Profile Interactions

Do not implement profile reviews, ratings, or comment sections.

---

# PART 19 — ACCOUNT SECURITY AND MANAGEMENT

## 19.1 Password Management

The production application supports:

- Login.
- Logout.
- Password recovery.
- Password change using verified email OTP.
- Email change verification.

Email-dependent functionality belongs to Sprint 2.

## 19.2 Account Deletion

Users submit account deletion requests.

Government Admin approves or rejects requests.

A deletion reason is optional.

The system must preserve records legitimately required for audit and project continuity while appropriately handling personal data.

## 19.3 Suspension

Government Admin may temporarily suspend accounts.

Suspended users lose normal application access.

## 19.4 Permanent Ban

Government Admin may permanently ban accounts.

## 19.5 Appeals

Users may submit one appeal per suspension or ban decision.

Government Admin evaluates the appeal.

Suspended users must be able to access the restricted appeal process without accessing the rest of the application.

---

# PART 20 — NOTIFICATION SYSTEM

## 20.1 Notification Types

The final application supports:

- In-app notifications.
- Email notifications.

## 20.2 Important Events

Notifications are generated for significant events such as:

- Account verification.
- Complaint approval.
- Complaint rejection.
- Complaint delays.
- Proposal invitations.
- Proposal selection.
- University acceptance.
- Team invitations.
- Industry collaboration decisions.
- Project completion.
- Project cancellation.
- Complaint resolution.
- Reopening decisions.
- Account suspension.
- Appeals.
- Comment replies.

## 20.3 Current Sprint

Email delivery is postponed to Sprint 2.

The initial application can persist and display in-app notifications.

No functionality should pretend that emails were delivered when the email service has not been configured.

---

# PART 21 — MAPS AND LOCATION

## 21.1 Technologies

Use:

- Leaflet.
- OpenStreetMap.

## 21.2 Complaint Map

Verified logged-in users can view approved complaints on a map.

Complaint markers represent geographic locations.

Clicking a marker opens the appropriate complaint details.

## 21.3 Heatmap

The map provides a complaint-density heatmap.

Colors:

- Green — Low density.
- Yellow — Medium density.
- Red — High density.

## 21.4 Map Filters

Users can filter map data using:

- Category.
- Status.
- Priority.
- Date.

## 21.5 Access

Anonymous visitors cannot access the interactive complaint map.

Sensitive locations must not be exposed through map APIs.

---

# PART 22 — ANALYTICS AND UNIVERSITY LEADERBOARD

## 22.1 Dashboard Statistics

Examples:

- Total complaints.
- Pending complaints.
- Approved complaints.
- Resolved complaints.
- Active projects.
- Completed projects.
- Cancelled projects.
- Resolution percentage.

## 22.2 Visualization

Use only circular progress rings for graphical statistics.

Design:

- Green progress arc.
- Gray remaining arc.
- Percentage in the center.
- Clean label.
- Minimal decoration.

Do not use conventional bar charts, line graphs, or pie-chart dashboards.

## 22.3 Automatic Refresh

Dashboard statistics refresh every **30 seconds** using REST API requests.

Socket.IO is not required.

## 22.4 University Performance

University performance is calculated using stored project records.

Relevant factors include:

- Successfully completed projects.
- Cancelled projects.
- Implemented solutions.

The final numerical scoring formula has not been specified by the user. It must be defined explicitly before treating ratings as authoritative.

## 22.5 University Leaderboard

The university leaderboard is publicly accessible.

Detailed university profiles require verified login.

---

# PART 23 — USER INTERFACE DESIGN

## 23.1 Design Philosophy

CivicConnect should look:

- Professional.
- Modern.
- Clean.
- Simple.
- Responsive.
- Consistent.

Avoid unnecessary animations and complicated visual effects.

## 23.2 Themes

Support Light Mode and Dark Mode.

Initially follow the device's theme preference.

Remember the user's manually selected theme.

## 23.3 Website Language

English only.

## 23.4 Homepage

The public homepage contains:

- CivicConnect introduction.
- Platform explanation.
- Publicly approved complaint summaries.
- University leaderboard.
- Login button.
- Register button.

Private statistics and maps are not displayed to anonymous visitors.

## 23.5 Dashboard Layout

Use a left sidebar.

The sidebar contains role-specific navigation.

It should collapse appropriately on smaller screens.

## 23.6 Role-Specific Dashboards

Each role gets a predefined dashboard.

Users cannot rearrange or hide dashboard sections.

## 23.7 Frontend Styling

Use both:

**Tailwind CSS**

For:

- Layout.
- Spacing.
- Typography.
- Responsive utilities.
- Custom component styling.

**Bootstrap**

For selected ready-made components such as:

- Modals.
- Form controls.
- Common interface components.

Avoid overlapping component styling and conflicting global CSS rules.

---

# PART 24 — FINAL TECHNICAL STACK

| Component | Selected Technology |
|---|---|
| Frontend Framework | React.js |
| Frontend Tooling | Vite |
| Language | JavaScript |
| Styling | Tailwind CSS + Bootstrap |
| Routing | React Router |
| Frontend Shared State | React Context API |
| Backend | Node.js |
| Backend Framework | Express.js |
| API Architecture | REST |
| Database | MongoDB Atlas |
| Object Modeling | Mongoose |
| Authentication | JWT |
| Access Token Storage | Browser Local Storage |
| File Storage | Backend Filesystem |
| Request Validation | Express Validator |
| Backend Organization | Feature-Based |
| Dashboard Updates | REST Polling Every 30 Seconds |
| Interactive Maps | Leaflet |
| Map Tiles | OpenStreetMap |
| Email Verification | Sprint 2 |
| Source Control | Git + GitHub |

The deployment provider is not yet a finalized decision.

---

# PART 25 — TECHNICAL ARCHITECTURE

## 25.1 Architecture Type

CivicConnect uses a **Feature-Based Modular Monolith**.

This means:

- One React frontend.
- One Node.js/Express backend.
- One MongoDB Atlas database.
- Separate backend modules for each important business feature.

The modules share one application but maintain separate responsibilities.

## 25.2 High-Level Architecture

```text
                       USERS
                         |
                         v
                 REACT FRONTEND
                         |
              Tailwind + Bootstrap
                         |
                React Context API
                         |
                         v
                    REST API
                         |
                         v
                 EXPRESS BACKEND
                         |
              Authentication Layer
                         |
              Authorization Layer
                         |
               Express Validator
                         |
                         v
                FEATURE MODULES
                         |
       +-----------------+-----------------+
       |                 |                 |
       v                 v                 v
   Complaints         Projects          Users
       |                 |                 |
       +-----------------+-----------------+
                         |
                         v
                    SERVICES
                         |
                         v
                    MONGOOSE
                         |
                         v
                  MONGODB ATLAS


        EXPRESS BACKEND
               |
               v
          LOCAL UPLOADS
               |
       Images / PDF Files
```

## 25.3 Why This Architecture?

This architecture is suitable because:

- CivicConnect has several distinct business modules.
- Every user role interacts with shared records differently.
- A single backend is simpler to deploy and maintain.
- MongoDB is suitable for the document-oriented application data.
- REST APIs are straightforward to test.
- The application does not currently require microservices.

---

# PART 26 — HOW FRONTEND AND BACKEND COMMUNICATE

## 26.1 REST API

React sends HTTP requests to Express.

Express processes the request, accesses MongoDB, and returns a JSON response.

### Example: Submitting a Complaint

```text
Citizen fills complaint form
           |
           v
React validates basic fields
           |
           v
POST /api/v1/complaints
           |
           v
Express receives request
           |
           v
JWT Authentication
           |
           v
Role and Permission Check
           |
           v
Express Validator
           |
           v
Complaint Service
           |
           v
MongoDB creates complaint
           |
           v
Backend returns response
           |
           v
React displays confirmation
```

## 26.2 Example API Request

```http
POST /api/v1/complaints
Authorization: Bearer <access_token>
Content-Type: multipart/form-data
```

Example form fields:

```text
title = Damaged road near college
description = Large pothole causing accidents
category = Roads
latitude = 18.6
longitude = 73.8
anonymous = false
images = [uploaded files]
```

The server validates the information before saving it.

Uploaded files are stored on the backend filesystem.

MongoDB stores complaint details and file references.

## 26.3 API Responses

Successful responses should follow a consistent structure.

Example:

```json
{
  "success": true,
  "message": "Complaint submitted successfully",
  "data": {
    "complaintId": "example-id",
    "status": "PENDING_REVIEW"
  }
}
```

Errors should use consistent status codes and messages.

---

# PART 27 — AUTHENTICATION IMPLEMENTATION

## 27.1 Selected Method

JWT + Browser Local Storage.

## 27.2 Login Flow

```text
User enters credentials
          |
          v
React sends login request
          |
          v
Express validates credentials
          |
          v
Backend verifies password hash
          |
          v
Backend creates JWT
          |
          v
React receives access token
          |
          v
Token stored in localStorage
          |
          v
User accesses authorized pages
```

## 27.3 Protected Requests

React sends the access token through the Authorization header.

Example:

```http
Authorization: Bearer <token>
```

Express verifies the token.

Then authorization middleware checks:

- User role.
- Account status.
- Required permission.
- Ownership or organization membership.
- Resource visibility.

## 27.4 Important Security Consideration

Local Storage is not the most secure token-storage option because JavaScript executing in the browser can read it.

To reduce risk:

- Use short-lived JWT access tokens.
- Never store passwords in Local Storage.
- Never store refresh tokens in Local Storage.
- Use strict Content Security Policy settings.
- Avoid unsafe HTML rendering.
- Validate and sanitize untrusted content.
- Prevent cross-site scripting vulnerabilities.
- Check active account status during protected requests.

If refresh tokens are introduced, they should use a more secure storage mechanism, such as properly configured HTTP-only cookies.

The Local Storage choice is a finalized preference, but these security limitations must be documented.

---

# PART 28 — BACKEND FILE STORAGE

## 28.1 Selected Method

Store files on the Node.js backend server.

Do not use Cloudinary or Amazon S3.

## 28.2 Upload Directory

Suggested organization:

```text
server/
  uploads/
    complaints/
    profiles/
    projects/
      reports/
      images/
```

Uploaded files should receive safe, generated filenames.

Never trust filenames provided by users.

## 28.3 MongoDB File References

MongoDB stores information such as:

```json
{
  "filename": "generated-file-name.jpg",
  "storagePath": "complaints/generated-file-name.jpg",
  "mimeType": "image/jpeg",
  "size": 245678,
  "uploadedAt": "2026-11-28T10:00:00Z"
}
```

## 28.4 Admin Image Viewing

Government Admin can view complaint images through authenticated file endpoints.

Example:

```http
GET /api/v1/files/:fileId
```

The backend checks whether the requesting user is allowed to access the file.

If authorized, the server streams the file.

Private uploaded files must not simply be exposed through an unrestricted public static directory.

## 28.5 Persistence

The storage directory must survive:

- Backend restarts.
- Code changes.
- Deployments.

If the backend is deployed to a provider with an ephemeral filesystem, uploaded files may disappear after redeployment.

Therefore, production deployment must provide persistent filesystem storage or a persistent mounted volume.

File backup and recovery should also be planned.

---

# PART 29 — MONGODB DATABASE ARCHITECTURE

## 29.1 Database Technology

Use MongoDB Atlas.

Node.js communicates with MongoDB through Mongoose.

## 29.2 Database Naming

Suggested database name:

`civicconnect`

## 29.3 Main Collections

The following is the proposed logical schema. Collections can be consolidated where appropriate during detailed database design, provided no required behavior is lost.

| Collection | Purpose |
|---|---|
| users | User accounts and authentication |
| organizations | Universities, industries and departments |
| organizationMemberships | User-organization relationships |
| verificationRequests | Account and organization verification |
| complaints | Complaint records |
| complaintReviews | Government review history |
| complaintEvidence | Uploaded complaint evidence metadata |
| complaintReports | Duplicate complaint relationships |
| complaintUpvotes | Complaint upvotes |
| complaintBookmarks | Saved complaints |
| comments | Comments and replies |
| commentLikes | Comment likes |
| commentReports | Comment moderation reports |
| proposals | University proposals |
| proposalVersions | Proposal revision history |
| universityInvitations | University proposal invitations |
| projects | Assigned university projects |
| projectTeams | Team details |
| teamMemberships | Student membership history |
| teamInvitations | Student invitations |
| projectSubmissions | Final project submissions |
| deadlineExtensionRequests | Project deadline extensions |
| collaborations | Industry collaboration records |
| fundingCommitments | Financial pledges |
| feedback | Citizen resolution feedback |
| reopeningRequests | Complaint reopening requests |
| notifications | In-app notifications |
| activityEvents | Public-safe user activity |
| auditLogs | Restricted audit history |
| accountRequests | Account deletion requests |
| accountAppeals | Suspension and ban appeals |

Sprint 2 may introduce additional email-verification and token-management records.

## 29.4 Collections We Must Not Create

Do not create collections for:

- Project milestones.
- Milestone submissions.
- Individual student tasks.
- Task boards.
- Team chat messages.

These features were deliberately excluded.

---

# PART 30 — DATABASE RELATIONSHIPS

## 30.1 User to Complaint

One citizen can submit many complaints.

Each original complaint has one submitting citizen.

```text
User (1) -------- (Many) Complaint
```

## 30.2 Complaint to Proposal

One complaint may receive proposals from multiple universities.

```text
Complaint (1) -------- (Many) Proposal
```

## 30.3 University to Proposal

One university may submit proposals for different challenges.

However, only one proposal per university per challenge is permitted.

```text
University (1) -------- (Many) Proposal
```

## 30.4 Complaint to Project

A complaint may have several historical project attempts if unsuccessful projects are cancelled and reassigned.

Only one active implementation project should be associated with a primary complaint at a time.

```text
Complaint (1) -------- (Many historical) Project
```

## 30.5 University to Project

One university can manage multiple projects.

```text
University (1) -------- (Many) Project
```

## 30.6 Project to Team

Each implementation project has a designated team.

A team's student membership may change over time.

```text
Project (1) -------- (1) Team
```

## 30.7 Team to Student

One team contains many students.

A student can participate in only one active project at a time.

Past team memberships may be retained.

## 30.8 Project to Industry

One project can have zero or one active industry partner.

Historical collaborations may include several replaced partners.

## 30.9 Complaint to Comment

One approved complaint can have many comments.

Comments may have replies.

## 30.10 User to Bookmark

Users can bookmark many complaints.

A complaint may be bookmarked by many users.

Use a separate collection to represent the relationship.

---

# PART 31 — DATABASE DESIGN RULES

## 31.1 Unique Constraints

Enforce uniqueness for:

- Registered email addresses.
- Government Admin active-role restriction.
- Active Department Officer per department.
- University proposal per challenge.
- Complaint upvote per user.
- Comment like per user.
- Bookmark per user and complaint.
- Active industry collaboration per project.

The one-active-project-per-student rule must be enforced through reliable database operations and business logic.

## 31.2 Geospatial Indexing

Store complaint coordinates using GeoJSON.

Example:

```json
{
  "type": "Point",
  "coordinates": [73.8, 18.6]
}
```

MongoDB GeoJSON coordinates use longitude first, latitude second.

Create an appropriate `2dsphere` index.

## 31.3 Audit History

Important events should be recorded.

Examples:

- Complaint approval.
- Complaint rejection.
- University selection.
- Team member changes.
- Project cancellation.
- Government verification.
- User suspension.

Audit records should identify:

- Actor.
- Action.
- Target.
- Timestamp.
- Relevant change details.

---

# PART 32 — EXPRESS BACKEND STRUCTURE

Use feature-based organization.

```text
civicconnect/
|
|-- client/
|
|-- server/
|   |
|   |-- src/
|   |   |
|   |   |-- config/
|   |   |
|   |   |-- modules/
|   |   |   |
|   |   |   |-- auth/
|   |   |   |-- users/
|   |   |   |-- organizations/
|   |   |   |-- complaints/
|   |   |   |-- departments/
|   |   |   |-- universities/
|   |   |   |-- proposals/
|   |   |   |-- teams/
|   |   |   |-- projects/
|   |   |   |-- industry/
|   |   |   |-- comments/
|   |   |   |-- notifications/
|   |   |   |-- analytics/
|   |   |   |-- audit/
|   |   |   |
|   |   |-- middleware/
|   |   |-- utils/
|   |   |-- app.js
|   |   |-- server.js
|   |
|   |-- uploads/
|   |-- tests/
|   |-- package.json
|
|-- docs/
|
|-- README.md
```

## 32.1 Individual Module Structure

Example:

```text
complaints/
|
|-- complaint.model.js
|-- complaint.routes.js
|-- complaint.controller.js
|-- complaint.service.js
|-- complaint.validation.js
```

### Model

Defines MongoDB structure.

### Route

Defines the API endpoint.

### Controller

Handles HTTP requests and responses.

### Service

Contains business rules.

### Validation

Uses Express Validator.

This approach combines feature-based organization with familiar MVC principles.

---

# PART 33 — REACT FRONTEND STRUCTURE

Suggested organization:

```text
client/
|
|-- src/
|   |
|   |-- assets/
|   |-- components/
|   |-- layouts/
|   |-- pages/
|   |
|   |-- features/
|   |   |
|   |   |-- auth/
|   |   |-- citizen/
|   |   |-- admin/
|   |   |-- departments/
|   |   |-- university/
|   |   |-- faculty/
|   |   |-- student/
|   |   |-- industry/
|   |   |-- complaints/
|   |   |-- projects/
|   |   |-- maps/
|   |   |-- notifications/
|   |   |-- profile/
|   |
|   |-- context/
|   |-- hooks/
|   |-- services/
|   |-- utils/
|   |-- App.jsx
|   |-- main.jsx
|
|-- package.json
```

## 33.1 React Context API

Use React Context for small amounts of shared client state.

Examples:

- Authenticated user.
- Authentication status.
- Current theme.
- Lightweight notification state.

Do not put the entire MongoDB dataset inside React Context.

Fetch complaint lists, project data, and other server-side information using REST APIs.

## 33.2 Routing

Use React Router for navigation.

Create separate role-based dashboard layouts.

Protected routes should check client authentication for navigation purposes.

The backend remains the final authority for permissions.

---

# PART 34 — API DESIGN

Use the base path:

`/api/v1`

## 34.1 Authentication APIs

```http
POST /api/v1/auth/register
POST /api/v1/auth/login
POST /api/v1/auth/logout
GET  /api/v1/auth/me
```

Sprint 2 adds email-verification endpoints.

## 34.2 Complaint APIs

```http
POST   /api/v1/complaints
GET    /api/v1/complaints
GET    /api/v1/complaints/:id
PATCH  /api/v1/complaints/:id
DELETE /api/v1/complaints/:id
POST   /api/v1/complaints/:id/withdraw
```

## 34.3 Government Review APIs

```http
GET  /api/v1/admin/complaints/pending
POST /api/v1/admin/complaints/:id/approve
POST /api/v1/admin/complaints/:id/reject
POST /api/v1/admin/complaints/:id/clarification
```

## 34.4 Proposal APIs

```http
GET  /api/v1/proposals
POST /api/v1/proposals
GET  /api/v1/proposals/:id
POST /api/v1/proposals/:id/revise
POST /api/v1/admin/proposals/:id/select
```

## 34.5 Project APIs

```http
GET  /api/v1/projects
GET  /api/v1/projects/:id
POST /api/v1/projects/:id/submit
POST /api/v1/projects/:id/extension-request
```

## 34.6 Community APIs

```http
GET  /api/v1/complaints/:id/comments
POST /api/v1/complaints/:id/comments
POST /api/v1/comments/:id/replies
POST /api/v1/comments/:id/like
POST /api/v1/comments/:id/report
```

These routes are proposed API contracts. The exact request and response schemas must be formalized during implementation.

All protected endpoints must enforce authentication and role authorization.

---

# PART 35 — EXPRESS VALIDATOR

Express Validator is the finalized backend validation library.

Use it to validate:

- Registration fields.
- Login credentials.
- Complaint titles and descriptions.
- Categories.
- Coordinates.
- Proposal submissions.
- Project deadlines.
- Team invitations.
- Industry collaboration requests.
- Comments.
- Ratings.
- Administrative decisions.

Uploaded files require additional MIME type, content, size, and path validation.

Mongoose schema validation should also protect database integrity.

Frontend validation improves usability but must never replace backend validation.

---

# PART 36 — AUTOMATIC DASHBOARD REFRESH

Socket.IO will not be used for the current architecture.

Instead, use polling.

## How It Works

```text
React dashboard loads
         |
         v
GET /api/v1/analytics/dashboard
         |
         v
Backend calculates statistics
         |
         v
React displays statistics
         |
         v
Wait 30 seconds
         |
         v
Fetch updated statistics
```

The dashboard updates automatically.

For efficiency, polling should stop when a component is unmounted and may pause when the page is inactive.

Individual user actions can refresh affected data immediately rather than waiting for the next polling cycle.

---

# PART 37 — APPLICATION SECURITY

## 37.1 Passwords

Store password hashes using bcrypt or another established secure password-hashing mechanism.

Never store plain-text passwords.

## 37.2 Authentication

Verify JWTs on the backend.

Reject expired or invalid tokens.

## 37.3 Authorization

Use role-based access control.

Also verify ownership and organization relationships.

For example, University Admin A must not access private administrative records belonging to University B.

## 37.4 File Security

Uploaded files must be:

- Validated.
- Stored under generated names.
- Protected from path traversal.
- Served through authorized endpoints when private.
- Backed up appropriately.

## 37.5 Request Protection

Use:

- Express Validator.
- Request body limits.
- Rate limiting.
- Security headers.
- Safe error handling.
- Restricted CORS.
- Secure environment configuration.

## 37.6 Administrative Security

The backend must prevent:

- Users assigning themselves privileged roles.
- Multiple active Government Admin accounts.
- Unauthorized complaint approval.
- Unauthorized project completion.
- Unauthorized industry approval.
- Modification of private university records.

---

# PART 38 — COMPLETE END-TO-END WORKFLOW

Consider the following example.

## Scenario: Damaged Road Near a College

### Step 1 — Citizen Reports the Problem

A verified citizen reports:

"Large pothole near college entrance."

They provide:

- Description.
- Location.
- Photographs.
- Suggested category.

The backend saves the complaint.

Status:

**Pending Review**

### Step 2 — Government Reviews

Government Admin checks the complaint.

The images and location are valid.

Admin approves it.

Status:

**Approved**

### Step 3 — Department Assignment

The system recognizes the Roads category.

It assigns the complaint to the relevant department.

### Step 4 — Department Review

The Department Officer studies the complaint.

The officer provides observations and recommendations.

### Step 5 — University Recommendation

The system identifies universities with relevant engineering expertise.

Government Admin invites selected universities to submit solutions.

### Step 6 — Universities Submit Proposals

University A proposes road-surface monitoring.

University B proposes a drainage and repair solution.

University C proposes an alternative engineering approach.

All proposals are reviewed by Government Admin.

### Step 7 — Government Selects a Proposal

Government Admin selects University B.

University B has 24 hours to confirm.

### Step 8 — Project Is Created

University B accepts.

The system creates a project record.

Government Admin sets the final deadline.

### Step 9 — Team Formation

University Admin:

- Creates the team.
- Invites students.
- Assigns a Faculty Mentor.
- Appoints a Student Team Leader.

Students confirm their invitations.

### Step 10 — Industry Support

An industry organization offers technical support.

Government Admin approves the collaboration.

### Step 11 — Project Development

Students work collectively on the solution.

There are no milestones and no individual tasks.

### Step 12 — Final Submission

The Team Leader submits photographs and a PDF report for faculty review.

### Step 13 — Faculty Approval

The Faculty Mentor reviews the work.

The mentor approves the completed submission.

### Step 14 — Government Verification

Government Admin evaluates the final evidence and verifies the solution.

### Step 15 — Complaint Resolution

The government confirms that the original civic problem has been addressed.

The complaint becomes:

**Resolved**

### Step 16 — Citizen Feedback

The citizen receives a notification.

They provide a rating and written feedback.

### Step 17 — University Performance

The completed project contributes to University B's performance history and leaderboard calculations.

---

# PART 39 — DEVELOPMENT SPRINTS

The project should be developed in manageable sprints.

The following is a proposed development sequence, not an additional set of user-approved functional decisions.

## Sprint 1 — Core Foundation

Implement:

- React frontend.
- Express backend.
- MongoDB Atlas connection.
- JWT login.
- Local Storage token handling.
- Basic registration.
- Role-based authorization.
- Feature-based backend structure.
- React Context API.
- Tailwind CSS + Bootstrap.
- Local file storage.
- Basic role dashboards.
- Complaint submission.
- Complaint review.
- Local image viewing.
- Core API validation.
- In-app notification foundation.
- Automatic statistics refresh.

Email OTP is intentionally deferred.

For this sprint, any authentication flow that bypasses production email verification must be treated as a development-stage implementation, not production-ready identity verification.

## Sprint 2 — Verification and Identity Security

Implement:

- Actual email OTP delivery.
- Verified account status.
- Citizen 24-hour cooldown.
- Privileged-role verification workflow.
- Email change verification.
- Password recovery through OTP.
- Session invalidation on password reset.
- Email notifications.

## Sprint 3 — Government and University Collaboration

Implement:

- Department routing.
- Department Officer functionality.
- University verification.
- University recommendations.
- University invitations.
- Proposal submissions.
- Proposal revisions.
- Government proposal selection.
- University confirmation.

## Sprint 4 — Projects and Teams

Implement:

- Project creation.
- Team creation.
- Student invitations.
- Faculty assignment.
- Team Leader assignment.
- Overall project deadlines.
- Deadline extensions.
- Final submissions.
- Faculty review.
- Government verification.
- Cancellation and reassignment.

## Sprint 5 — Industry and Community

Implement:

- Industry registration and verification.
- Collaboration requests.
- Industry invitations.
- Funding pledges.
- Comments and replies.
- Likes and upvotes.
- Bookmarks.
- Complaint sharing.
- Comment moderation.

## Sprint 6 — Maps, Analytics and Finalization

Implement:

- Complaint map.
- Density heatmap.
- Advanced filtering.
- University leaderboard.
- University performance calculation.
- User activity history.
- Final security testing.
- End-to-end testing.
- Deployment.
- Final documentation.

---

# PART 40 — CRITICAL REQUIREMENT CONFLICTS AND RESOLUTIONS

## 40.1 Email Verification

**Final product:** Email verification is mandatory.

**Current sprint:** Email verification postponed.

Resolution:

Implement basic development-stage authentication now. Introduce mandatory verification in Sprint 2 before claiming production compliance.

## 40.2 Real-Time Statistics

**Earlier requirement:** Statistics update automatically.

**Latest technical decision:** Poll every 30 seconds.

Resolution:

Use 30-second polling rather than WebSockets.

The user experience remains automatically updated, though not instantaneous.

## 40.3 Cloud Services

**Latest technical decision:** Do not use cloud file storage.

**Database decision:** Use MongoDB Atlas.

Resolution:

MongoDB Atlas stores structured application data.

The backend server stores files.

These are separate storage responsibilities.

## 40.4 Government Admin Registration

**Earlier requirement:** Users can request Government Admin registration.

**Later requirement:** Exactly one permanent Government Admin.

Resolution:

Preserve the ability to record a request without allowing another account to acquire the active Government Admin role.

Bootstrap the first Government Admin securely.

## 40.5 Project Milestones

Older concepts included milestones.

The final decision explicitly removed all milestones.

Resolution:

No milestone functionality exists anywhere in the final application.

## 40.6 Public Complaint Visibility

Approved complaints are publicly discoverable.

However, full complaint information requires verified login.

Resolution:

Provide a restricted public summary and a detailed authorized view.

---

# PART 41 — IMPLEMENTATION DETAILS NOT YET FINALIZED

The 144 decisions define the project's scope and major technical choices.

Some lower-level engineering parameters have not been explicitly selected.

These include:

- Exact JWT expiration and refresh policy.
- Exact email OTP expiry and retry limits.
- Exact maximum upload sizes.
- Exact university performance scoring formula.
- Final complaint category taxonomy.
- Precise university expertise-matching algorithm.
- Exact duplicate-detection thresholds.
- Final UI colors and component styling.
- Exact deployment provider.
- Database backup schedule.
- Final notification retry policy.
- Exact production domain and infrastructure settings.

Codex may propose sensible defaults for these items, but it should document them clearly instead of treating them as decisions already finalized by the user.

---

# PART 42 — CODING INSTRUCTIONS FOR CODEX

Codex must follow these rules throughout development.

1. Treat this specification as the authoritative requirements baseline.
2. Use the MERN stack.
3. Use MongoDB Atlas.
4. Use REST APIs.
5. Use JWT authentication with the selected Local Storage approach and appropriate security safeguards.
6. Store images and PDFs on the backend filesystem.
7. Use persistent local-server storage.
8. Use Tailwind CSS and Bootstrap.
9. Use React Context API.
10. Use Express Validator.
11. Use feature-based backend architecture.
12. Refresh dashboard statistics every 30 seconds.
13. Postpone email OTP delivery to Sprint 2.
14. Do not implement milestone management.
15. Do not implement individual student tasks.
16. Do not implement student-team chat.
17. Do not create multiple active Government Admin accounts.
18. Do not introduce a payment gateway.
19. Do not automatically select university proposals.
20. Do not automatically resolve complaints.
21. Do not allow unauthorized access to files.
22. Implement working backend integration for interactive features.
23. Preserve important audit history.
24. Use appropriate MongoDB indexes.
25. Test authorization and business rules.
26. Avoid hardcoded dashboard statistics.
27. Do not use fake data as real application data.
28. Do not mark unfinished features as completed.
29. Implement and verify features incrementally.
30. Document deviations and unresolved technical details.

---

# PART 43 — DEFINITION OF PROJECT COMPLETION

CivicConnect is complete when the application supports the required workflows with working frontend, backend, database, and security enforcement.

The main acceptance journey is:

**Citizen Registration → Complaint Submission → Government Review → Department Assignment → University Invitations → Proposal Submission → Winning Proposal Selection → University Confirmation → Team Creation → Project Development → Final Submission → Faculty Approval → Government Verification → Complaint Resolution → Citizen Feedback**

Additional acceptance requirements include:

- Correct role permissions.
- Proper complaint visibility.
- Reliable file storage.
- Successful database persistence.
- Functional search and filters.
- Functional community interactions.
- Accurate project history.
- University performance records.
- Administrative auditability.
- Appropriate account security.
- Responsive website layouts.
- Working light and dark modes.
- Automated and end-to-end test coverage.

The application must remain functional after page refreshes and backend restarts.

A frontend screen displaying static information is not sufficient evidence that the related feature is complete.

---

# FINAL PROJECT SUMMARY

CivicConnect is a MERN-stack civic problem-solving website that connects citizens, government authorities, universities, students, faculty mentors, and industry partners.

Citizens report real-world problems through verified accounts.

Government Admin reviews and approves complaints.

Approved complaints are assigned to government departments and may be offered to universities as engineering challenges.

Universities submit competing solution proposals.

Government Admin selects the winning proposal.

The selected university forms a student team under faculty supervision.

Industry organizations may provide approved support.

Students complete the project and submit final evidence.

Faculty Mentor approves the completed work before it reaches Government Admin.

Government Admin verifies the outcome and determines whether the original civic problem is resolved.

Citizens track progress, interact with approved complaints, and provide feedback.

The system maintains project history, accountability records, and university performance information.

## Final Technology Summary

**Frontend:** React + Vite + Tailwind CSS + Bootstrap

**Backend:** Node.js + Express.js

**Database:** MongoDB Atlas

**Authentication:** JWT + Local Storage

**API:** REST

**Validation:** Express Validator

**Shared State:** React Context API

**Architecture:** Feature-Based Modular Monolith

**File Storage:** Local Backend Filesystem

**Statistics:** REST API Polling Every 30 Seconds

**Maps:** Leaflet + OpenStreetMap

**Email Verification:** Sprint 2

**Platform:** Responsive Web Application

## Final Product Principle

CivicConnect should be a secure, reliable, understandable, and functional platform.

Its purpose is not simply to collect complaints, but to connect identified societal problems with people and institutions capable of developing practical solutions.

**This specification is the consolidated baseline for developing CivicConnect.**