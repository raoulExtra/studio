# Java Execution Environment TODO

This file outlines the steps to create a secure environment for compiling and executing user-defined, object-oriented Java functions from the Next.js application.

## Core Tasks

- [ ] **Create an Executor Service**:
    - [ ] Create a new server action (e.g., in `src/app/actions/java-actions.ts`).
    - [ ] This action will be named `executeJavaFunction(className, args)`.
    - [ ] It will use Node.js's `child_process` module (`exec` or `spawn`) to run shell commands.

- [ ] **Define a Standard Java Interface**:
    - [ ] Create a standard interface, for example, `java/src/functions/Executable.java`.
    - [ ] This interface will define a single method that all tool classes must implement, such as `public String execute(String[] args);`. This ensures that our executor knows how to run any compliant tool.

- [ ] **Implement Compilation and Execution Logic**:
    - [ ] The action will first construct the path to the Java source file (e.g., `java/src/functions/${className}.java`).
    - [ ] It will execute `javac` to compile the source file into a `.class` file.
    - [ ] If compilation is successful, it will execute the `java` command. Instead of just running a `main` method, it will need to load the class, instantiate it, and call the `execute` method defined in the `Executable` interface. This might require a small Java "runner" class that can do this dynamically.
    - [ ] It must capture `stdout` from the Java process to get the return value.
    - [ ] It must also capture `stderr` to handle any runtime errors.

- [ ] **Create a Test Function**:
    - [ ] To prove the concept, create a simple test file: `java/src/functions/Add.java`.
    - [ ] This `Add.java` class will implement the `Executable` interface.
    - [ ] Its `execute` method will take two numbers from the `args` array, add them, and return the result as a string. This tests the full compile-and-run pipeline with the new OO approach.

- [ ] **Handle Security & Cleanup**:
    - [ ] Ensure that `className` is sanitized to prevent directory traversal attacks.
    - [ ] Consider deleting the `.class` file after execution to keep the directory clean.
