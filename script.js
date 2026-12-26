/* =========================================================
   OSASCO CHIC — SCRIPT PRINCIPAL
   Modo de teste local: sem Supabase e sem cobrança real
========================================================= */

const $ = (selector, parent = document) => parent.querySelector(selector);
const $$ = (selector, parent = document) => [...parent.querySelectorAll(selector)];

const WHATSAPP = "551145650990";
const DELIVERY_FEE = 8;

const CART_KEY = "osasco_chic_cart";
const ORDERS_KEY = "osasco_chic_test_orders";
const ACTIVE_ORDER_KEY = "osasco_chic_active_order";
const REVIEWS_KEY = "osasco_chic_reviews";

const ITENS = [
  {
    id: 1,
    name: "Chic Classic Burger",
    description: "Pão brioche, hambúrguer artesanal, queijo, alface, tomate e molho especial.",
    category: "Hambúrgueres",
    price: 36,
    image: ""
  },
  {
    id: 2,
    name: "Osasco Trufado",
    description: "Hambúrguer artesanal, queijo, cebola caramelizada e maionese trufada.",
    category: "Hambúrgueres",
    price: 44,
    image: ""
  },
  {
    id: 3,
    name: "Chic Crispy Chicken",
    description: "Frango crocante, queijo, alface fresca e molho especial da casa.",
    category: "Hambúrgueres",
    price: 34,
    image: ""
  },
  {
    id: 4,
    name: "Batata Rústica com Alecrim",
    description: "Batatas douradas e crocantes com toque de alecrim.",
    category: "Acompanhamentos",
    price: 22,
    image: ""
  },
  {
    id: 5,
    name: "Onion Rings Crocantes",
    description: "Anéis de cebola empanados e crocantes.",
    category: "Acompanhamentos",
    price: 24,
    image: ""
  },
  {
    id: 6,
    name: "Refrigerante Lata",
    description: "Bebida gelada em lata.",
    category: "Bebidas",
    price: 7.5,
    image: ""
  },
  {
    id: 7,
    name: "Água Mineral com Gás",
    description: "Água mineral gaseificada.",
    category: "Bebidas",
    price: 5,
    image: ""
  }
];

const ORDER_STATUSES = [
  "recebido",
  "preparando",
  "enviado",
  "entregue"
];

const STATUS_LABELS = {
  recebido: "Pedido recebido",
  preparando: "Em preparação",
  enviado: "Saiu para entrega",
  entregue: "Pedido entregue"
};

let cart = readStorage(CART_KEY, []);
let activeOrder = null;
let selectedRating = 5;
let selectedCategory = "Todos";
let lastOrderMessage = "";
let scrollTicking = false;

/* =========================================================
   UTILITÁRIOS
========================================================= */

function readStorage(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
}

function saveStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.error("Não foi possível salvar os dados:", error);
  }
}

function money(value) {
  return Number(value || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL"
  });
}

function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[character]);
}

function generateId() {
  if (window.crypto && crypto.randomUUID) {
    return crypto.randomUUID();
  }

  return "CHIC-" + Date.now().toString(36).toUpperCase();
}

function saveCart() {
  saveStorage(CART_KEY, cart);
}

function getProduct(id) {
  return ITENS.find(item => item.id === Number(id));
}

function getCartQuantity() {
  return cart.reduce((total, item) => total + item.quantity, 0);
}

function getSubtotal() {
  return cart.reduce((total, item) => {
    const product = getProduct(item.id);
    return total + (product ? product.price * item.quantity : 0);
  }, 0);
}

function getDeliveryFee() {
  const orderType = $("#orderType")?.value;
  return orderType === "retirada" ? 0 : DELIVERY_FEE;
}

function getTotal() {
  return getSubtotal() + (cart.length ? getDeliveryFee() : 0);
}

function notify(message) {
  let toast = $("#siteToast");

  if (!toast) {
    toast = document.createElement("div");
    toast.id = "siteToast";
    toast.className = "site-toast";
    document.body.appendChild(toast);
  }

  toast.textContent = message;
  toast.classList.add("active");

  clearTimeout(notify.timeout);
  notify.timeout = setTimeout(() => {
    toast.classList.remove("active");
  }, 2600);
}

/* =========================================================
   MENU E PRODUTOS
========================================================= */

