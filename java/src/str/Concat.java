package str;

import functions.Executable;

public class Concat implements Executable {
    /**
     * Concatenates two strings.
     *
     * @param args An array of strings. Expects exactly two arguments.
     * @return The concatenated string.
     */
    @Override
    public String execute(String[] args) {
        if (args == null || args.length != 2) {
            return "Error: Please provide exactly two string arguments.";
        }
        return args[0] + args[1];
    }
}
