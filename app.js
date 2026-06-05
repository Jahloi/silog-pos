const STORAGE_KEYS = {
  products: "silog-pos-products-v1",
  sales: "silog-pos-sales-v1",
  sequence: "silog-pos-sequence-v1"
};

const defaultProducts = [
  { id: "tap", name: "Tapsilog", category: "Silog Meals", price: 80 },
  { id: "pork", name: "Porksilog", category: "Silog Meals", price: 80 },
  { id: "hot", name: "Hotsilog", category: "Silog Meals", price: 65 },
  { id: "tos", name: "Tosilog", category: "Silog Meals", price: 80 },
  { id: "fish", name: "Fishfilletsilog", category: "Silog Meals", price: 70 },
  { id: "hung", name: "Hungariansilog", category: "Silog Meals", price: 80 },
  { id: "teriyaki", name: "Breaded Chicken Teriyaki w/ Rice", category: "Silog Meals", price: 85 },
  { id: "porkchop", name: "Breaded Porkchopsilog", category: "Silog Meals", price: 85 },
  { id: "canton", name: "Pancit Canton", category: "Short Orders", price: 130 },
  { id: "bihon", name: "Pancit Bihon", category: "Short Orders", price: 110 },
  { id: "mixed", name: "Pancit Mixed", category: "Short Orders", price: 120 },
  { id: "chami", name: "Chami", category: "Short Orders", price: 110 }
];

const state = {
  products: loadProducts(),
  sales: loadSales(),
  cart: new Map(),
  category: "All",
  page: "pos",
  orderType: "Dine-in",
  lastReceipt: null,
  deferredInstallPrompt: null
};

const els = {
  navButtons: document.querySelectorAll("[data-page-target]"),
  pages: document.querySelectorAll("[data-page]"),
  categoryTabs: document.querySelector("#categoryTabs"),
  menuGrid: document.querySelector("#menuGrid"),
  menuSearch: document.querySelector("#menuSearch"),
  cartList: document.querySelector("#cartList"),
  itemCount: document.querySelector("#itemCount"),
  orderTotal: document.querySelector("#orderTotal"),
  changeDue: document.querySelector("#changeDue"),
  amountReceived: document.querySelector("#amountReceived"),
  paymentMethod: document.querySelector("#paymentMethod"),
  checkoutButton: document.querySelector("#checkoutButton"),
  clearCartButton: document.querySelector("#clearCartButton"),
  orderTitle: document.querySelector("#orderTitle"),
  todaySales: document.querySelector("#todaySales"),
  todayOrders: document.querySelector("#todayOrders"),
  averageSale: document.querySelector("#averageSale"),
  salesTable: document.querySelector("#salesTable"),
  productForm: document.querySelector("#productForm"),
  productId: document.querySelector("#productId"),
  productName: document.querySelector("#productName"),
  productCategory: document.querySelector("#productCategory"),
  productPrice: document.querySelector("#productPrice"),
  productList: document.querySelector("#productList"),
  cancelEditButton: document.querySelector("#cancelEditButton"),
  receiptDialog: document.querySelector("#receiptDialog"),
  receiptContent: document.querySelector("#receiptContent"),
  closeReceiptButton: document.querySelector("#closeReceiptButton"),
  newOrderButton: document.querySelector("#newOrderButton"),
  exportSalesButton: document.querySelector("#exportSalesButton"),
  resetDemoButton: document.querySelector("#resetDemoButton"),
  installButton: document.querySelector("#installButton")
};

function loadProducts() {
  const saved = localStorage.getItem(STORAGE_KEYS.products);
  return saved ? JSON.parse(saved) : defaultProducts;
}

function loadSales() {
  const saved = localStorage.getItem(STORAGE_KEYS.sales);
  return saved ? JSON.parse(saved) : [];
}

function saveProducts() {
  localStorage.setItem(STORAGE_KEYS.products, JSON.stringify(state.products));
}

function saveSales() {
  localStorage.setItem(STORAGE_KEYS.sales, JSON.stringify(state.sales));
}

