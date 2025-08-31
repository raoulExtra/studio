# Java Execution Environment TODO

This file outlines the steps to create a secure environment for compiling and executing user-defined Java functions from the Next.js application.

## Core Tasks

- [ ] **Create an Executor Service**:
    - [ ] Create a new server action (e.g., in `src/app/actions/java-actions.ts`).
    - [ ] This action will be named `executeJavaFunction(functionName, args)`.
    - [ ] It will use Node.js's `child_process` module (`exec` or `spawn`) to run shell commands.

- [ ] **Implement Compilation and Execution Logic**:
    - [ ] The action will first construct the path to the Java source file (e.g., `java/src/functions/${functionName}.java`).
    - [ ] It will then execute `javac` to compile the source file into a `.class` file.
    - [ ] If compilation is successful, it will execute `java` to run the compiled class, passing the `args` as command-line arguments.
    - [ ] It must capture `stdout` from the Java process to get the return value.
    - [ ] It must also capture `stderr` to handle any runtime errors.

- [ ] **Create a Test Function**:
    - [ ] To prove the concept, create a simple test file: `java/src/functions/Add.java`.
    - [ ] This `Add.java` function will take two numbers as command-line arguments, add them together, and print the result to `System.out.println`. This allows us to test the full compile-and-run pipeline.

- [ ] **Handle Security & Cleanup**:
    - [ ] Ensure that `functionName` is sanitized to prevent directory traversal attacks.
    - [ ] Consider deleting the `.class` file after execution to keep the directory clean.