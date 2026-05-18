const navToggle = document.querySelector("[data-nav-toggle]");
const navPanel = document.querySelector("[data-nav-panel]");

if (navToggle && navPanel) {
  navToggle.addEventListener("click", () => {
    const isOpen = navPanel.classList.toggle("is-open");
    navToggle.setAttribute("aria-expanded", String(isOpen));
  });

  navPanel.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      navPanel.classList.remove("is-open");
      navToggle.setAttribute("aria-expanded", "false");
    });
  });
}

const filterButtons = document.querySelectorAll("[data-filter]");
const filterCards = document.querySelectorAll("[data-category]");
const filterReadout = document.querySelector("[data-filter-readout]");

const filterLabels = {
  all: "全部内容",
  luxury: "奢侈品内容",
  furniture: "家具内容",
  editorial: "策展内容",
};

const applyFilter = (selectedFilter) => {
  filterButtons.forEach((button) => {
    const isActive = button.dataset.filter === selectedFilter;
    button.classList.toggle("is-active", isActive);
    button.setAttribute("aria-pressed", String(isActive));
  });

  filterCards.forEach((card) => {
    const categories = card.dataset.category.split(" ");
    const shouldShow = selectedFilter === "all" || categories.includes(selectedFilter);
    card.classList.toggle("is-hidden", !shouldShow);
  });

  if (filterReadout) {
    filterReadout.textContent = `当前展示：${filterLabels[selectedFilter] ?? filterLabels.all}`;
  }
};

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    applyFilter(button.dataset.filter);
  });
});

applyFilter("all");

const yearNode = document.querySelector("[data-year]");

if (yearNode) {
  yearNode.textContent = String(new Date().getFullYear());
}