function renderCategories() {
  const container = $("#categoryFilters");
  if (!container) return;

  const categories = [
    "Todos",
    ...new Set(ITENS.map(item => item.category))
  ];

  container.innerHTML = categories.map(category => `
    <button
      type="button"
      class="category-filter ${category === selectedCategory ? "active" : ""}"
      data-category="${escapeHTML(category)}"
    >
      ${escapeHTML(category)}
    </button>
  `).join("");

  $$(".category-filter", container).forEach(button => {
    button.addEventListener("click", () => {
      selectedCategory = button.dataset.category;
      renderCategories();
      renderMenu();
    });
  });
}

function renderMenu() {
  const grid = $("#menuGrid");
  if (!grid) return;

  const products = selectedCategory === "Todos"
    ? ITENS
    : ITENS.filter(item => item.category === selectedCategory);

  if (!products.length) {
    grid.innerHTML = "<p>Nenhum produto encontrado.</p>";
    return;
  }

  grid.innerHTML = products.map(item => `
    <article class="menu-card" data-product-id="${item.id}">
      <div class="menu-card-image">
        ${
          item.image
            ? `<img src="${escapeHTML(item.image)}" alt="${escapeHTML(item.name)}" loading="lazy">`
            : `<div class="product-image-placeholder">
                <span>OSASCO</span>
                <strong>CHIC</strong>
              </div>`
        }
      </div>

      <div class="menu-card-content">
        <span class="menu-card-category">${escapeHTML(item.category)}</span>
        <h3>${escapeHTML(item.name)}</h3>
        <p>${escapeHTML(item.description)}</p>

        <div class="menu-card-bottom">
          <strong>${money(item.price)}</strong>
          <button
            type="button"
            class="btn-add-cart"
            data-add="${item.id}"
            aria-label="Adicionar ${escapeHTML(item.name)} ao carrinho"
          >
            <span>Adicionar</span>
            <span aria-hidden="true">+</span>
          </button>
        </div>
      </div>
    </article>
  `).join("");

  $$("[data-add]", grid).forEach(button => {
    button.addEventListener("click", () => {
      addToCart(Number(button.dataset.add), button);
    });
  });

  observeRevealElements();
}

function addToCart(id, button) {
  const product = getProduct(id);
  if (!product) return;

  const existing = cart.find(item => item.id === id);

  if (existing) {
    existing.quantity += 1;
  } else {
    cart.push({ id, quantity: 1 });
  }

  saveCart();
  renderCart();

  if (button) {
    button.classList.add("added");
    button.innerHTML = "<span>Adicionado</span><span>✓</span>";

    setTimeout(() => {
      button.classList.remove("added");
      button.innerHTML = "<span>Adicionar</span><span>+</span>";
    }, 1100);
  }

  animateCartBadge();
  notify("Adicionado ao carrinho!");
}

function changeQuantity(id, amount) {
  const item = cart.find(product => product.id === id);
  if (!item) return;

  item.quantity += amount;

  if (item.quantity <= 0) {
    cart = cart.filter(product => product.id !== id);
  }

  saveCart();
  renderCart();
}

function removeFromCart(id) {
  cart = cart.filter(item => item.id !== id);
  saveCart();
  renderCart();
}

function renderCart() {
  cart = cart.filter(item =>
    getProduct(item.id) && Number(item.quantity) > 0
  );

  const list = $("#cartItemsList");
  const empty = $("#cartEmptyMsg");
  const footer = $("#cartFooterSummary");

  const quantity = getCartQuantity();
  const subtotal = getSubtotal();

  if (list) {
    if (!cart.length) {
      list.innerHTML = "";
    } else {
      list.innerHTML = cart.map(item => {
        const product = getProduct(item.id);
        if (!product) return "";

        return `
          <article class="cart-item">
            <div class="cart-item-info">
              <h4>${escapeHTML(product.name)}</h4>
              <span>${money(product.price)}</span>
            </div>

            <div class="cart-item-controls">
              <button type="button" data-minus="${item.id}" aria-label="Diminuir quantidade">−</button>
              <strong>${item.quantity}</strong>
              <button type="button" data-plus="${item.id}" aria-label="Aumentar quantidade">+</button>
            </div>

            <button
              type="button"
              class="cart-remove"
              data-remove="${item.id}"
              aria-label="Remover ${escapeHTML(product.name)}"
            >×</button>
          </article>
        `;
      }).join("");
    }

    $$("[data-minus]", list).forEach(button => {
      button.addEventListener("click", () =>
        changeQuantity(Number(button.dataset.minus), -1)
      );
    });

    $$("[data-plus]", list).forEach(button => {
      button.addEventListener("click", () =>
        changeQuantity(Number(button.dataset.plus), 1)
      );
    });

    $$("[data-remove]", list).forEach(button => {
      button.addEventListener("click", () =>
        removeFromCart(Number(button.dataset.remove))
      );
    });
  }

  if (empty) empty.hidden = quantity > 0;
  if (footer) footer.hidden = quantity === 0;

  if ($("#cartSubtotal")) {
    $("#cartSubtotal").textContent = money(subtotal);
  }

  updateCartBadges();
  updateMobileCart();
  saveCart();
}

