
# Project TODO List

This file tracks the features and fixes for the application.

## Features

- [x] **Dynamic AI Tool Creation UI**:
    - [x] Create a UI to define function signatures (name, arguments, description) in a structured format (like JSON).
    - [x] The UI should also accept the function's logic as a snippet of **Java code**.
    - [x] Display these function definitions in a table.
    - [x] Implement edit functionality for the defined functions.
    - [x] When a function is saved, store its definition (signature + Java code) in a new file, e.g., `java/src/functions/MyFunction.java`. The `functions` part of the path defines the Java package.
    - [ ] Integrate the UI with the `executeJavaFunction` action to run the defined tools. (Depends on `cre_java_env.md`)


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
