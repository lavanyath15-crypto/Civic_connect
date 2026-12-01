# Implementation order

1. Confirm the foundation choices in [the project guide](architecture.md). Configure client, API, Atlas, file storage in Atlas, environment examples and test infrastructure. Keep credentials on the server.
2. Deliver the first user journey: registration for every public role, login, current session, logout and password change. Verify persistence, expiry, revocation and access restrictions. Add sole-admin provisioning. There is no email or phone verification and no forgot-password flow.
3. Add citizen reporting, evidence, location, anonymity and pre-approval management. There is no submission cooldown.
4. Add government review, resubmission, overdue alerts, priority and duplicate grouping. Then add department routing and officer observations.
5. Add university invitations, proposals, revisions, manual selection and timed acceptance. Verify that competing or retried requests cannot create duplicate assignments.
6. Add teams, invitations, membership limits, leader and mentor assignment, overall deadlines and extensions.
7. Add final evidence, faculty review, government verification, cancellation, reassignment, resolution, feedback and reopening.
8. Add approved industry support and funding records. Complete community interactions, profiles, account management, moderation, maps, analytics and public rankings. Add notifications and audit events alongside the workflows that generate them.
9. Exercise the full damaged-road scenario from report to feedback. Check authorization, privacy, responsive layouts, deployment configuration and persistence after restart.

Complete one feature at a time. Exercise its real UI and API, verify MongoDB writes and permissions, test failures and boundary conditions, and record actual results before proceeding. The original specifications contain the detailed acceptance cases. Foundation checks are recorded in handoff.md.