function updateCartBadges() {
  const quantity = getCartQuantity();

  const badge = $("#cartBadge");
  if (badge) {
    badge.textContent = quantity;
    badge.classList.toggle("has-items", quantity > 0);
  }

  const mobileCount = $("#mobileCartCount");
  if (mobileCount) mobileCount.textContent = quantity;
}

function updateMobileCart() {
  const bar = $("#mobileCartBar");
  const total = $("#mobileCartTotal");

  if (total) total.textContent = money(getTotal());
  if (bar) bar.classList.toggle("visible", getCartQuantity() > 0);
}

function animateCartBadge() {
  const badge = $("#cartBadge");
  if (!badge) return;

  badge.classList.remove("badge-bounce");
  void badge.offsetWidth;
  badge.classList.add("badge-bounce");
}

/* =========================================================
   ABERTURA E FECHAMENTO DO CARRINHO
========================================================= */

function openCart() {
  const overlay = $("#cartOverlay");
  const drawer = $("#cartDrawer");

  if (!overlay || !drawer) return;

  overlay.classList.add("active");
  drawer.classList.add("active");
  document.body.classList.add("no-scroll");

  showCartStep("cart");
  renderCart();
}

function closeCart() {
  $("#cartOverlay")?.classList.remove("active");
  $("#cartDrawer")?.classList.remove("active");

  if (!$$(".modal-overlay.active").length) {
    document.body.classList.remove("no-scroll");
  }
}

function showCartStep(step) {
  $$(".drawer-step").forEach(element => {
    element.classList.remove("active");
  });

  const target = $(`#step${step.charAt(0).toUpperCase()}${step.slice(1)}`);
  target?.classList.add("active");
}

function proceedToCheckout() {
  if (!cart.length) {
    notify("Seu carrinho está vazio.");
    return;
  }

  showCartStep("checkout");
  updateDeliveryFields();
  updateMobileCart();
}

function backToCart() {
  showCartStep("cart");
}

function backToCheckout() {
  showCartStep("checkout");
}

/* =========================================================
   ENTREGA E CEP
========================================================= */

function updateDeliveryFields() {
  const type = $("#orderType")?.value;
  const deliveryFields = $("#deliveryFields");

  if (deliveryFields) {
    deliveryFields.hidden = type !== "entrega";
  }

  const fee = $("#deliveryFee");
  if (fee) fee.textContent = money(getDeliveryFee());

  updateMobileCart();
}

async function searchCEP() {
  const cepInput = $("#cep");
  if (!cepInput) return;

  const cep = cepInput.value.replace(/\D/g, "");

  if (cep.length !== 8) {
    notify("Digite um CEP válido.");
    return;
  }

  try {
    const response = await fetch(`https://viacep.com.br/ws/${cep}/json/`);

    if (!response.ok) throw new Error("Erro na consulta");

    const data = await response.json();

    if (data.erro) {
      notify("CEP não encontrado.");
      return;
    }

    if ($("#addressStreet")) {
      $("#addressStreet").value = data.logradouro || "";
    }

    if ($("#addressNeighborhood")) {
      $("#addressNeighborhood").value = data.bairro || "";
    }

    notify("Endereço encontrado!");
    $("#addressNumber")?.focus();
  } catch {
    notify("Não foi possível consultar o CEP agora.");
  }
}

/* =========================================================
   CHECKOUT E VALIDAÇÃO
========================================================= */

