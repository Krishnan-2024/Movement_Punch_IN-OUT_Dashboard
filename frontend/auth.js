/* LOGIN CHECK */
if (!sessionStorage.getItem("loggedIn")) {
  window.location.href = "/login.html";
}

/* LOGOUT FUNCTION */
function logout(){
  sessionStorage.removeItem("loggedIn");
  window.location.href = "/login.html";
}
