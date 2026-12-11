const Supplier = require("../models/supplier.model.js");
const { body, validationResult } = require("express-validator");

// Success messages shown after a redirect (?msg=added etc.)
const MESSAGES = {
    added: "Student added.",
    updated: "Student details saved.",
    deleted: "Student deleted."
};

// CHANGE: one set of validation rules for add and update.
// - email is now validated (the original code never checked it)
// - .escape() removed: Mustache already HTML-escapes everything it prints,
//   so escaping on input as well stored "&#x27;" in the database and showed it on screen.
const studentRules = [
    body("name", "Enter the student's name (up to 255 characters)").trim().isLength({ min: 1, max: 255 }),
    body("email", "Enter a valid email address, e.g. name@example.com").trim().isEmail().isLength({ max: 255 }),
    body("address", "Enter the student's address").trim().isLength({ min: 1, max: 255 }),
    body("city", "Enter the city").trim().isLength({ min: 1, max: 255 }),
    body("state", "Enter the state").trim().isLength({ min: 1, max: 255 }),
    body("phone", "Enter a valid mobile number, e.g. 0123456789 or +60123456789").trim().isMobilePhone()
];

// { name: "message", email: "message" } so each error shows under its own field
const toFieldErrors = errors =>
    Object.fromEntries(errors.array().map(e => [e.param || e.path, e.msg]));

const serverError = (res, message) => res.status(500).render("500", { message });

// Dashboard (home page)
exports.home = (req, res) => {
    Supplier.stats((err, stats) => {
        if (err) return serverError(res, "There was a problem loading the dashboard.");
        res.render("home", { pageTitle: "Dashboard", stats });
    });
};

exports.create = [
    ...studentRules,
    (req, res) => {
        const errors = validationResult(req);
        const supplier = new Supplier(req.body);
        if (!errors.isEmpty()) {
            return res.status(400).render("supplier-add", {
                pageTitle: "Add a student", supplier, hasErrors: true, fieldErrors: toFieldErrors(errors)
            });
        }
        Supplier.create(supplier, err => {
            if (err) return serverError(res, "The student could not be added.");
            res.redirect("/students?msg=added");
        });
    }
];

// List all students, or only the ones that match ?q=  (NEW: search)
exports.findAll = (req, res) => {
    const q = (req.query.q || "").trim().slice(0, 100);
    const done = (err, data) => {
        if (err) return serverError(res, "There was a problem retrieving the list of students.");
        res.render("supplier-list-all", {
            pageTitle: "Students",
            students: data,
            hasStudents: data.length > 0,
            count: data.length,
            q,
            msg: MESSAGES[req.query.msg]
        });
    };
    if (q) Supplier.search(q, done);
    else Supplier.getAll(done);
};

exports.findOne = (req, res) => {
    Supplier.findById(req.params.id, (err, data) => {
        if (err) {
            if (err.kind === "not_found") return res.status(404).render("404", {});
            return serverError(res, "There was a problem loading this student.");
        }
        res.render("supplier-update", { pageTitle: "Edit student", supplier: data });
    });
};

exports.update = [
    ...studentRules,
    (req, res) => {
        const errors = validationResult(req);
        const supplier = new Supplier(req.body);
        if (!errors.isEmpty()) {
            return res.status(400).render("supplier-update", {
                pageTitle: "Edit student", supplier, hasErrors: true, fieldErrors: toFieldErrors(errors)
            });
        }
        Supplier.updateById(req.body.id, supplier, err => {
            if (err) {
                if (err.kind === "not_found") return res.status(404).render("404", {});
                return serverError(res, "The student's details could not be saved.");
            }
            res.redirect("/students?msg=updated");
        });
    }
];

exports.remove = (req, res) => {
    Supplier.delete(req.params.id, err => {
        if (err) {
            if (err.kind === "not_found") return res.status(404).render("404", {});
            return serverError(res, "The student could not be deleted.");
        }
        res.redirect("/students?msg=deleted");
    });
};

exports.removeAll = (req, res) => {
    Supplier.removeAll(err => {
        if (err) return serverError(res, "Some error occurred while removing all students.");
        res.send({ message: "All students were deleted successfully!" });
    });
};
