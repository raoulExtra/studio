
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
    private static final String DB_URL = "jdbc:sqlite:journey.sqlite";

    public static List<Link> getAllLinks() {
        List<Link> links = new ArrayList<>();
        try (Connection conn = DriverManager.getConnection(DB_URL);
             Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery("SELECT id, src, target, degree_direction, distance FROM link_en")) {

            while (rs.next()) {
                int id = rs.getInt("id");
                String src = rs.getString("src");
                String target = rs.getString("target");
                int degree = rs.getInt("degree_direction");
                double distance = rs.getDouble("distance");
                links.add(new Link(id, src, target, degree, distance));
            }
        } catch (SQLException e) {
            e.printStackTrace();
        }
        return links;
    }

    public static class Link {
        private int id;
        private String src;
        private String target;
        private int degree;
        private double distance;

        public Link(int id, String src, String target, int degree, double distance) {
            this.id = id;
            this.src = src;
            this.target = target;
            this.degree = degree;
            this.distance = distance;
        }
        
        @Override
        public String toString() {
            return String.format("Link [id=%d, src=%s, target=%s, degree=%d, distance=%.2f]", id, src, target, degree, distance);
        }
    }

    public static void main(String[] args) {
        System.out.println("Reading links from database:");
        List<Link> links = getAllLinks();
        if (links.isEmpty()) {
            System.out.println("No links found.");
        } else {
            for (Link link : links) {
                System.out.println(link);
            }
        }
    }
}