function money(value) {
  return `P${Number(value || 0).toLocaleString("en-PH", { maximumFractionDigits: 0 })}`;
}

function todayKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function nextOrderNumber() {
  const current = Number(localStorage.getItem(STORAGE_KEYS.sequence) || "1");
  return current;
}

function advanceOrderNumber() {
  localStorage.setItem(STORAGE_KEYS.sequence, String(nextOrderNumber() + 1));
}

function productCategories() {
  return ["All", ...new Set(state.products.map((product) => product.category))];
}

function cartItems() {
  return Array.from(state.cart.values());
}

function cartTotal() {
  return cartItems().reduce((total, item) => total + item.price * item.qty, 0);
}

function cartCount() {
  return cartItems().reduce((total, item) => total + item.qty, 0);
}

function render() {
  renderPage();
  renderCategories();
  renderProducts();
  renderCart();
  renderReports();
  renderProductList();
  els.orderTitle.textContent = `Order #${nextOrderNumber()}`;
}

function renderPage() {
  els.pages.forEach((page) => {
    page.classList.toggle("active", page.dataset.page === state.page);
  });
  els.navButtons.forEach((button) => {
    button.classList.toggle("active", button.dataset.pageTarget === state.page);
  });
}

function setActivePage(page) {
  state.page = page;
  renderPage();
}

function renderCategories() {
  els.categoryTabs.innerHTML = "";
  productCategories().forEach((category) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `tab-button${state.category === category ? " active" : ""}`;
    button.textContent = category;
    button.addEventListener("click", () => {
      state.category = category;
      renderProducts();
      renderCategories();
    });
    els.categoryTabs.appendChild(button);
  });
}

function renderProducts() {
  const query = els.menuSearch.value.trim().toLowerCase();
  const products = state.products.filter((product) => {
    const inCategory = state.category === "All" || product.category === state.category;
    const inSearch = !query || product.name.toLowerCase().includes(query);
    return inCategory && inSearch;
  });

  els.menuGrid.innerHTML = "";

  if (!products.length) {
    els.menuGrid.innerHTML = '<div class="empty-state">No menu items found.</div>';
    return;
  }

  products.forEach((product) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "product-card";
    button.innerHTML = `
      <div>
        <strong>${escapeHtml(product.name)}</strong>
        <span>${escapeHtml(product.category)}</span>
      </div>
      <div class="price">${money(product.price)}</div>
    `;
    button.addEventListener("click", () => addToCart(product.id));
    els.menuGrid.appendChild(button);
  });
}

function renderCart() {
  const items = cartItems();
  els.cartList.innerHTML = "";

  if (!items.length) {
    els.cartList.innerHTML = '<div class="empty-cart">Tap a menu item to start an order.</div>';
  } else {
    items.forEach((item) => {
      const row = document.createElement("div");
      row.className = "cart-item";
      row.innerHTML = `
        <div>
          <strong>${escapeHtml(item.name)}</strong>
          <span>${money(item.price)} each</span>
        </div>
        <div class="qty-controls">
          <button type="button" aria-label="Decrease ${escapeHtml(item.name)}">-</button>
          <output>${item.qty}</output>
          <button type="button" aria-label="Increase ${escapeHtml(item.name)}">+</button>
        </div>
      `;
      const [minus, plus] = row.querySelectorAll("button");
      minus.addEventListener("click", () => updateQty(item.id, item.qty - 1));
      plus.addEventListener("click", () => updateQty(item.id, item.qty + 1));
      els.cartList.appendChild(row);
    });
  }

  const total = cartTotal();
  const received = Number(els.amountReceived.value || 0);
  els.itemCount.textContent = cartCount();
  els.orderTotal.textContent = money(total);
  els.changeDue.textContent = money(Math.max(0, received - total));
  els.checkoutButton.disabled = !items.length;
}

