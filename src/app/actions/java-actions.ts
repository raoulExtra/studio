
'use server';

import { exec } from 'child_process';
import { promisify } from 'util';
import path from 'path';

const execAsync = promisify(exec);

/**
 * Executes a Java function by compiling and running it.
 * NOTE: This is a simplified test implementation. It lacks proper security and error handling.
 *
 * @param className The fully qualified name of the class to execute (e.g., 'functions.Add').
 * @param args The arguments to pass to the function's execute method.
 * @returns The output from the Java function's stdout.
 */
export async function executeJavaFunction(className: string, args: string[]): Promise<{ stdout: string; stderr: string }> {
    // Basic sanitization to prevent command injection. A real implementation needs more robust security.
    if (!/^[a-zA-Z0-9_.]+$/.test(className)) {
        throw new Error('Invalid className format.');
    }

    const javaDir = path.join(process.cwd(), 'java');
    const sourceFilePath = path.join(javaDir, 'src', `${className.replace(/\./g, '/')}.java`);
    const classFileDir = path.join(javaDir, 'src');

    try {
        // Step 1: Compile the Java file.
        // We run this from the 'java' directory.
        const compileCommand = `javac -d ${classFileDir} ${sourceFilePath}`;
        const { stderr: compileStderr } = await execAsync(compileCommand, { cwd: javaDir });
        if (compileStderr) {
            console.warn(`Compilation warnings for ${className}: ${compileStderr}`);
        }

        // Step 2: Run the compiled Java code.
        // We use the fully qualified class name and pass arguments.
        // This is a placeholder for a more advanced runner.
        const runCommand = `java ${className} ${args.join(' ')}`;
        const { stdout, stderr } = await execAsync(runCommand, { cwd: path.join(javaDir, 'src') });

        if (stderr) {
             console.error(`Execution error for ${className}: ${stderr}`);
             return { stdout: '', stderr: stderr.trim() };
        }

        return { stdout: stdout.trim(), stderr: '' };

    } catch (error: any) {
        console.error(`Failed to execute Java function ${className}:`, error);
        return { stdout: '', stderr: error.stderr || error.message };
    }
}
