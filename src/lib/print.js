const paper = {
  "58mm": { width: 58, margin: 2 },
  "80mm": { width: 80, margin: 3 },
  A4: { width: 210, margin: 15 },
};

/** @param {string} paperSize @param {Element | null} receiptElement */
export function printWithSize(paperSize = "80mm", receiptElement = document.querySelector(".receipt-print")) {
  if (!receiptElement || document.getElementById("print-container")) return false;

  const { width, margin } = paper[paperSize] || paper["80mm"];
  const printContainer = document.createElement("div");
  printContainer.id = "print-container";
  printContainer.style.width = (width - 2 * margin) + "mm";
  const receipt = receiptElement.cloneNode(true);
  printContainer.append(receipt);
  document.body.append(printContainer);

  const height = Math.ceil(printContainer.getBoundingClientRect().height * 25.4 / 96 + 2 * margin + 2);
  const size = paperSize === "A4" ? "A4" : width + "mm " + height + "mm";
  const style = document.createElement("style");
  style.textContent = `@page { size: ${size}; margin: ${margin}mm; }`;
  document.head.append(style);
  document.body.classList.add("printing");

  function cleanup() {
    document.body.classList.remove("printing");
    printContainer.remove();
    style.remove();
    window.removeEventListener("afterprint", cleanup);
  }

  window.addEventListener("afterprint", cleanup, { once: true });
  try {
    window.print();
    return true;
  } catch {
    cleanup();
    return false;
  }
}