function renderReports() {
  const today = todayKey();
  const todaySales = state.sales.filter((sale) => todayKey(new Date(sale.createdAt)) === today);
  const total = todaySales.reduce((sum, sale) => sum + sale.total, 0);
  els.todaySales.textContent = money(total);
  els.todayOrders.textContent = todaySales.length;
  els.averageSale.textContent = money(todaySales.length ? total / todaySales.length : 0);

  els.salesTable.innerHTML = "";
  const latest = [...state.sales].reverse().slice(0, 20);
  if (!latest.length) {
    els.salesTable.innerHTML = '<tr><td colspan="5">No sales yet.</td></tr>';
    return;
  }

  latest.forEach((sale) => {
    const date = new Date(sale.createdAt);
    const row = document.createElement("tr");
    row.innerHTML = `
      <td>${date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</td>
      <td>#${sale.orderNumber}</td>
      <td>${escapeHtml(sale.orderType)}</td>
      <td>${escapeHtml(sale.paymentMethod)}</td>
      <td>${money(sale.total)}</td>
    `;
    els.salesTable.appendChild(row);
  });
}

function renderProductList() {
  els.productList.innerHTML = "";
  state.products.forEach((product) => {
    const row = document.createElement("div");
    row.className = "product-row";
    row.innerHTML = `
      <div>
        <strong>${escapeHtml(product.name)}</strong>
        <small>${escapeHtml(product.category)} - ${money(product.price)}</small>
      </div>
      <div class="row-actions">
        <button type="button" data-action="edit">Edit</button>
        <button type="button" class="danger" data-action="delete">Del</button>
      </div>
    `;
    row.querySelector('[data-action="edit"]').addEventListener("click", () => editProduct(product.id));
    row.querySelector('[data-action="delete"]').addEventListener("click", () => deleteProduct(product.id));
    els.productList.appendChild(row);
  });
}

function addToCart(productId) {
  const product = state.products.find((item) => item.id === productId);
  if (!product) return;

  const existing = state.cart.get(productId);
  state.cart.set(productId, {
    id: product.id,
    name: product.name,
    price: product.price,
    qty: existing ? existing.qty + 1 : 1
  });
  renderCart();
}

function updateQty(productId, qty) {
  if (qty <= 0) {
    state.cart.delete(productId);
  } else {
    const item = state.cart.get(productId);
    state.cart.set(productId, { ...item, qty });
  }
  renderCart();
}

function clearCart() {
  state.cart.clear();
  els.amountReceived.value = "";
  renderCart();
}

function completeSale() {
  const items = cartItems();
  const total = cartTotal();
  const amountReceived = Number(els.amountReceived.value || 0);

  if (!items.length) return;
  if (els.paymentMethod.value === "Cash" && amountReceived < total) {
    els.amountReceived.setCustomValidity("Amount received is less than the order total.");
    els.amountReceived.focus();
    els.amountReceived.reportValidity();
    return;
  }
  els.amountReceived.setCustomValidity("");

  const sale = {
    id: makeId(),
    orderNumber: nextOrderNumber(),
    createdAt: new Date().toISOString(),
    orderType: state.orderType,
    paymentMethod: els.paymentMethod.value,
    amountReceived,
    change: Math.max(0, amountReceived - total),
    total,
    items
  };

  state.sales.push(sale);
  state.lastReceipt = sale;
  saveSales();
  advanceOrderNumber();
  renderReceipt(sale);
  els.receiptDialog.showModal();
  clearCart();
  render();
}

function renderReceipt(sale) {
  const created = new Date(sale.createdAt);
  const lines = sale.items.map((item) => `
    <div class="receipt-line">
      <span>${escapeHtml(item.name)} x ${item.qty}</span>
      <strong>${money(item.price * item.qty)}</strong>
    </div>
  `).join("");

  els.receiptContent.innerHTML = `
    <div class="receipt-head">
      <h2>Silog Meals</h2>
      <p>Order #${sale.orderNumber}</p>
      <p>${created.toLocaleString()}</p>
      <p>${escapeHtml(sale.orderType)} - ${escapeHtml(sale.paymentMethod)}</p>
    </div>
    ${lines}
    <div class="receipt-total">
      <span>Total</span>
      <strong>${money(sale.total)}</strong>
    </div>
    <div class="receipt-line">
      <span>Amount received</span>
      <strong>${money(sale.amountReceived)}</strong>
    </div>
    <div class="receipt-line">
      <span>Change</span>
      <strong>${money(sale.change)}</strong>
    </div>
  `;
}

