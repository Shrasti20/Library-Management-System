const express = require("express");
const mysql = require("mysql2");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json());

const db = mysql.createConnection({
    host: "localhost",
    user: "root",
    password: "",
    database: "library_db"
});

db.connect(err => {
    if (err) {
        console.log(err);
    } else {
        console.log("Connected to MySQL");
    }
});

// API
app.get("/books", (req, res) => {
    db.query("SELECT * FROM books", (err, result) => {
        if (err) {
            res.send(err);
        } else {
            res.json(result);
        }
    });
});

app.listen(5000, () => {
    console.log("Server running on port 5000");
});

// Add new book
app.post("/add-book", (req, res) => {
    const { title, author, quantity } = req.body;

    // 🔍 Check if book already exists
    const checkQuery = "SELECT * FROM books WHERE title = ? AND author = ?";

    db.query(checkQuery, [title, author], (err, result) => {
        if (err) return res.send(err);

        if (result.length > 0) {
            // ❌ Book already exists
            return res.json({ message: "This book is already in the stack", success: false });
        }

        // ✅ Insert new book
        const insertQuery = `
            INSERT INTO books (title, author, quantity, available_quantity)
            VALUES (?, ?, ?, ?)
        `;

        db.query(insertQuery, [title, author, quantity, quantity], (err, result) => {
            if (err) return res.send(err);

            res.json({ message: "Book added successfully", success: true });
        });
    });
});


// Issue book
app.post("/issue-book", (req, res) => {
    const { student_name, book_id } = req.body;

    // Check availability
    db.query("SELECT available_quantity FROM books WHERE book_id = ?", [book_id], (err, result) => {
        if (err) return res.send(err);

        if (result.length === 0) {
            return res.send("Book not found");
        }

        if (result[0].available_quantity <= 0) {
            return res.send("Book not available");
        }

        // Issue book
        const issueDate = new Date();
        const returnDate = new Date();
        returnDate.setDate(issueDate.getDate() + 7);

        db.query(
            "INSERT INTO issues (student_name, book_id, issue_date, return_date) VALUES (?, ?, ?, ?)",
            [student_name, book_id, issueDate, returnDate],
            (err) => {
                if (err) return res.send(err);

                // Reduce available quantity
                db.query(
                    "UPDATE books SET available_quantity = available_quantity - 1 WHERE book_id = ?",
                    [book_id]
                );

                res.send("Book issued successfully");
            }
        );
    });
});

// Return book
app.post("/return-book", (req, res) => {
    const { issue_id } = req.body;

    // Get issue details
    db.query("SELECT * FROM issues WHERE issue_id = ?", [issue_id], (err, result) => {
        if (err) return res.send(err);

        if (result.length === 0) {
            return res.send("Invalid issue ID");
        }

        const issue = result[0];
        const today = new Date();
        const returnDate = new Date(issue.return_date);

        let fine = 0;

        // Calculate fine (₹10 per day late)
        if (today > returnDate) {
            const diffTime = today - returnDate;
            const daysLate = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
            fine = daysLate * 10;
        }

        // Update issue record
        db.query(
            "UPDATE issues SET fine = ? WHERE issue_id = ?",
            [fine, issue_id],
            (err) => {
                if (err) return res.send(err);

                // Increase book quantity
                db.query(
                    "UPDATE books SET available_quantity = available_quantity + 1 WHERE book_id = ?",
                    [issue.book_id]
                );

                res.send(`Book returned. Fine: ₹${fine}`);
            }
        );
    });
});

// Dashboard stats
app.get("/stats", (req, res) => {
    const stats = {};

    db.query("SELECT COUNT(*) AS totalBooks FROM books", (err, result) => {
        if (err) return res.send(err);
        stats.totalBooks = result[0].totalBooks;

        db.query("SELECT SUM(quantity) AS totalQuantity FROM books", (err, result) => {
            if (err) return res.send(err);
            stats.totalQuantity = result[0].totalQuantity || 0;

            db.query("SELECT SUM(available_quantity) AS availableBooks FROM books", (err, result) => {
                if (err) return res.send(err);
                stats.availableBooks = result[0].availableBooks || 0;

                db.query("SELECT COUNT(*) AS issuedBooks FROM issues", (err, result) => {
                    if (err) return res.send(err);
                    stats.issuedBooks = result[0].issuedBooks;

                    db.query("SELECT SUM(fine) AS totalFine FROM issues", (err, result) => {
                        if (err) return res.send(err);
                        stats.totalFine = result[0].totalFine || 0;

                        res.json(stats); // ✅ FINAL RESPONSE
                    });
                });
            });
        });
    });
});

// Get all issues
app.get("/issues", (req, res) => {
    db.query("SELECT * FROM issues", (err, result) => {
        if (err) res.send(err);
        else res.json(result);
    });
});


