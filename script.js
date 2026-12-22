const count = document.getElementById("count");
document.getElementById("add").addEventListener("click", () => {
  count.value = Number(count.value) + 1;
});