function getOrderData() {
  const orderType = $("#orderType")?.value || "entrega";

  return {
    customer: {
      name: $("#customerName")?.value.trim() || "",
      phone: $("#customerPhone")?.value.trim() || ""
    },
    orderType,
    address: orderType === "entrega" ? {
      cep: $("#cep")?.value.trim() || "",
      street: $("#addressStreet")?.value.trim() || "",
      number: $("#addressNumber")?.value.trim() || "",
      complement: $("#addressComplement")?.value.trim() || "",
      neighborhood: $("#addressNeighborhood")?.value.trim() || ""
    } : null,
    paymentMethod: $("#paymentMethod")?.value || "",
    changeFor: $("#changeFor")?.value || "",
    notes: $("#orderNotes")?.value.trim() || "",
    items: cart.map(item => {
      const product = getProduct(item.id);
      return {
        id: item.id,
        name: product.name,
        price: product.price,
        quantity: item.quantity
      };
    }),
    subtotal: getSubtotal(),
    deliveryFee: getDeliveryFee(),
    total: getTotal()
  };
}

function setError(id, message) {
  const element = $(`#${id}`);
  if (!element) return;

  element.textContent = message;
  element.classList.toggle("visible", Boolean(message));
}

function clearCheckoutErrors() {
  [
    "errName",
    "errPhone",
    "errCep",
    "errStreet",
    "errNumber",
    "errPayment"
  ].forEach(id => setError(id, ""));
}

function validateCheckout() {
  clearCheckoutErrors();

  const data = getOrderData();
  let valid = true;

  if (data.customer.name.length < 2) {
    setError("errName", "Informe seu nome.");
    valid = false;
  }

  const phone = data.customer.phone.replace(/\D/g, "");

  if (phone.length < 10 || phone.length > 11) {
    setError("errPhone", "Informe um telefone válido com DDD.");
    valid = false;
  }

  if (data.orderType === "entrega") {
    if (data.address.cep.replace(/\D/g, "").length !== 8) {
      setError("errCep", "Informe um CEP válido.");
      valid = false;
    }

    if (!data.address.street) {
      setError("errStreet", "Informe a rua.");
      valid = false;
    }

    if (!data.address.number) {
      setError("errNumber", "Informe o número.");
      valid = false;
    }
  }

  if (!data.paymentMethod) {
    setError("errPayment", "Selecione uma forma de pagamento.");
    valid = false;
  }

  if (!cart.length) {
    notify("Adicione produtos antes de continuar.");
    valid = false;
  }

  return valid;
}

function renderSummary() {
  const container = $("#summaryReviewBox");
  if (!container) return;

  const data = getOrderData();

  const address = data.orderType === "entrega"
    ? `${data.address.street}, ${data.address.number} — ${data.address.neighborhood}`
    : "Retirada no estabelecimento";

  container.innerHTML = `
    <div class="summary-section">
      <h3>Seus produtos</h3>
      ${data.items.map(item => `
        <div class="summary-item">
          <span>${item.quantity}x ${escapeHTML(item.name)}</span>
          <strong>${money(item.price * item.quantity)}</strong>
        </div>
      `).join("")}
    </div>

    <div class="summary-section">
      <h3>Seus dados</h3>
      <p>${escapeHTML(data.customer.name)}</p>
      <p>${escapeHTML(data.customer.phone)}</p>
      <p>${escapeHTML(address)}</p>
    </div>

    <div class="summary-section">
      <h3>Pagamento</h3>
      <p>${escapeHTML(data.paymentMethod)}</p>
      ${data.changeFor ? `<p>Troco para: ${escapeHTML(data.changeFor)}</p>` : ""}
    </div>

    ${data.notes ? `
      <div class="summary-section">
        <h3>Observações</h3>
        <p>${escapeHTML(data.notes)}</p>
      </div>
    ` : ""}

    <div class="summary-total">
      <span>Subtotal</span>
      <strong>${money(data.subtotal)}</strong>
      <span>Entrega</span>
      <strong>${money(data.deliveryFee)}</strong>
      <span>Total</span>
      <strong>${money(data.total)}</strong>
    </div>
  `;
}

function reviewOrder() {
  if (!validateCheckout()) return;

  renderSummary();
  showCartStep("summary");
}

/* =========================================================
   PAGAMENTO DE TESTE E PEDIDOS LOCAIS
========================================================= */

function openPaymentModal() {
  const overlay = $("#paymentModalOverlay");

  if (!overlay) {
    fakePayment();
    return;
  }

  overlay.classList.add("active");
  document.body.classList.add("no-scroll");
}

function closePaymentModal() {
  $("#paymentModalOverlay")?.classList.remove("active");

  if (!$$(".modal-overlay.active").length) {
    document.body.classList.remove("no-scroll");
  }
}

