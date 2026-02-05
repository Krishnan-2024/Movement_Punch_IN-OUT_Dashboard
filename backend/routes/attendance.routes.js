const router = require("express").Router();
const { sql, poolPromise } = require("../db");


/* ================= EMP FETCH ================= */
async function getEmployee(pool, empId) {

  // try Employees table first
  const r1 = await pool.request()
    .input("id", sql.VarChar, empId)
    .query(`
      SELECT TOP 1 EmpName, EmpDept
      FROM Employees
      WHERE EmpID = @id
    `);

  if (r1.recordset.length) {
    console.log("✅ From Employees");
    return r1.recordset[0];
  }

  // Offrolls table — IMPORTANT column name fix
  const r2 = await pool.request()
    .input("id", sql.VarChar, empId)
    .query(`
      SELECT TOP 1
        EMPNAME,
        [ORG UNIT - 1] AS DeptName
      FROM Offrolls
      WHERE CONVERT(NVARCHAR(20), EMPCODE) = @id
    `);

  if (r2.recordset.length) {
    console.log("✅ From Offrolls");
    return {
      EmpName: r2.recordset[0].EMPNAME,
      EmpDept: r2.recordset[0].DeptName
    };
  }

  console.log("⚠️ Not found anywhere");
  return { EmpName: null, EmpDept: null };
}


/* ================= PUNCH ================= */
router.post("/punch", async (req,res)=>{
  try{
    const empId = String(req.body.empId || "").trim();
    const unit  = String(req.body.unit || "UNIT 1").trim();

    if(!empId)
      return res.json({success:false,message:"Invalid ID"});

    const pool = await poolPromise;

    console.log("🔥 PUNCH:", empId);

    const emp = await getEmployee(pool, empId);

    console.log("👤", emp.EmpName, emp.EmpDept);

    /* ===== OUT check ===== */
    const open = await pool.request()
      .input("id", sql.VarChar, empId)
      .query(`
        SELECT TOP 1 ID
        FROM AttendanceRegister
        WHERE EmpID=@id
        AND OutTime IS NULL
        AND PunchDate = CAST(GETDATE() AS DATE)
      `);

    if(open.recordset.length){
      await pool.request()
        .input("id", sql.VarChar, empId)
        .query(`
          UPDATE AttendanceRegister
          SET OutTime = GETDATE()
          WHERE EmpID=@id
          AND OutTime IS NULL
          AND PunchDate = CAST(GETDATE() AS DATE)
        `);

      return res.json({success:true,action:"OUT"});
    }

    /* ===== IN ===== */
    await pool.request()
      .input("id", sql.VarChar, empId)
      .input("unit", sql.VarChar, unit)
      .input("name", sql.NVarChar, emp.EmpName)
      .input("dept", sql.NVarChar, emp.EmpDept)
      .query(`
        INSERT INTO AttendanceRegister
        (EmpID,Unit,InTime,PunchDate,EmpName,EmpDept)
        VALUES
        (@id,@unit,GETDATE(),CAST(GETDATE() AS DATE),@name,@dept)
      `);

    res.json({success:true,action:"IN"});

  }catch(e){
    console.error("❌ Punch error:", e.message);
    res.status(500).json({success:false});
  }
});


/* ================= LIVE GRID ================= */
router.get("/live", async (_,res)=>{
  const pool = await poolPromise;

  const r = await pool.request().query(`
    SELECT TOP 15
      EmpID,
      ISNULL(EmpName,'-') EmpName,
      ISNULL(EmpDept,'-') EmpDept,
      Unit,
      InTime,
      OutTime,
      CASE WHEN OutTime IS NULL THEN 'IN' ELSE 'OUT' END Status
    FROM AttendanceRegister
    WHERE PunchDate = CAST(GETDATE() AS DATE)
    ORDER BY InTime DESC
  `);

  res.json({success:true,data:r.recordset});
});


/* ================= HEADCOUNT ================= */
router.get("/headcount", async (_,res)=>{
  const pool = await poolPromise;

  const r = await pool.request().query(`
    SELECT
      COUNT(*) Total,
      SUM(CASE WHEN OutTime IS NULL THEN 1 ELSE 0 END) Inside,
      SUM(CASE WHEN OutTime IS NOT NULL THEN 1 ELSE 0 END) Outside
    FROM AttendanceRegister
    WHERE PunchDate = CAST(GETDATE() AS DATE)
  `);

  res.json({success:true,data:r.recordset[0]});
});

module.exports = router;
