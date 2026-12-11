# Student Records app: Module B changes

Changes made to the provided app (`resources/codebase_partner`). The routes, the
database table and the Secrets Manager config (`app/config/config.js`) are unchanged.

## 1. New interface (lecturer requirement: "change interface")

| Page | Before | After |
|---|---|---|
| Top bar | Coffee-cup image, "XYZ University" at 4x size | Logo mark, "Example University · Student Records", Dashboard / Students links with the current page highlighted |
| Home | "Welcome" and one link | **Dashboard**: total students, cities, states, latest inquiry, a search box |
| Student list | Plain table, small "edit" badge | Table in a card, name + email and address + city/state grouped, **Edit** and **Delete** buttons on every row, record count, empty-state message |
| Add / edit form | One long column, grey help text under every field | Two-column form in a card, breadcrumb, **Save / Cancel** buttons, a separate "Delete this student" box on the edit page |
| Errors | Yellow alert list at the top | Each error shown **under its own field** in red, plus one summary line |
| 404 / 500 pages | Emoji pages | Consistent message pages with a way back |
| Footer | None | **"Served by i-xxxx in us-east-1a"**: shows which EC2 instance and AZ answered (proves load balancing) |
| Phones | Table cut off | Each student shown as a card on small screens |

## 2. New function (lecturer requirement: "add one function")

**Search**: find students by name, email, city or state (`/students?q=...`), from the
student list or the dashboard. Shows "N result(s) for ...", a Clear button and a
"no students found" message.
- `supplier.model.js` → `Supplier.search()` uses `LIKE ?` parameters (safe from SQL injection)
- `supplier.controller.js` → `findAll` uses search when `q` is given

## 3. Rubric items (validation, messages, delete confirmation)

- **Validation** (server side, express-validator): every field required, max 255 characters,
  **email format now checked** (it was not before), phone must be a valid mobile number.
  Invalid input returns HTTP 400 and the form keeps what was typed.
- **Success messages**: "Student added.", "Student details saved.", "Student deleted."
- **Delete confirmation**: a confirm dialog from the list and from the edit page.

## 4. Fixes (good for the security / performance Q&A)

| Problem in the original | Risk | Fix |
|---|---|---|
| `findById` built SQL as `WHERE id = ${supplierId}` | **SQL injection** through the URL | `WHERE id = ?` parameter |
| New MySQL connection on **every** request, never closed | Load test exhausts RDS connections → errors; one DB error crashed the whole app (`throw`) | One shared **connection pool** (10 connections per server); errors go to an error page |
| `.escape()` on input **and** Mustache escaping on output | Names like O'Brien showed as `O&#x27;Brien` | Escape on output only (Mustache), which still blocks XSS: `<script>` is shown as text |
| Error pages returned HTTP 200 | Load balancer / tests could not see failures | Proper 400 / 404 / 500 status codes |
| Health check used `/` | Health check depended on the page | New `/health` route (200 "OK", no database call) for the target group |
| Stray line `supplier.i` in the controller | None (dead code) | Removed |

## 5. Files changed

`index.js`, `app/controller/supplier.controller.js`, `app/models/supplier.model.js`,
`public/css/base.css`, every file in `views/` (new partial: `views/form-errors.html`).
Unused images `caps.jpeg` and `espresso.jpg` removed.

## 6. Testing done before deployment (local, fake database)

All pages return 200; unknown student / page → 404; `/health` → 200.
Invalid add → 400 with 4 field errors; valid add / edit / delete → redirect with message.
Search finds matches, shows "no students found" for no match, and treats
`' OR 1=1 --` as plain text. `<script>` in a name is displayed as text, not run.
