console.log("🔥 ADMIN ROUTES – FINAL WORKING VERSION");

const router = require("express").Router();
const { sql, poolPromise } = require("../db");
const jwt = require("jsonwebtoken");

const ADMIN_SECRET = "SYRMA_ADMIN_SECRET_2026";

/* ================= AUTH ================= */
function auth(req, res, next) {
  try {
    const token = req.headers["x-admin-token"];
    if (!token) return res.status(401).json({ message: "No token" });
    jwt.verify(token, ADMIN_SECRET);
    next();
  } catch {
    return res.status(401).json({ message: "Unauthorized" });
  }
}

/* ================= LOGIN ================= */
router.post("/login", async (req, res) => {
  try {
    const pool = await poolPromise;

    const r = await pool.request()
      .input("u", sql.NVarChar, req.body.username)
      .input("p", sql.NVarChar, req.body.password)
      .query(`
        SELECT AdminID
        FROM AdminUsers
        WHERE Username=@u AND Password=@p AND IsActive=1
      `);

    if (!r.recordset.length)
      return res.status(401).json({ message: "Invalid login" });

    const token = jwt.sign(
      { adminId: r.recordset[0].AdminID },
      ADMIN_SECRET,
      { expiresIn: "8h" }
    );

    res.json({ token });

  } catch (err) {
    console.error("LOGIN ERROR:", err);
    res.status(500).json({ message: err.message });
  }
});



/* ================= GET LAST 7 ADMIN EMPLOYEES ================= */
router.get("/employees", auth, async (req, res) => {
  try {
    const pool = await poolPromise;

    const r = await pool.request().query(`
      SELECT TOP 7
        EMPCODE AS EmpID,
        EMPNAME AS EmpName,
        [ORG UNIT - 1] AS EmpDept,
        LOCATION_NAME AS Unit
      FROM Offrolls
      WHERE IS_ADMIN_CREATED = 1
      ORDER BY S#NO DESC
    `);

    res.json(r.recordset);

  } catch (err) {
    console.error("FETCH EMP ERROR:", err);
    res.status(500).json({ message: err.message });
  }
});



/* ================= ADD EMPLOYEE ================= */
router.post("/employee", auth, async (req, res) => {
  try {
    const { empId, name, dept, unit } = req.body;

    console.log("➕ ADMIN ADD:", req.body);

    if (!empId || !name || !dept || !unit)
      return res.status(400).json({ message: "All fields required" });

    const pool = await poolPromise;

    // check exists
    const chk = await pool.request()
      .input("id", sql.NVarChar, empId)
      .query(`SELECT 1 FROM Offrolls WHERE EMPCODE=@id`);

    if (chk.recordset.length)
      return res.status(409).json({ message: "Employee already exists" });

    // insert
    await pool.request()
      .input("id", sql.NVarChar, empId)
      .input("name", sql.NVarChar, name)
      .input("dept", sql.NVarChar, dept)
      .input("unit", sql.NVarChar, unit)
      .query(`
        INSERT INTO Offrolls
        (EMPCODE, EMPNAME, [ORG UNIT - 1], LOCATION_NAME, CREATED_BY, IS_ADMIN_CREATED)
        VALUES
        (@id, @name, @dept, @unit, 'ADMIN', 1)
      `);

    res.json({ success: true });

  } catch (err) {
    console.error("ADD ERROR:", err);
    res.status(500).json({ message: err.message });
  }
});



/* ================= DELETE ================= */
router.delete("/employee/:id", auth, async (req, res) => {
  try {
    const pool = await poolPromise;

    await pool.request()
      .input("id", sql.NVarChar, req.params.id)
      .query(`
        DELETE FROM Offrolls
        WHERE EMPCODE=@id
        AND IS_ADMIN_CREATED=1
      `);

    res.json({ success: true });

  } catch (err) {
    console.error("DELETE ERROR:", err);
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
