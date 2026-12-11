const express = require("express");
const bodyParser = require("body-parser");
const cors = require("cors");
const http = require("http");
const supplier = require("./app/controller/supplier.controller");
const app = express();
const mustacheExpress = require("mustache-express");
const favicon = require("serve-favicon");

// parse requests of content-type: application/json
app.use(bodyParser.json());
// parse requests of content-type: application/x-www-form-urlencoded
app.use(bodyParser.urlencoded({ extended: true }));
app.use(cors());
app.options("*", cors());
app.engine("html", mustacheExpress());
app.set("view engine", "html");
app.set("views", __dirname + "/views");
app.use(express.static(__dirname + "/public"));
app.use(favicon(__dirname + "/public/img/favicon.ico"));

// NEW: show which EC2 instance and Availability Zone answered the request (page footer).
// Uses IMDSv2 (token first), which the launch template requires.
app.locals.instanceId = "local";
app.locals.az = "n/a";
function imds(path, token) {
    return new Promise(resolve => {
        const req = http.request({
            host: "169.254.169.254",
            path,
            method: token ? "GET" : "PUT",
            timeout: 1000,
            headers: token ? { "X-aws-ec2-metadata-token": token } : { "X-aws-ec2-metadata-token-ttl-seconds": "21600" }
        }, res => {
            let data = "";
            res.on("data", chunk => (data += chunk));
            res.on("end", () => resolve(res.statusCode === 200 ? data : null));
        });
        req.on("timeout", () => { req.destroy(); resolve(null); });
        req.on("error", () => resolve(null));
        req.end();
    });
}
(async () => {
    const token = await imds("/latest/api/token");
    if (!token) return;
    app.locals.instanceId = (await imds("/latest/meta-data/instance-id", token)) || "unknown";
    app.locals.az = (await imds("/latest/meta-data/placement/availability-zone", token)) || "unknown";
    console.log(`Running on ${app.locals.instanceId} in ${app.locals.az}`);
})();

// marks the active item in the top navigation
const nav = key => (req, res, next) => { res.locals[key] = true; next(); };

// NEW: lightweight health check for the load balancer target group (no database call)
app.get("/health", (req, res) => res.status(200).send("OK"));

// dashboard
app.get("/", nav("navHome"), supplier.home);
// list (and search) students
app.get("/students", nav("navStudents"), supplier.findAll);
// show the add student form
app.get("/supplier-add", nav("navStudents"), (req, res) => {
    res.render("supplier-add", { pageTitle: "Add a student" });
});
// receive the add student POST
app.post("/supplier-add", nav("navStudents"), supplier.create);
// show the update form
app.get("/supplier-update/:id", nav("navStudents"), supplier.findOne);
// receive the update POST
app.post("/supplier-update", nav("navStudents"), supplier.update);
// receive the POST to delete a student
app.post("/supplier-remove/:id", supplier.remove);
// handle 404
app.use(function (req, res) {
    res.status(404).render("404", { pageTitle: "Page not found" });
});

// set port, listen for requests
const app_port = process.env.APP_PORT || 3000;
app.listen(app_port, () => {
    console.log(`Server is running on port ${app_port}.`);
});
