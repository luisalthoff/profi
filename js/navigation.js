

function setupNavigation() 
{
  console.log("setupNav");
  document.querySelectorAll(".nav-item").forEach((btn) => 
  {
    btn.addEventListener("click", () => 
    {
      document
        .querySelectorAll(".nav-item")
        .forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const target = btn.dataset.target;
      showView(target);
      //if (target === "view-fechamento") {
      //  requestAnimationFrame(() => {
      //    syncFechamentoDefaults();
      //    renderFechamento();
      //  });
      
    });
  });
}

function showView(viewId) 
{
  document
    .querySelectorAll(".view")
    .forEach((v) => v.classList.remove("active"));
  document.getElementById(viewId).classList.add("active");
  console.log(viewId);

  const isModal = document
    .getElementById(viewId)
    .classList.contains("modal-view");
  document.getElementById("bottom-nav").style.display = isModal ? "none" : "flex";
}