function saveProduct(event) {
  event.preventDefault();
  const id = els.productId.value || slugify(`${els.productName.value}-${Date.now()}`);
  const product = {
    id,
    name: els.productName.value.trim(),
    category: els.productCategory.value.trim(),
    price: Number(els.productPrice.value)
  };

  if (!product.name || !product.category || product.price <= 0) return;

  const existingIndex = state.products.findIndex((item) => item.id === id);
  if (existingIndex >= 0) {
    state.products[existingIndex] = product;
  } else {
    state.products.push(product);
  }

  saveProducts();
  resetProductForm();
  render();
}

function editProduct(productId) {
  const product = state.products.find((item) => item.id === productId);
  if (!product) return;
  setActivePage("menu");
  els.productId.value = product.id;
  els.productName.value = product.name;
  els.productCategory.value = product.category;
  els.productPrice.value = product.price;
  els.productName.focus();
}

function deleteProduct(productId) {
  state.products = state.products.filter((product) => product.id !== productId);
  state.cart.delete(productId);
  saveProducts();
  render();
}

function resetProductForm() {
  els.productForm.reset();
  els.productId.value = "";
}

function exportSalesCsv() {
  const rows = [
    ["Order", "Date", "Type", "Payment", "Items", "Total", "Received", "Change"],
    ...state.sales.map((sale) => [
      sale.orderNumber,
      new Date(sale.createdAt).toLocaleString(),
      sale.orderType,
      sale.paymentMethod,
      sale.items.map((item) => `${item.name} x${item.qty}`).join("; "),
      sale.total,
      sale.amountReceived,
      sale.change
    ])
  ];

  const csv = rows.map((row) => row.map(csvCell).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `silog-sales-${todayKey()}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

function csvCell(value) {
  return `"${String(value).replaceAll('"', '""')}"`;
}

function slugify(value) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

function makeId() {
  if (crypto && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `sale-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function resetDemoData() {
  localStorage.removeItem(STORAGE_KEYS.products);
  localStorage.removeItem(STORAGE_KEYS.sales);
  localStorage.removeItem(STORAGE_KEYS.sequence);
  state.products = loadProducts();
  state.sales = loadSales();
  state.cart.clear();
  state.category = "All";
  resetProductForm();
  render();
}

document.querySelectorAll("[data-order-type]").forEach((button) => {
  button.addEventListener("click", () => {
    state.orderType = button.dataset.orderType;
    document.querySelectorAll("[data-order-type]").forEach((item) => item.classList.remove("active"));
    button.classList.add("active");
  });
});

els.navButtons.forEach((button) => {
  button.addEventListener("click", () => setActivePage(button.dataset.pageTarget));
});

els.menuSearch.addEventListener("input", renderProducts);
els.amountReceived.addEventListener("input", renderCart);
els.checkoutButton.addEventListener("click", completeSale);
els.clearCartButton.addEventListener("click", clearCart);
els.productForm.addEventListener("submit", saveProduct);
els.cancelEditButton.addEventListener("click", resetProductForm);
els.closeReceiptButton.addEventListener("click", () => els.receiptDialog.close());
els.newOrderButton.addEventListener("click", () => els.receiptDialog.close());
els.exportSalesButton.addEventListener("click", exportSalesCsv);
els.resetDemoButton.addEventListener("click", resetDemoData);

window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  state.deferredInstallPrompt = event;
  els.installButton.hidden = false;
});

els.installButton.addEventListener("click", async () => {
  if (!state.deferredInstallPrompt) return;
  state.deferredInstallPrompt.prompt();
  await state.deferredInstallPrompt.userChoice;
  state.deferredInstallPrompt = null;
  els.installButton.hidden = true;
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("service-worker.js").catch(() => {});
  });
}

render();
