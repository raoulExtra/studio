package r;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.List;

public class DatabaseReader {

    // Update with the correct path to your database file if needed
    private static final String DB_URL = "jdbc:sqlite:snippets.db";

    public static List<Snippet> getAllSnippets() {
        List<Snippet> snippets = new ArrayList<>();
        try (Connection conn = DriverManager.getConnection(DB_URL);
             Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery("SELECT id, content FROM snippet")) {

            while (rs.next()) {
                int id = rs.getInt("id");
                String content = rs.getString("content");
                snippets.add(new Snippet(id, content));
            }
        } catch (SQLException e) {
            e.printStackTrace();
        }
        return snippets;
    }

    // Simple class to represent a snippet
    public static class Snippet {
        private int id;
        private String content;

        public Snippet(int id, String content) {
            this.id = id;
            this.content = content;
        }

        public int getId() {
            return id;
        }

        public String getContent() {
            return content;
        }

        @Override
        public String toString() {
            return "Snippet [id=" + id + ", content=" + content + "]";
        }
    }

    public static void main(String[] args) {
        System.out.println("Reading snippets from database:");
        List<Snippet> snippets = getAllSnippets();
        if (snippets.isEmpty()) {
            System.out.println("No snippets found.");
        } else {
            for (Snippet snippet : snippets) {
                System.out.println(snippet);
            }
        }
    }
}