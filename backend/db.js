const sql = require("mssql");

const config = {
  user: "sa",
  password: "STLPadmin098",
  server: "192.168.0.89",
  database: "AttendanceDB",
  port: 1433,
  options: {
    encrypt: false,
    trustServerCertificate: true
  }
};

const poolPromise = new sql.ConnectionPool(config)
  .connect()
  .then(pool => {
    console.log("✅ SQL connected → AttendanceDB");
    return pool;
  });

module.exports = { sql, poolPromise };
