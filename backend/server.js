const express = require("express");
const path = require("path");
const app = express();
const PORT = 3000;

app.use(express.json());
app.use((req,res,next)=>{
  res.setHeader("Cache-Control","no-store");
  next();
});




/* ================= EMPLOYEE DASHBOARD ================= */
app.get("/employee/home", (req, res) => {
  res.sendFile(
    path.join(__dirname, "../frontend/index.html")
  );
});



app.use(express.static("frontend"));

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "../frontend/portal.html"));
});


/* FRONTEND */
app.use(express.static(path.join(__dirname,"../frontend")));

/* API */
app.use("/api/attendance", require("./routes/attendance.routes"));
app.use("/api/reports", require("./routes/report.routes")); // ✅ reuse
app.use("/api/admin", require("./routes/admin.routes"));    // ✅ admin only



/* PAGES */
app.get("/", (_,res)=>res.sendFile(path.join(__dirname,"../frontend/index.html")));
app.get("/admin",(_,res)=>res.sendFile(path.join(__dirname,"../frontend/admin/login.html")));
app.get("/admin/home",(_,res)=>res.sendFile(path.join(__dirname,"../frontend/admin/admin.html")));

app.listen(PORT,()=>console.log("🚀 http://localhost:3000"));
