# Student Records: highly available web app (BMIT3273)

Redesigned version of the AWS Academy "Example University" student records app.
See `CHANGES.md` for what changed and why.

- App code: `resources/codebase_partner` (Node.js, Express, Mustache, Bootstrap 4, mysql2)
- Database credentials come from AWS Secrets Manager (`Mydbsecret`), never from this repo
- Deploy with `UserdataScript-phase-4.sh` (set the repo URL in it first)
