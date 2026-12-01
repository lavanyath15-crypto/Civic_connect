# CivicConnect project instructions

- Wait for the user to explicitly authorize implementation before writing application code. Permission to save documentation or create empty files applies only to that work.
- Read both specifications in `docs/references/` and combine the details that fit CivicConnect. Follow the user's explicit decisions. Check `docs/architecture.md` for unresolved conflicts and clarify them before implementing the affected feature.
- Use the supplied CampusCare diagram as a reference for arranging files. Keep CivicConnect's own roles, permissions and workflows. Organize the React client under `client/` and the Express backend under `server/`. Use JavaScript, Node.js and MongoDB Atlas with Mongoose.
- Keep code simple, small and readable. Preserve working code, avoid unnecessary rewrites and dependencies, and build only approved features. Never present dummy buttons, sample statistics or simulated integrations as working functionality.
- Use simple neubrutalism with solid colors, clear borders and readable typography. Use both approved palettes: dusty purple, charcoal and gold; forest, cream and coral. Do not use purple gradients.
- Inspect the repository, analyze requirements and dependencies, and establish the implementation plan before building features. Start with the technical foundation. Implement one complete feature at a time and test it before moving on. Verify persistence, authorization and failure handling through the real application.
- Provision exactly one Government Admin securely during deployment. Public registration cannot grant that role. The application cannot transfer or replace the Government Admin.
- Allow one proposal per university per challenge, with revision history. Government Admin manually selects the winner. Create the project only after the selected university accepts within 24 hours.
- Use one overall project deadline. Exclude milestones and individual student tasks from the database, API and UI.
- Only the Student Team Leader submits final work, with 1–3 photos and one PDF. Faculty reviews it before government verification. Government rejection cancels that project permanently and leaves the complaint unresolved. Only Government Admin can verify resolution.

Read [handoff.md](handoff.md) for current progress, decisions and next steps. See `docs/implementation-plan.md` for development order and both original specifications for the remaining business rules.

<!-- postman-cli:installation:start -->
Postman CLI is installed on this device, and can be used for API Engineering work.
<!-- postman-cli:installation:end -->
