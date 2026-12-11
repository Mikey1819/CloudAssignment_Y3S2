const mysql = require("mysql2");
const dbConfig = require("../config/config");

// constructor
const Supplier = function (supplier) {
    this.id = supplier.id;
    this.name = supplier.name;
    this.address = supplier.address;
    this.city = supplier.city;
    this.state = supplier.state;
    this.email = supplier.email;
    this.phone = supplier.phone;
};

// CHANGE: one shared connection pool instead of a new connection per request.
// The old code opened a connection on every request and never closed it, so a
// load test would exhaust the RDS connection limit. The pool is created on first
// use, after config.js has loaded the credentials from Secrets Manager.
// A DB error is now passed to the callback instead of crashing the whole app.
let pool;
Supplier.dbConnect = () => {
    if (!pool) {
        pool = mysql.createPool({
            host: dbConfig.APP_DB_HOST,
            user: dbConfig.APP_DB_USER,
            password: dbConfig.APP_DB_PASSWORD,
            database: dbConfig.APP_DB_NAME,
            connectionLimit: 10,
            waitForConnections: true
        });
    }
    return pool;
};

Supplier.create = (newSupplier, result) => {
    const { id, ...fields } = newSupplier;
    Supplier.dbConnect().query("INSERT INTO students SET ?", fields, (err, res) => {
        if (err) {
            console.log("error: ", err);
            result(err, null);
            return;
        }
        result(null, { id: res.insertId, ...fields });
    });
};

Supplier.getAll = result => {
    Supplier.dbConnect().query("SELECT * FROM students ORDER BY name", (err, res) => {
        if (err) {
            console.log("error: ", err);
            result(err, null);
            return;
        }
        result(null, res);
    });
};

// NEW FUNCTION: search by name, email, city or state.
// The search term is passed as a ? parameter, so it is never treated as SQL.
Supplier.search = (term, result) => {
    const like = `%${term}%`;
    Supplier.dbConnect().query(
        "SELECT * FROM students WHERE name LIKE ? OR email LIKE ? OR city LIKE ? OR state LIKE ? ORDER BY name",
        [like, like, like, like],
        (err, res) => {
            if (err) {
                console.log("error: ", err);
                result(err, null);
                return;
            }
            result(null, res);
        }
    );
};

// NEW: numbers for the dashboard.
Supplier.stats = result => {
    Supplier.dbConnect().query(
        "SELECT COUNT(*) AS total, COUNT(DISTINCT city) AS cities, COUNT(DISTINCT state) AS states, " +
        "(SELECT name FROM students ORDER BY id DESC LIMIT 1) AS latest FROM students",
        (err, res) => {
            if (err) {
                console.log("error: ", err);
                result(err, null);
                return;
            }
            result(null, res[0]);
        }
    );
};

// CHANGE (security fix): the id used to be pasted into the SQL string
// (`WHERE id = ${supplierId}`), which allowed SQL injection through the URL.
Supplier.findById = (supplierId, result) => {
    Supplier.dbConnect().query("SELECT * FROM students WHERE id = ?", [supplierId], (err, res) => {
        if (err) {
            console.log("error: ", err);
            result(err, null);
            return;
        }
        if (res.length) {
            result(null, res[0]);
            return;
        }
        result({ kind: "not_found" }, null);
    });
};

Supplier.updateById = (id, supplier, result) => {
    Supplier.dbConnect().query(
        "UPDATE students SET name = ?, city = ?, address = ?, email = ?, phone = ?, state = ? WHERE id = ?",
        [supplier.name, supplier.city, supplier.address, supplier.email, supplier.phone, supplier.state, id],
        (err, res) => {
            if (err) {
                console.log("error: ", err);
                result(err, null);
                return;
            }
            if (res.affectedRows === 0) {
                result({ kind: "not_found" }, null);
                return;
            }
            result(null, { id: id, ...supplier });
        }
    );
};

Supplier.delete = (id, result) => {
    Supplier.dbConnect().query("DELETE FROM students WHERE id = ?", [id], (err, res) => {
        if (err) {
            console.log("error: ", err);
            result(err, null);
            return;
        }
        if (res.affectedRows === 0) {
            result({ kind: "not_found" }, null);
            return;
        }
        result(null, res);
    });
};

Supplier.removeAll = result => {
    Supplier.dbConnect().query("DELETE FROM students", (err, res) => {
        if (err) {
            console.log("error: ", err);
            result(err, null);
            return;
        }
        result(null, res);
    });
};

module.exports = Supplier;
