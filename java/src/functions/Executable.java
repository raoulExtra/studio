package functions;

/**
 * Defines a standard interface for all dynamically executable Java tools.
 * A class implementing this interface can be compiled and run by the executor service.
 */
public interface Executable {
    /**
     * Executes the core logic of the tool.
     *
     * @param args An array of string arguments passed from the caller.
     * @return A string representing the output of the tool.
     */
    String execute(String[] args);
}
