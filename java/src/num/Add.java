package num;

import functions.Executable;

public class Add implements Executable {
    /**
     * Adds two numbers.
     *
     * @param args An array of strings. Expects two arguments that can be parsed as numbers.
     * @return The sum of the two numbers.
     */
    @Override
    public String execute(String[] args) {
        if (args == null || args.length != 2) {
            return "Error: Please provide exactly two numeric arguments.";
        }

        try {
            double num1 = Double.parseDouble(args[0]);
            double num2 = Double.parseDouble(args[1]);
            double result = num1 + num2;

            // Return result as a string, handling integers cleanly
            if (result == (long) result) {
                return String.format("%d", (long) result);
            } else {
                return String.format("%s", result);
            }
        } catch (NumberFormatException e) {
            return "Error: Both arguments must be valid numbers.";
        }
    }
}