function fakePayment() {
  if (!cart.length) {
    notify("Seu carrinho está vazio.");
    return;
  }

  const data = getOrderData();

  const order = {
    id: generateId(),
    ...data,
    status: "recebido",
    payment_status: "simulated",
    payment_test: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };

  const orders = readStorage(ORDERS_KEY, []);
  orders.unshift(order);

  saveStorage(ORDERS_KEY, orders);
  saveStorage(ACTIVE_ORDER_KEY, order.id);

  activeOrder = order;

  lastOrderMessage = buildWhatsAppMessage(order);

  cart = [];
  saveCart();
  renderCart();

  closePaymentModal();
  closeCart();

  resetCheckoutForm();

  notify("Pedido de teste criado com sucesso!");

  setTimeout(() => {
    openTracking();
  }, 350);
}

function resetCheckoutForm() {
  $("#checkoutForm")?.reset();
  updateDeliveryFields();
}

function getOrders() {
  return readStorage(ORDERS_KEY, []);
}

function saveOrder(updatedOrder) {
  const orders = getOrders();
  const index = orders.findIndex(order => order.id === updatedOrder.id);

  if (index >= 0) {
    orders[index] = updatedOrder;
  } else {
    orders.unshift(updatedOrder);
  }

  saveStorage(ORDERS_KEY, orders);
  saveStorage(ACTIVE_ORDER_KEY, updatedOrder.id);
  activeOrder = updatedOrder;
}

function loadSavedOrder() {
  const activeId = localStorage.getItem(ACTIVE_ORDER_KEY);
  if (!activeId) return null;

  const order = getOrders().find(item => item.id === activeId);

  activeOrder = order || null;
  return activeOrder;
}

/* =========================================================
   WHATSAPP
========================================================= */

function buildWhatsAppMessage(order) {
  const lines = [
    "*NOVO PEDIDO — OSASCO CHIC*",
    "",
    `Pedido: ${order.id}`,
    `Cliente: ${order.customer.name}`,
    `Telefone: ${order.customer.phone}`,
    "",
    "*PRODUTOS*",
    ...order.items.map(item =>
      `${item.quantity}x ${item.name} — ${money(item.price * item.quantity)}`
    ),
    "",
    `Subtotal: ${money(order.subtotal)}`,
    `Entrega: ${money(order.deliveryFee)}`,
    `*TOTAL: ${money(order.total)}*`,
    "",
    `Tipo: ${order.orderType === "entrega" ? "Entrega" : "Retirada"}`,
    `Pagamento: ${order.paymentMethod}`,
    order.address
      ? `Endereço: ${order.address.street}, ${order.address.number}, ${order.address.neighborhood}`
      : "",
    order.notes ? `Observações: ${order.notes}` : "",
    "",
    "_Pedido criado em modo de teste pelo site._"
  ];

  return lines.filter(Boolean).join("\n");
}

