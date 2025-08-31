package functions;

public class Add implements Executable {
    /**
     * Concatenates two string arguments.
     *
     * @param args An array of strings. Expects exactly two arguments.
     * @return The concatenated string, or an error message if the input is invalid.
     */
    @Override
    public String execute(String[] args) {
        if (args == null || args.length != 2) {
            return "Error: Please provide exactly two string arguments for concatenation.";
        }
        // Concatenate the two string arguments.
        return args[0] + args[1];
    }
}
