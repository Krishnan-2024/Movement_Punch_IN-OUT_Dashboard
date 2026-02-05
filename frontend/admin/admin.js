const token = localStorage.getItem("adminToken");
if(!token){
  location.href="/admin";
}

function loadEmployees(){
 fetch("/api/admin/employees",{
  headers:{ "x-admin-token": token }
 })
 .then(r=>r.json())
 .then(data=>{
  rows.innerHTML = data.map(e=>`
   <tr>
    <td>${e.EmpID}</td>
    <td>${e.EmpName}</td>
    <td>${e.EmpDept}</td>
    <td>${e.Unit}</td>
    <td>${e.IsActive ? "Active" : "Disabled"}</td>
    <td>
      <button onclick="disable('${e.EmpID}')">Disable</button>
    </td>
   </tr>
  `).join("");
 });
}

async function addEmployee() {

  const empId = document.getElementById("empId").value.trim();
  const name  = document.getElementById("empName").value.trim();
  const dept  = document.getElementById("empDept").value.trim();
  const unit  = document.getElementById("empUnit").value;

  const r = await fetch("/api/admin/employee", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-admin-token": localStorage.getItem("adminToken")
    },
    body: JSON.stringify({ empId, name, dept, unit })
  });

  const d = await r.json();

  if (!r.ok) {
    alert(d.message);
    return;
  }

  alert("Employee Added ✅");
  loadEmployees();
}

function disable(id){
 fetch(`/api/admin/employee/${id}/disable`,{
  method:"PUT",
  headers:{ "x-admin-token": token }
 }).then(loadEmployees);
}

loadEmployees();
