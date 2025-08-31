package functions;

public class Add implements Executable {
    /**
     * Adds two numbers or concatenates two strings.
     *
     * @param args An array of strings. Expects exactly two arguments.
     * @return The sum if the arguments are numeric, or the concatenated string otherwise.
     */
    @Override
    public String execute(String[] args) {
        if (args == null || args.length != 2) {
            return "Error: Please provide exactly two arguments.";
        }

        try {
            // Try to parse arguments as doubles for numeric addition
            double num1 = Double.parseDouble(args[0]);
            double num2 = Double.parseDouble(args[1]);
            // Perform addition
            double result = num1 + num2;
            // Return result as a string, handling integers cleanly
            if (result == (long) result) {
                return String.format("%d", (long) result);
            } else {
                return String.format("%s", result);
            }
        } catch (NumberFormatException e) {
            // If parsing fails, treat them as strings and concatenate
            return args[0] + args[1];
        }
    }
}
