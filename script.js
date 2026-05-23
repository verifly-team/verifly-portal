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

const languageButtons = document.querySelectorAll("[data-language-button]");
const translatableOptions = document.querySelectorAll("option[data-label-en][data-label-zh]");
const translatableAriaNodes = document.querySelectorAll("[data-aria-en][data-aria-zh]");
const translatableImages = document.querySelectorAll("img[data-alt-en][data-alt-zh]");

const applyLanguage = (language) => {
  const normalizedLanguage = language === "zh" ? "zh" : "en";
  document.body.dataset.language = normalizedLanguage;
  document.documentElement.lang = normalizedLanguage === "zh" ? "zh-CN" : "en";

  languageButtons.forEach((button) => {
    const isActive = button.dataset.languageButton === normalizedLanguage;
    button.classList.toggle("is-active", isActive);
    button.setAttribute("aria-pressed", String(isActive));
  });

  translatableOptions.forEach((option) => {
    const zhLabel = option.dataset.labelZh;
    const enLabel = option.dataset.labelEn;
    option.textContent = normalizedLanguage === "zh" ? zhLabel : enLabel;
  });

  translatableAriaNodes.forEach((node) => {
    node.setAttribute(
      "aria-label",
      normalizedLanguage === "zh" ? node.dataset.ariaZh : node.dataset.ariaEn,
    );
  });

  translatableImages.forEach((image) => {
    image.setAttribute("alt", normalizedLanguage === "zh" ? image.dataset.altZh : image.dataset.altEn);
  });

  try {
    window.localStorage.setItem("verifly-language", normalizedLanguage);
  } catch (error) {
    // Some embedded browsers disable localStorage; the toggle still works for this visit.
  }
};

languageButtons.forEach((button) => {
  button.addEventListener("click", () => {
    applyLanguage(button.dataset.languageButton);
  });
});

try {
  applyLanguage(window.localStorage.getItem("verifly-language") || "en");
} catch (error) {
  applyLanguage("en");
}

const partnershipForm = document.querySelector("[data-partnership-form]");
const formStatus = document.querySelector("[data-form-status]");

if (partnershipForm) {
  partnershipForm.addEventListener("submit", (event) => {
    event.preventDefault();

    const formData = new FormData(partnershipForm);
    const isChinese = document.body.dataset.language === "zh";
    const lines = [
      isChinese ? "新的 VERIFLY 合作咨询" : "New VERIFLY partnership inquiry",
      "",
      `${isChinese ? "姓名" : "Name"}: ${formData.get("name") || ""}`,
      `${isChinese ? "邮箱" : "Email"}: ${formData.get("email") || ""}`,
      `${isChinese ? "公司" : "Company"}: ${formData.get("company") || ""}`,
      `${isChinese ? "国家 / 城市" : "Country / City"}: ${formData.get("location") || ""}`,
      `${isChinese ? "合作类型" : "Inquiry Type"}: ${formData.get("inquiryType") || ""}`,
      `${isChinese ? "网站 / 社交账号" : "Website / Social"}: ${formData.get("social") || ""}`,
      "",
      isChinese ? "留言：" : "Message:",
      `${formData.get("message") || ""}`,
    ];

    const subject = encodeURIComponent(isChinese ? "VERIFLY 合作咨询" : "VERIFLY partnership inquiry");
    const body = encodeURIComponent(lines.join("\n"));

    if (formStatus) {
      formStatus.textContent = isChinese
        ? "感谢您的联系。我们已准备好邮件内容，请在邮件客户端中发送。"
        : "Thank you. Your inquiry is ready to send in your email client.";
    }

    window.location.href = `mailto:hello@verifly-portal.com?subject=${subject}&body=${body}`;
  });
}

const yearNode = document.querySelector("[data-year]");

if (yearNode) {
  yearNode.textContent = String(new Date().getFullYear());
}
