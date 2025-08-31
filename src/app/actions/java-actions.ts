
'use server';

import { exec } from 'child_process';
import { promisify } from 'util';
import path from 'path';
import fs from 'fs/promises';

const execAsync = promisify(exec);

/**
 * Checks if the source file needs recompilation based on modification times.
 * @param sourcePath Path to the .java file.
 * @param classPath Path to the .class file.
 * @returns True if recompilation is needed, false otherwise.
 */
async function needsRecompilation(sourcePath: string, classPath: string): Promise<boolean> {
    try {
        const sourceStats = await fs.stat(sourcePath);
        const classStats = await fs.stat(classPath);
        return sourceStats.mtime > classStats.mtime;
    } catch (error: any) {
        // If the class file doesn't exist, we definitely need to compile.
        if (error.code === 'ENOENT') {
            return true;
        }
        // For other errors, re-throw them.
        throw error;
    }
}


/**
 * Executes a Java function by compiling and running it.
 * Skips recompilation if the source code has not changed.
 * This function currently doesn't handle the OO execution logic, which is the next step.
 *
 * @param className The fully qualified name of the class to execute (e.g., 'functions.NumAdd').
 * @param args The arguments to pass to the function's execute method.
 * @returns The output from the Java function's stdout.
 */
export async function executeJavaFunction(className: string, args: string[]): Promise<{ stdout: string; stderr: string }> {
    // Basic sanitization to prevent command injection.
    if (!/^[a-zA-Z0-9_.]+$/.test(className)) {
        throw new Error('Invalid className format.');
    }

    const javaDir = path.join(process.cwd(), 'java');
    const classPathName = className.replace(/\./g, '/');
    const sourceFilePath = path.join(javaDir, 'src', `${classPathName}.java`);
    const classFilePath = path.join(javaDir, 'src', `${classPathName}.class`);
    const classFileDir = path.join(javaDir, 'src');

    try {
        // Step 1: Conditionally compile the Java file.
        const recompile = await needsRecompilation(sourceFilePath, classFilePath);
        if (recompile) {
            console.log(`Compiling ${className}...`);
            const compileCommand = `javac -cp src -d ${classFileDir} ${sourceFilePath}`;
            const { stderr: compileStderr } = await execAsync(compileCommand, { cwd: javaDir });
            if (compileStderr) {
                console.warn(`Compilation warnings for ${className}: ${compileStderr}`);
            }
        } else {
             console.log(`Skipping compilation for ${className}, .class file is up to date.`);
        }


        // Step 2: Run the compiled Java code.
        // This is a placeholder for a more advanced runner. We will implement this next.
        const runCommand = `java -cp src ${className} ${args.map(arg => `"${arg.replace(/"/g, '\\"')}"`).join(' ')}`;
        const { stdout, stderr } = await execAsync(runCommand, { cwd: javaDir });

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