function openWhatsApp(message) {
  const url = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(message)}`;
  window.open(url, "_blank", "noopener,noreferrer");
}

function sendOrderToWhatsapp() {
  const order = activeOrder || loadSavedOrder();

  if (!order) {
    notify("Nenhum pedido encontrado.");
    return;
  }

  openWhatsApp(buildWhatsAppMessage(order));
}

/* =========================================================
   ACOMPANHAMENTO DO PEDIDO
========================================================= */

function openTracking() {
  loadSavedOrder();

  const overlay = $("#orderTrackingOverlay");
  if (overlay) {
    overlay.classList.add("active");
    document.body.classList.add("no-scroll");
  }

  renderTracking();
}

function closeTracking() {
  $("#orderTrackingOverlay")?.classList.remove("active");

  if (!$$(".modal-overlay.active").length) {
    document.body.classList.remove("no-scroll");
  }
}

function renderTracking() {
  const empty = $("#trackingEmpty");
  const content = $("#trackingContent");

  if (!activeOrder) {
    if (empty) empty.hidden = false;
    if (content) content.hidden = true;
    return;
  }

  if (empty) empty.hidden = true;
  if (content) content.hidden = false;

  if ($("#trackingOrderNumber")) {
    $("#trackingOrderNumber").textContent = activeOrder.id;
  }

  if ($("#trackingStatus")) {
    $("#trackingStatus").textContent =
      STATUS_LABELS[activeOrder.status] || "Pedido recebido";
  }

  $$(".tracking-step").forEach(step => {
    const status = step.dataset.status;
    const currentIndex = ORDER_STATUSES.indexOf(activeOrder.status);
    const stepIndex = ORDER_STATUSES.indexOf(status);

    step.classList.toggle("completed", stepIndex <= currentIndex);
    step.classList.toggle("current", stepIndex === currentIndex);
  });

  const receivedButton = $("#btnReceivedOrder");
  const reviewButton = $("#btnReviewOrderOpen");
  const advanceButton = $("#btnAdvanceTestStatus");

  if (receivedButton) {
    receivedButton.hidden = activeOrder.status !== "enviado";
  }

  if (reviewButton) {
    reviewButton.hidden = activeOrder.status !== "entregue";
  }

  if (advanceButton) {
    advanceButton.hidden = activeOrder.status === "entregue";
  }
}

function advanceTestStatus() {
  if (!activeOrder) {
    loadSavedOrder();
  }

  if (!activeOrder) {
    notify("Nenhum pedido ativo.");
    return;
  }

  const currentIndex = ORDER_STATUSES.indexOf(activeOrder.status);

  if (currentIndex >= ORDER_STATUSES.length - 1) {
    notify("O pedido já foi entregue.");
    return;
  }

  activeOrder.status = ORDER_STATUSES[currentIndex + 1];
  activeOrder.updated_at = new Date().toISOString();

  saveOrder(activeOrder);
  renderTracking();

  notify(`Status atualizado: ${STATUS_LABELS[activeOrder.status]}`);
}

function confirmReceivedOrder() {
  if (!activeOrder) return;

  activeOrder.status = "entregue";
  activeOrder.updated_at = new Date().toISOString();

  saveOrder(activeOrder);
  renderTracking();

  notify("Entrega confirmada. Obrigado!");
}

/* =========================================================
   AVALIAÇÕES LOCAIS
========================================================= */

function openReview() {
  if (!activeOrder || activeOrder.status !== "entregue") {
    notify("A avaliação fica disponível após a entrega.");
    return;
  }

  selectedRating = 5;

  const ratingInput = $("#reviewRating");
  if (ratingInput) ratingInput.value = selectedRating;

  updateReviewStars();

  $("#reviewModalOverlay")?.classList.add("active");
}

function closeReview() {
  $("#reviewModalOverlay")?.classList.remove("active");

  if (!$$(".modal-overlay.active").length) {
    document.body.classList.remove("no-scroll");
  }
}

function updateReviewStars() {
  $$("[data-stars]").forEach(button => {
    const value = Number(button.dataset.stars);
    button.classList.toggle("active", value <= selectedRating);
  });
}

function submitReview(event) {
  event?.preventDefault();

  if (!activeOrder || activeOrder.status !== "entregue") {
    notify("Não foi possível enviar a avaliação.");
    return;
  }

  const description = $("#reviewDescription")?.value.trim() || "";

  const reviews = readStorage(REVIEWS_KEY, []);

  reviews.unshift({
    id: generateId(),
    orderId: activeOrder.id,
    rating: selectedRating,
    description,
    created_at: new Date().toISOString()
  });

  saveStorage(REVIEWS_KEY, reviews);

  activeOrder.reviewed = true;
  saveOrder(activeOrder);

  closeReview();
  closeTracking();

  $("#reviewForm")?.reset();

  notify("Obrigado pela sua avaliação!");
}

/* =========================================================
   MENU MOBILE
========================================================= */

function setupMobileMenu() {
  const toggle = $("#menuToggle");
  const nav = $(".nav-list");

  if (!toggle || !nav) return;

  toggle.addEventListener("click", () => {
    const opened = nav.classList.toggle("active");

    toggle.classList.toggle("active", opened);
    toggle.setAttribute("aria-expanded", String(opened));
    document.body.classList.toggle("menu-open", opened);
  });

  $$(".nav-list a").forEach(link => {
    link.addEventListener("click", () => {
      nav.classList.remove("active");
      toggle.classList.remove("active");
      toggle.setAttribute("aria-expanded", "false");
      document.body.classList.remove("menu-open");
    });
  });
}

/* =========================================================
   FAQ
========================================================= */

function setupFAQ() {
  $$(".faq-question").forEach(button => {
    button.addEventListener("click", () => {
      const item = button.closest(".faq-item");
      if (!item) return;

      const wasOpen = item.classList.contains("active");

      $$(".faq-item").forEach(other => {
        other.classList.remove("active");
        const question = $(".faq-question", other);
        question?.setAttribute("aria-expanded", "false");
      });

      if (!wasOpen) {
        item.classList.add("active");
        button.setAttribute("aria-expanded", "true");
      }
    });
  });
}

/* =========================================================
   REVEAL DE ELEMENTOS
========================================================= */

let revealObserver;

function observeRevealElements() {
  const elements = $$("[data-reveal], [data-reveal-text], .menu-card");

  if (!("IntersectionObserver" in window)) {
    elements.forEach(element => element.classList.add("revealed"));
    return;
  }

  if (!revealObserver) {
    revealObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add("revealed");
          revealObserver.unobserve(entry.target);
        }
      });
    }, {
      threshold: 0.12,
      rootMargin: "0px 0px -35px 0px"
    });
  }

  elements.forEach(element => {
    if (!element.classList.contains("revealed")) {
      revealObserver.observe(element);
    }
  });
}

/* =========================================================
   EXPERIÊNCIA INTERATIVA DO HAMBÚRGUER
========================================================= */

function updateBurgerExperience() {
  const section = $("#experiencia-burger");
  if (!section) return;

  const rect = section.getBoundingClientRect();
  const scrollable = section.offsetHeight - window.innerHeight;

  if (scrollable <= 0) return;

  const progress = Math.max(
    0,
    Math.min(1, -rect.top / scrollable)
  );

  section.style.setProperty("--burger-progress", progress);

  const layers = $$(".burger-layer", section);
  const descriptions = $$(".burger-ingredient", section);

  layers.forEach((layer, index) => {
    const total = Math.max(layers.length - 1, 1);
    const position = progress * total;
    const distance = Math.abs(index - position);

    const spread = Math.max(0, 1 - distance / 1.25);
    const offset = (index - (layers.length - 1) / 2) * 58 * spread;

    layer.style.setProperty("--layer-offset", `${offset}px`);
    layer.style.setProperty("--layer-scale", String(1 + spread * 0.035));
    layer.classList.toggle("layer-active", distance < 0.65);
  });

  descriptions.forEach((description, index) => {
    const threshold = index / Math.max(descriptions.length, 1);
    const active = progress >= threshold && progress < threshold + 0.28;

    description.classList.toggle("active", active);
  });

  section.classList.toggle("burger-assembled", progress > 0.88);
}

/* =========================================================
   COMO FUNCIONA — PASSOS PROGRESSIVOS
========================================================= */

function updateHowItWorks() {
  const section = $("#como-funciona");
  if (!section) return;

  const steps = $$(".how-step", section);
  if (!steps.length) return;

  const rect = section.getBoundingClientRect();
  const range = Math.max(section.offsetHeight - window.innerHeight, 1);

  const progress = Math.max(0, Math.min(1, -rect.top / range));
  const activeIndex = Math.min(
    steps.length - 1,
    Math.floor(progress * steps.length)
  );

  steps.forEach((step, index) => {
    step.classList.toggle("active", index === activeIndex);
    step.classList.toggle("completed", index < activeIndex);
  });

  section.style.setProperty("--steps-progress", `${progress * 100}%`);
}

/* =========================================================
   PROGRESSO DE ROLAGEM E EFEITOS
========================================================= */

function updateScrollEffects() {
  const scrollTop = window.scrollY;
  const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
  const progress = maxScroll > 0 ? scrollTop / maxScroll : 0;

  let bar = $("#scrollProgress");

  if (!bar) {
    bar = document.createElement("div");
    bar.id = "scrollProgress";
    bar.className = "page-progress";
    document.body.appendChild(bar);
  }

  bar.style.transform = `scaleX(${progress})`;

  updateBurgerExperience();
  updateHowItWorks();

  const hero = $(".hero");
  if (hero && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    hero.style.setProperty(
      "--hero-parallax",
      `${Math.min(scrollTop * 0.12, 90)}px`
    );
  }

  scrollTicking = false;
}

function onScroll() {
  if (scrollTicking) return;

  scrollTicking = true;
  requestAnimationFrame(updateScrollEffects);
}

/* =========================================================
   NAVEGAÇÃO E BOTÕES
========================================================= */

function setupButtons() {
  $("#btnCartOpen")?.addEventListener("click", openCart);
  $("#btnCloseCart")?.addEventListener("click", closeCart);
  $("#cartOverlay")?.addEventListener("click", event => {
    if (event.target.id === "cartOverlay") closeCart();
  });

  $("#btnMobileViewCart")?.addEventListener("click", openCart);

  $("#btnProceedToCheckout")?.addEventListener("click", proceedToCheckout);
  $("#btnBackToCart")?.addEventListener("click", backToCart);
  $("#btnReviewOrder")?.addEventListener("click", reviewOrder);
  $("#btnBackToCheckout")?.addEventListener("click", backToCheckout);
  $("#btnFinalPay")?.addEventListener("click", openPaymentModal);

  $("#btnFakePayment")?.addEventListener("click", fakePayment);
  $("#btnSendWhatsappFinal")?.addEventListener("click", sendOrderToWhatsapp);

  $("#btnMyOrder")?.addEventListener("click", openTracking);
  $("#btnCloseTracking")?.addEventListener("click", closeTracking);
  $("#btnAdvanceTestStatus")?.addEventListener("click", advanceTestStatus);
  $("#btnReceivedOrder")?.addEventListener("click", confirmReceivedOrder);
  $("#btnReviewOrderOpen")?.addEventListener("click", openReview);

  $("#btnCloseReview")?.addEventListener("click", closeReview);
  $("#reviewForm")?.addEventListener("submit", submitReview);

  $("#paymentModalOverlay")?.addEventListener("click", event => {
    if (event.target.id === "paymentModalOverlay") closePaymentModal();
  });

  $("#orderTrackingOverlay")?.addEventListener("click", event => {
    if (event.target.id === "orderTrackingOverlay") closeTracking();
  });

  $("#reviewModalOverlay")?.addEventListener("click", event => {
    if (event.target.id === "reviewModalOverlay") closeReview();
  });

  $("#orderType")?.addEventListener("change", updateDeliveryFields);

  $("#cep")?.addEventListener("blur", () => {
    const value = $("#cep")?.value.replace(/\D/g, "");
    if (value?.length === 8) searchCEP();
  });

  $$("[data-stars]").forEach(button => {
    button.addEventListener("click", () => {
      selectedRating = Number(button.dataset.stars);

      if ($("#reviewRating")) {
        $("#reviewRating").value = selectedRating;
      }

      updateReviewStars();
    });
  });

  $("#btnGoMenu")?.addEventListener("click", () => {
    closeCart();
    $("#cardapio")?.scrollIntoView({ behavior: "smooth" });
  });

  $("#btnMyOrderReview")?.addEventListener("click", openTracking);
}

/* =========================================================
   ATALHOS DE TECLADO E ACESSIBILIDADE
========================================================= */

function setupAccessibility() {
  document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      closeCart();
      closePaymentModal();
      closeTracking();
      closeReview();

      $(".nav-list")?.classList.remove("active");
      document.body.classList.remove("menu-open");
    }
  });

  $$("a[href^='#']").forEach(link => {
    link.addEventListener("click", event => {
      const target = $(link.getAttribute("href"));
      if (!target) return;

      event.preventDefault();
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });
}

/* =========================================================
   FORMATAÇÃO DE TELEFONE
========================================================= */

function setupPhoneMask() {
  const input = $("#customerPhone");
  if (!input) return;

  input.addEventListener("input", () => {
    let value = input.value.replace(/\D/g, "").slice(0, 11);

    if (value.length > 10) {
      value = value.replace(/^(\d{2})(\d{5})(\d{4})$/, "($1) $2-$3");
    } else if (value.length > 6) {
      value = value.replace(/^(\d{2})(\d{4})(\d{0,4})$/, "($1) $2-$3");
    } else if (value.length > 2) {
      value = value.replace(/^(\d{2})(\d+)/, "($1) $2");
    }

    input.value = value;
  });
}

function setupCepMask() {
  const input = $("#cep");
  if (!input) return;

  input.addEventListener("input", () => {
    let value = input.value.replace(/\D/g, "").slice(0, 8);

    if (value.length > 5) {
      value = value.replace(/^(\d{5})(\d{1,3})$/, "$1-$2");
    }

    input.value = value;
  });
}

/* =========================================================
   INICIALIZAÇÃO
========================================================= */

function initializeSite() {
  renderCategories();
  renderMenu();

  cart = cart.filter(item =>
    getProduct(item.id) && Number(item.quantity) > 0
  );

  saveCart();
  renderCart();

  setupMobileMenu();
  setupFAQ();
  setupButtons();
  setupAccessibility();
  setupPhoneMask();
  setupCepMask();

  observeRevealElements();

  loadSavedOrder();
  renderTracking();

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);

  updateScrollEffects();
  updateDeliveryFields();

  document.body.classList.add("site-ready");
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initializeSite);
} else {
  initializeSite();
}
