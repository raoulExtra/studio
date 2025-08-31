# Project TODO List

This file tracks the features and fixes for the application.

## Features

- [ ] **Dynamic AI Tool Creation UI**:
    - [ ] Create a UI to define function signatures (name, arguments, description) in a structured format (like JSON).
    - [ ] The UI should also accept the function's logic as a snippet of **Java code**.
    - [ ] Display these function definitions in a table.
    - [ ] Implement edit functionality for the defined functions.
    - [ ] When a function is saved, store its definition (signature + Java code) in a new file, e.g., `java/src/functions/MyFunction.java`.
    - [ ] Create a single, master tool (e.g., `executeJavaFunction`) that can compile and run these Java files on demand, passing arguments and returning the output. This provides a secure and fast execution environment.

## Completed Tasks
- [x] Enforce high-level to low-level link direction in API.
- [x] Improve AI seeding to understand and respect term hierarchy.
- [x] Improve AI seeding to use semantic distance for the `distance` value.
- [x] Add graph visualization for links.
- [x] Remove delete confirmations and toasts for links.
- [x] Refine normalization to only capitalize special names and acronyms.
- [x] Apply normalization to initial database seed data.
- [x] Refresh link list automatically after normalization.
- [x] Fix module import error for `zodResolver`.
