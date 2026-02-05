const token = localStorage.getItem("adminToken");

if(!token){
  location.href="/admin/login.html";
}

function logout(){
  localStorage.removeItem("adminToken");
  location.href="/admin/login.html";
}
