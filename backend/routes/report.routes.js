const router = require("express").Router();
const { poolPromise } = require("../db");
const ExcelJS = require("exceljs");
const PDFDocument = require("pdfkit");

/* ================= EXCEL EXPORT ================= */
router.get("/export/excel", async (req, res) => {
  try {
    const pool = await poolPromise;
    const { from, to } = req.query;

    const r = await pool.request().query(`
      SELECT
        EmpID,
        ISNULL(EmpName,'-') EmpName,
        ISNULL(EmpDept,'-') EmpDept,
        Unit,
        InTime,
        OutTime
      FROM AttendanceRegister
      WHERE PunchDate BETWEEN '${from}' AND '${to}'
      ORDER BY InTime DESC
    `);

    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet("Attendance");

    /* ===== LOGO ===== */
    try {
      const imgId = wb.addImage({
        filename: "backend/logo.png",
        extension: "png"
      });

      ws.addImage(imgId, {
        tl: { col: 0, row: 1 },
        ext: { width: 140, height: 45 }
      });
    } catch {}

    /* ===== TITLE ===== */
    ws.mergeCells("B2:F2");
    ws.getCell("B2").value = "Movement Report";
    ws.getCell("B2").font = { size: 16, bold: true };
    ws.getCell("B2").alignment = { horizontal: "center" };

    /* ===== COLUMN WIDTH ONLY (NO HEADERS HERE) ===== */
    ws.columns = [
      { key: "EmpID", width: 14 },
      { key: "EmpName", width: 24 },
      { key: "EmpDept", width: 26 },
      { key: "Unit", width: 12 },
      { key: "InTime", width: 22 },
      { key: "OutTime", width: 22 }
    ];

    /* ===== CUSTOM HEADER ROW ===== */
    const headerRowIndex = 4;

    ws.getRow(headerRowIndex).values = [
      "EmpID","Name","Department","Unit","In Time","Out Time"
    ];

    ws.getRow(headerRowIndex).eachCell(c => {
      c.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "4472C4" }
      };
      c.font = { color: { argb: "FFFFFF" }, bold: true };
      c.alignment = { horizontal: "center" };
      c.border = {
        top:{style:"thin"},
        left:{style:"thin"},
        bottom:{style:"thin"},
        right:{style:"thin"}
      };
    });

    /* ===== DATA ===== */
    let rowIndex = headerRowIndex + 1;

    r.recordset.forEach(row => {
      const rr = ws.getRow(rowIndex);

      rr.values = [
        row.EmpID,
        row.EmpName,
        row.EmpDept,
        row.Unit,
        row.InTime ? new Date(row.InTime) : "",
        row.OutTime ? new Date(row.OutTime) : ""
      ];

      rr.eachCell(c => {
        c.border = {
          top:{style:"thin"},
          left:{style:"thin"},
          bottom:{style:"thin"},
          right:{style:"thin"}
        };
      });

      rowIndex++;
    });

    ws.getColumn(5).numFmt = "dd-mm-yyyy hh:mm";
    ws.getColumn(6).numFmt = "dd-mm-yyyy hh:mm";

    ws.views = [{ state: "frozen", ySplit: headerRowIndex }];

    /* ===== DOWNLOAD ===== */
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );

    res.setHeader(
      "Content-Disposition",
      "attachment; filename=movement-report.xlsx"
    );

    await wb.xlsx.write(res);
    res.end();

  } catch (err) {
    console.error("❌ Excel error:", err);
    res.status(500).send("Excel failed");
  }
});


/* ================= PDF EXPORT ================= */
/* ================= PDF EXPORT – CLEAN TABLE ================= */
router.get("/export/pdf", async (req, res) => {
  try {
    const pool = await poolPromise;
    const { from, to } = req.query;

    const r = await pool.request().query(`
      SELECT
        EmpID,
        ISNULL(EmpName,'-') EmpName,
        ISNULL(EmpDept,'-') EmpDept,
        Unit,
        InTime,
        OutTime
      FROM AttendanceRegister
      WHERE PunchDate BETWEEN '${from}' AND '${to}'
      ORDER BY InTime DESC
    `);

    const doc = new PDFDocument({ size: "A4", margin: 40 });

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      "attachment; filename=movement-report.pdf"
    );

    doc.pipe(res);

    /* ===== PAGE BORDER ===== */
    doc.rect(20, 20, 555, 800).stroke();

    /* ===== LOGO ===== */
    try {
      doc.image("backend/https://companieslogo.com/img/orig/SYRMA.NS_BIG-b83dd874.png", 235, 35, { width: 120 });
    } catch {}

    /* ===== TITLE ===== */
    doc.moveDown(3);
    doc.fontSize(18).text("Movement Report", { align: "center" });

    doc.moveDown(0.5);
    doc.fontSize(10).text(`From: ${from}   To: ${to}`, {
      align: "center"
    });

    doc.moveDown(1.5);

    /* ===== TABLE SETTINGS ===== */

    const X = 30;
    let y = doc.y;

    const colW = {
      id: 55,
      name: 110,
      dept: 110,   // reduced
      unit: 55,
      in: 105,     // increased
      out: 105     // increased
    };

    function cell(x, y, w, h, text) {
      doc.rect(x, y, w, h).stroke();
      doc.fontSize(8)
         .text(text, x + 3, y + 5, {
           width: w - 6,
           height: h - 6,
           ellipsis: true
         });
    }

    /* ===== HEADER ===== */

    const H = 22;

    cell(X, y, colW.id, H, "ID");
    cell(X+colW.id, y, colW.name, H, "Name");
    cell(X+colW.id+colW.name, y, colW.dept, H, "Department");
    cell(X+colW.id+colW.name+colW.dept, y, colW.unit, H, "Unit");
    cell(X+colW.id+colW.name+colW.dept+colW.unit, y, colW.in, H, "In Time");
    cell(X+colW.id+colW.name+colW.dept+colW.unit+colW.in, y, colW.out, H, "Out Time");

    y += H;

    /* ===== ROWS ===== */

    for (const row of r.recordset) {

      if (y > 760) {
        doc.addPage();
        doc.rect(20, 20, 555, 800).stroke();
        y = 40;
      }

      const inStr  = new Date(row.InTime)
        .toLocaleString("en-IN");

      const outStr = row.OutTime
        ? new Date(row.OutTime).toLocaleString("en-IN")
        : "-";

      cell(X, y, colW.id, H, String(row.EmpID));
      cell(X+colW.id, y, colW.name, H, row.EmpName);
      cell(X+colW.id+colW.name, y, colW.dept, H, row.EmpDept);
      cell(X+colW.id+colW.name+colW.dept, y, colW.unit, H, row.Unit);
      cell(X+colW.id+colW.name+colW.dept+colW.unit, y, colW.in, H, inStr);
      cell(X+colW.id+colW.name+colW.dept+colW.unit+colW.in, y, colW.out, H, outStr);

      y += H;
    }

    doc.end();

  } catch (err) {
    console.error("❌ PDF error:", err);
    res.status(500).send("PDF failed");
  }
});


module.exports = router;
