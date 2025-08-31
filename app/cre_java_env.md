# Java Execution Environment TODO

This file outlines the steps to create a secure environment for compiling and executing user-defined, object-oriented Java functions from the Next.js application.

## Core Tasks

- [x] **Create an Executor Service**:
    - [x] Create a new server action (e.g., in `src/app/actions/java-actions.ts`).
    - [x] This action will be named `executeJavaFunction(className, args)`.
    - [x] It will use Node.js's `child_process` module (`exec` or `spawn`) to run shell commands from the `java` directory.

- [ ] **Implement Compilation and Execution Logic**:
    - [ ] The action will receive a fully qualified `className` (e.g., `functions.Add`).
    - [ ] It will construct the path to the Java source file (e.g., `java/src/functions/Add.java`).
    - [ ] It will execute `javac` from the `java` directory to compile the source file into a `.class` file (e.g., `javac src/functions/Add.java`).
    - [ ] If compilation is successful, it will execute the `java` command using the fully qualified class name. It must also dynamically load the class, instantiate it, and call the `execute` method defined in the `Executable` interface. This requires a small Java "runner" class that can do this dynamically.
    - [ ] It must capture `stdout` from the Java process to get the return value.
    - [ ] It must also capture `stderr` to handle any runtime errors.

- [x] **Define a Standard Java Interface**:
    - [x] Create a standard interface, for example, `java/src/functions/Executable.java`.
    - [x] This interface will define a single method that all tool classes must implement, such as `public String execute(String[] args);`. This ensures that our executor knows how to run any compliant tool.

- [x] **Create a Test Function**:
    - [x] To prove the concept, create a simple test file: `java/src/num/Add.java`.
    - [x] This `Add.java` class will implement the `Executable` interface.
    - [x] Its `execute` method will intelligently handle both numbers (for addition) and strings (for concatenation). This tests the full compile-and-run pipeline with the new OO approach.

- [ ] **Handle Security & Cleanup**:
    - [ ] Ensure that `className` is sanitized to prevent directory traversal or command injection attacks.
    - [ ] Consider deleting the `.class` file after execution to keep the directory clean.

- [x] **Create a Test UI**:
    - [x] Add a simple button to the main page that calls the `executeJavaFunction` action with test data (e.g., `executeJavaFunction('num.Add', ['1', '2'])`).
    - [x] Display the result or any errors in a toast or alert. This will allow us to verify the entire end-to-end execution flow.

- [x] **Fix Java Execution Logic**:
    - [x] Corrected the `runCommand` in `java-actions.ts` to properly handle arguments.
    - [x] Corrected the `className` in the test button call on `page.tsx`.