/* =========================================================
   OSASCO CHIC — SCRIPT PRINCIPAL
   Sistema local: sem Supabase e sem cobrança real.
   ========================================================= */

"use strict";

/* =========================
   CONFIGURAÇÕES
========================= */

const CONFIG = {
    whatsapp: "551145650990",
    deliveryFee: 8,
    storage: {
        cart: "osasco_chic_cart",
        orders: "osasco_chic_test_orders",
        activeOrder: "osasco_chic_active_order",
        reviews: "osasco_chic_reviews"
    }
};

const $ = (selector, parent = document) =>
    parent.querySelector(selector);

const $$ = (selector, parent = document) =>
    [...parent.querySelectorAll(selector)];

const money = value =>
    Number(value || 0).toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL"
    });

const safeJSON = (value, fallback) => {
    try {
        return JSON.parse(value) ?? fallback;
    } catch {
        return fallback;
    }
};

const readStorage = (key, fallback) =>
    safeJSON(localStorage.getItem(key), fallback);

const writeStorage = (key, value) =>
    localStorage.setItem(key, JSON.stringify(value));

const escapeHTML = value =>
    String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);

/* =========================
   PRODUTOS
========================= */

const PRODUCTS = [
    {
        id: "classic",
        name: "Chic Classic Burger",
        category: "Hambúrgueres",
        description: "Pão brioche, hambúrguer artesanal, queijo cheddar, alface e molho especial.",
        price: 36,
        image: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=900&auto=format&fit=crop&q=85",
        tag: "Mais pedido"
    },
    {
        id: "trufado",
        name: "Osasco Trufado",
        category: "Hambúrgueres",
        description: "Hambúrguer artesanal, queijo, cebola caramelizada e maionese trufada.",
        price: 44,
        image: "https://images.unsplash.com/photo-1553979459-d2229ba7433a?w=900&auto=format&fit=crop&q=85",
        tag: "Especial"
    },
    {
        id: "crispy",
        name: "Chic Crispy Chicken",
        category: "Hambúrgueres",
        description: "Frango crocante, queijo, alface fresca e molho cremoso da casa.",
        price: 34,
        image: "https://images.unsplash.com/photo-1606755962773-d324e0a13086?w=900&auto=format&fit=crop&q=85",
        tag: ""
    },
    {
        id: "batata",
        name: "Batata Rústica",
        category: "Acompanhamentos",
        description: "Batatas douradas com alecrim e temperos especiais.",
        price: 22,
        image: "https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=900&auto=format&fit=crop&q=85",
        tag: ""
    },
    {
        id: "onion",
        name: "Onion Rings",
        category: "Acompanhamentos",
        description: "Anéis de cebola empanados, crocantes por fora e macios por dentro.",
        price: 24,
        image: "https://images.unsplash.com/photo-1639024471283-03518883512d?w=900&auto=format&fit=crop&q=85",
        tag: ""
    },
    {
        id: "refri",
        name: "Refrigerante Lata",
        category: "Bebidas",
        description: "Refrigerante gelado em lata.",
        price: 7.5,
        image: "https://images.unsplash.com/photo-1581636625402-29b2a704ef13?w=900&auto=format&fit=crop&q=85",
        tag: ""
    },
    {
        id: "agua",
        name: "Água com Gás",
        category: "Bebidas",
        description: "Água mineral com gás, bem gelada.",
        price: 5,
        image: "https://images.unsplash.com/photo-1523362628745-0c100150b504?w=900&auto=format&fit=crop&q=85",
        tag: ""
    }
];

/* =========================
   ESTADO
========================= */

let cart = readStorage(CONFIG.storage.cart, []);
let orders = readStorage(CONFIG.storage.orders, []);
let reviews = readStorage(CONFIG.storage.reviews, []);
let activeOrder = readStorage(CONFIG.storage.activeOrder, null);

let selectedCategory = "all";
let currentRating = 0;

function saveCart() {
    writeStorage(CONFIG.storage.cart, cart);
}

function saveOrders() {
    writeStorage(CONFIG.storage.orders, orders);
}

function saveReviews() {
    writeStorage(CONFIG.storage.reviews, reviews);
}

/* =========================
   NOTIFICAÇÕES
========================= */

function notify(message) {
    let toast = $("#chicToast");

    if (!toast) {
        toast = document.createElement("div");
        toast.id = "chicToast";
        toast.className = "chic-toast";
        document.body.appendChild(toast);
    }

    toast.textContent = message;
    toast.classList.add("show");

    clearTimeout(toast.hideTimer);

    toast.hideTimer = setTimeout(() => {
        toast.classList.remove("show");
    }, 2800);
}

/* =========================
   PRODUTOS NA TELA
========================= */

function renderProducts() {
    const grid = $("#menuGrid");
    if (!grid) return;

    const filtered = selectedCategory === "all"
        ? PRODUCTS
        : PRODUCTS.filter(product =>
            product.category === selectedCategory
        );

    grid.innerHTML = filtered.map(product => `
        <article class="menu-card" data-product-id="${product.id}">
            <div class="menu-card-image">
                <img
                    src="${product.image}"
                    alt="${escapeHTML(product.name)}"
                    loading="lazy"
                    onerror="this.onerror=null;this.src='https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=900&auto=format&fit=crop&q=80';"
                >
                ${product.tag ? `<span class="product-tag">${escapeHTML(product.tag)}</span>` : ""}
            </div>

            <div class="menu-card-content">
                <span class="product-category">${escapeHTML(product.category)}</span>
                <h3>${escapeHTML(product.name)}</h3>
                <p>${escapeHTML(product.description)}</p>

                <div class="menu-card-bottom">
                    <strong>${money(product.price)}</strong>
                    <button
                        type="button"
                        class="btn btn-primary add-product-btn"
                        data-add-product="${product.id}"
                        aria-label="Adicionar ${escapeHTML(product.name)} ao carrinho"
                    >
                        <span>Adicionar</span>
                        <span aria-hidden="true">+</span>
                    </button>
                </div>
            </div>
        </article>
    `).join("");
}

function setupCategoryFilters() {
    const filters = $("#categoryFilters");
    if (!filters) return;

    filters.addEventListener("click", event => {
        const button = event.target.closest("[data-category]");
        if (!button) return;

        selectedCategory = button.dataset.category;

        $$("[data-category]", filters).forEach(item => {
            item.classList.toggle("active", item === button);
            item.setAttribute(
                "aria-pressed",
                item === button ? "true" : "false"
            );
        });

        renderProducts();
    });
}

/* =========================
   CARRINHO
========================= */

function addToCart(productId) {
    const product = PRODUCTS.find(item => item.id === productId);
    if (!product) return;

    const existing = cart.find(item => item.id === productId);

    if (existing) {
        existing.quantity += 1;
    } else {
        cart.push({
            id: product.id,
            name: product.name,
            price: product.price,
            image: product.image,
            quantity: 1
        });
    }

    saveCart();
    renderCart();
    notify(`${product.name} adicionado ao carrinho.`);
}

function changeQuantity(productId, change) {
    const item = cart.find(product => product.id === productId);
    if (!item) return;

    item.quantity += change;

    if (item.quantity <= 0) {
        cart = cart.filter(product => product.id !== productId);
    }

    saveCart();
    renderCart();
}

function removeFromCart(productId) {
    cart = cart.filter(item => item.id !== productId);
    saveCart();
    renderCart();
}

function getSubtotal() {
    return cart.reduce(
        (total, item) => total + item.price * item.quantity,
        0
    );
}

function getCartCount() {
    return cart.reduce((total, item) => total + item.quantity, 0);
}

function renderCart() {
    const list = $("#cartItemsList");
    const empty = $("#cartEmptyMsg");
    const footer = $("#cartFooterSummary");
    const subtotalElement = $("#cartSubtotal");

    const count = getCartCount();
    const subtotal = getSubtotal();

    if (list) {
        list.innerHTML = cart.map(item => `
            <article class="cart-item">
                <img
                    class="cart-item-image"
                    src="${item.image}"
                    alt="${escapeHTML(item.name)}"
                >

                <div class="cart-item-info">
                    <h4>${escapeHTML(item.name)}</h4>
                    <strong>${money(item.price * item.quantity)}</strong>

                    <div class="cart-item-controls">
                        <button
                            type="button"
                            class="cart-qty-btn"
                            data-cart-minus="${item.id}"
                            aria-label="Diminuir quantidade"
                        >−</button>

                        <span class="cart-qty">${item.quantity}</span>

                        <button
                            type="button"
                            class="cart-qty-btn"
                            data-cart-plus="${item.id}"
                            aria-label="Aumentar quantidade"
                        >+</button>
                    </div>
                </div>

                <button
                    type="button"
                    class="cart-remove"
                    data-cart-remove="${item.id}"
                    aria-label="Remover ${escapeHTML(item.name)}"
                >×</button>
            </article>
        `).join("");
    }

    if (empty) empty.hidden = count > 0;
    if (footer) footer.hidden = count === 0;
    if (subtotalElement) subtotalElement.textContent = money(subtotal);

    $$("[data-cart-count]").forEach(element => {
        element.textContent = count;
    });

    const mobileBar = $(".mobile-cart-bar");
    if (mobileBar) {
        mobileBar.classList.toggle("visible", count > 0);
    }

    const mobileTotal = $("[data-mobile-cart-total]");
    if (mobileTotal) mobileTotal.textContent = money(subtotal);

    const mobileCount = $("[data-mobile-cart-count]");
    if (mobileCount) mobileCount.textContent = count;
}

function setupCartEvents() {
    document.addEventListener("click", event => {
        const add = event.target.closest("[data-add-product]");
        if (add) {
            addToCart(add.dataset.addProduct);
            return;
        }

        const plus = event.target.closest("[data-cart-plus]");
        if (plus) {
            changeQuantity(plus.dataset.cartPlus, 1);
            return;
        }

        const minus = event.target.closest("[data-cart-minus]");
        if (minus) {
            changeQuantity(minus.dataset.cartMinus, -1);
            return;
        }

        const remove = event.target.closest("[data-cart-remove]");
        if (remove) {
            removeFromCart(remove.dataset.cartRemove);
        }
    });
}

/* =========================
   ABRIR E FECHAR CARRINHO
========================= */

function openCart() {
    $("#cartDrawer")?.classList.add("active");
    $("#cartOverlay")?.classList.add("active");
    document.body.classList.add("cart-open");
}

function closeCart() {
    $("#cartDrawer")?.classList.remove("active");
    $("#cartOverlay")?.classList.remove("active");
    document.body.classList.remove("cart-open");
}

function showCartStep(step) {
    ["stepCart", "stepCheckout", "stepSummary"].forEach(id => {
        const element = document.getElementById(id);
        if (element) element.hidden = id !== step;
    });
}

function setupCartOpening() {
    $$("[data-open-cart]").forEach(button => {
        button.addEventListener("click", openCart);
    });

    $("#cartOverlay")?.addEventListener("click", closeCart);

    $$("[data-close-cart]").forEach(button => {
        button.addEventListener("click", closeCart);
    });

    $("#btnContinueShopping")?.addEventListener("click", closeCart);
    $("#btnGoMenu")?.addEventListener("click", () => {
        closeCart();
        $("#cardapio")?.scrollIntoView({ behavior: "smooth" });
    });

    $("#btnProceedToCheckout")?.addEventListener("click", () => {
        if (!cart.length) {
            notify("Adicione algum produto antes de continuar.");
            return;
        }

        showCartStep("stepCheckout");
    });
}

/* =========================
   ENTREGA E RETIRADA
========================= */

function getOrderType() {
    const selected = $('input[name="orderType"]:checked');

    if (selected) return selected.value;

    const select = $("#orderType");
    return select?.value || "retirada";
}

function updateDeliveryFields() {
    const delivery = getOrderType() === "delivery";

    const fields = [
        "#deliveryFields",
        "#deliveryAddressFields",
        ".delivery-fields",
        "[data-delivery-fields]"
    ];

    fields.forEach(selector => {
        const element = $(selector);
        if (element) {
            element.hidden = !delivery;
            element.classList.toggle("active", delivery);
        }
    });

    $$("[data-delivery-required]").forEach(input => {
        input.required = delivery;
    });

    const feeElements = $$("[data-delivery-fee]");
    feeElements.forEach(element => {
        element.textContent = money(delivery ? CONFIG.deliveryFee : 0);
    });
}

function setupOrderType() {
    $$('input[name="orderType"]').forEach(input => {
        input.addEventListener("change", updateDeliveryFields);
    });

    $("#orderType")?.addEventListener("change", updateDeliveryFields);

    updateDeliveryFields();
}

function getFieldValue(...selectors) {
    for (const selector of selectors) {
        const element = $(selector);
        if (element) return element.value.trim();
    }

    return "";
}

function getCheckoutData() {
    const type = getOrderType();

    const data = {
        name: getFieldValue("#customerName", '[name="customerName"]'),
        phone: getFieldValue("#customerPhone", '[name="customerPhone"]'),
        type,
        cep: getFieldValue("#customerCep", "#deliveryCep", '[name="cep"]'),
        street: getFieldValue("#customerAddress", "#deliveryStreet", '[name="address"]'),
        number: getFieldValue("#customerNumber", "#deliveryNumber", '[name="number"]'),
        complement: getFieldValue("#customerComplement", "#deliveryComplement", '[name="complement"]'),
        neighborhood: getFieldValue("#customerNeighborhood", "#deliveryNeighborhood", '[name="neighborhood"]'),
        city: getFieldValue("#customerCity", "#deliveryCity", '[name="city"]'),
        payment: getFieldValue("#paymentMethod", '[name="paymentMethod"]'),
        changeFor: getFieldValue("#changeFor", '[name="changeFor"]'),
        notes: getFieldValue("#orderNotes", '[name="orderNotes"]')
    };

    return data;
}

function validateCheckout(data) {
    if (!data.name || !data.phone) {
        notify("Informe seu nome e telefone.");
        return false;
    }

    if (data.type === "delivery") {
        if (
            !data.cep ||
            !data.street ||
            !data.number ||
            !data.neighborhood ||
            !data.city
        ) {
            notify("Preencha o CEP e o endereço completo para entrega.");
            return false;
        }
    }

    if (!data.payment) {
        notify("Selecione uma forma de pagamento.");
        return false;
    }

    return true;
}

/* =========================
   RESUMO DO PEDIDO
========================= */

function calculateTotal(data) {
    const subtotal = getSubtotal();
    const fee = data.type === "delivery" ? CONFIG.deliveryFee : 0;

    return {
        subtotal,
        fee,
        total: subtotal + fee
    };
}

function renderOrderSummary(data) {
    const box = $("#summaryReviewBox");
    if (!box) return;

    const totals = calculateTotal(data);

    const address = data.type === "delivery"
        ? `
            <p><strong>Endereço:</strong> ${escapeHTML(data.street)}, ${escapeHTML(data.number)}</p>
            ${data.complement ? `<p><strong>Complemento:</strong> ${escapeHTML(data.complement)}</p>` : ""}
            <p><strong>Bairro:</strong> ${escapeHTML(data.neighborhood)}</p>
            <p><strong>Cidade:</strong> ${escapeHTML(data.city)}</p>
            <p><strong>CEP:</strong> ${escapeHTML(data.cep)}</p>
        `
        : `<p><strong>Retirada:</strong> Buscar no estabelecimento.</p>`;

    box.innerHTML = `
        <div class="summary-section">
            <h3>Seus dados</h3>
            <p><strong>Nome:</strong> ${escapeHTML(data.name)}</p>
            <p><strong>Telefone:</strong> ${escapeHTML(data.phone)}</p>
            <p><strong>Tipo:</strong> ${data.type === "delivery" ? "Entrega" : "Retirada"}</p>
            ${address}
        </div>

        <div class="summary-section">
            <h3>Seu pedido</h3>
            ${cart.map(item => `
                <div class="summary-product">
                    <span>${item.quantity}× ${escapeHTML(item.name)}</span>
                    <strong>${money(item.price * item.quantity)}</strong>
                </div>
            `).join("")}
        </div>

        <div class="summary-section">
            <h3>Pagamento</h3>
            <p>${escapeHTML(data.payment)}</p>
            ${data.changeFor ? `<p><strong>Troco para:</strong> ${escapeHTML(data.changeFor)}</p>` : ""}
            ${data.notes ? `<p><strong>Observações:</strong> ${escapeHTML(data.notes)}</p>` : ""}
        </div>

        <div class="summary-total">
            <div><span>Subtotal</span><strong>${money(totals.subtotal)}</strong></div>
            <div><span>Taxa de entrega</span><strong>${money(totals.fee)}</strong></div>
            <div class="summary-grand-total"><span>Total</span><strong>${money(totals.total)}</strong></div>
        </div>
    `;
}

/* =========================
   CHECKOUT
========================= */

let checkoutData = null;

function setupCheckout() {
    $("#checkoutForm")?.addEventListener("submit", event => {
        event.preventDefault();

        if (!cart.length) {
            notify("Seu carrinho está vazio.");
            return;
        }

        const data = getCheckoutData();

        if (!validateCheckout(data)) return;

        checkoutData = data;
        renderOrderSummary(data);
        showCartStep("stepSummary");
    });

    $("#btnFinalPay")?.addEventListener("click", () => {
        if (!checkoutData) {
            notify("Confira os dados do pedido.");
            return;
        }

        closeCart();

        $("#paymentModalOverlay")?.classList.add("active");
    });
}

/* =========================
   PAGAMENTO SIMULADO
========================= */

function createTestOrder() {
    if (!checkoutData || !cart.length) return null;

    const totals = calculateTotal(checkoutData);

    const order = {
        id: `CHIC-${Date.now().toString().slice(-8)}`,
        createdAt: new Date().toISOString(),
        customer: { ...checkoutData },
        items: cart.map(item => ({ ...item })),
        subtotal: totals.subtotal,
        deliveryFee: totals.fee,
        total: totals.total,
        status: "recebido",
        test: true
    };

    orders.unshift(order);
    activeOrder = order;

    saveOrders();
    writeStorage(CONFIG.storage.activeOrder, activeOrder);

    cart = [];
    saveCart();
    renderCart();

    return order;
}

function setupFakePayment() {
    $("#btnFakePayment")?.addEventListener("click", () => {
        if (!checkoutData || !cart.length) {
            notify("Não foi possível criar o pedido. Confira seu carrinho.");
            return;
        }

        const order = createTestOrder();
        if (!order) return;

        $("#paymentModalOverlay")?.classList.remove("active");

        checkoutData = null;
        showCartStep("stepCart");

        notify("Pedido de teste criado com sucesso!");

        openTracking(order);
    });

    $("#btnSendWhatsappFinal")?.addEventListener("click", () => {
        const order = activeOrder;
        if (!order) {
            notify("Nenhum pedido foi criado ainda.");
            return;
        }

        openWhatsAppForOrder(order);
    });
}

/* =========================
   WHATSAPP
========================= */

function openWhatsAppForOrder(order) {
    const customer = order.customer || {};

    const items = (order.items || [])
        .map(item => `${item.quantity}x ${item.name} — ${money(item.price * item.quantity)}`)
        .join("\n");

    const address = customer.type === "delivery"
        ? `${customer.street}, ${customer.number} - ${customer.neighborhood}, ${customer.city} - CEP ${customer.cep}`
        : "Retirada no estabelecimento";

    const message = [
        "Olá! Gostaria de confirmar meu pedido na Osasco Chic.",
        "",
        `Pedido: ${order.id}`,
        `Nome: ${customer.name}`,
        `Telefone: ${customer.phone}`,
        `Modalidade: ${customer.type === "delivery" ? "Entrega" : "Retirada"}`,
        address,
        "",
        "Itens:",
        items,
        "",
        `Total: ${money(order.total)}`,
        `Pagamento: ${customer.payment}`
    ].join("\n");

    window.open(
        `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(message)}`,
        "_blank",
        "noopener,noreferrer"
    );
}

/* =========================
   MEUS PEDIDOS
========================= */

function getLatestOrder() {
    const savedOrders = readStorage(CONFIG.storage.orders, []);
    return savedOrders[0] || null;
}

function openTracking(order = null) {
    const selectedOrder = order || getLatestOrder();

    const overlay = $("#orderTrackingOverlay");
    if (!overlay) return;

    overlay.classList.add("active");

    const empty = $("#trackingEmpty");
    const content = $("#trackingContent");

    if (!selectedOrder) {
        if (empty) empty.hidden = false;
        if (content) content.hidden = true;
        return;
    }

    if (empty) empty.hidden = true;
    if (content) content.hidden = false;

    const number = $("#trackingOrderNumber");
    const status = $("#trackingStatus");

    if (number) number.textContent = selectedOrder.id;
    if (status) status.textContent = getStatusLabel(selectedOrder.status);

    updateTrackingTimeline(selectedOrder.status);
}

function getStatusLabel(status) {
    const labels = {
        recebido: "Pedido recebido",
        preparando: "Preparando seu pedido",
        enviado: "Saiu para entrega",
        entregue: "Pedido entregue",
        cancelado: "Pedido cancelado"
    };

    return labels[status] || "Pedido recebido";
}

function updateTrackingTimeline(status) {
    const order = activeOrder || getLatestOrder();
    if (!order) return;

    const steps = ["recebido", "preparando", "enviado", "entregue"];
    const currentIndex = steps.indexOf(status);

    $$(".tracking-step").forEach(step => {
        const stepStatus = step.dataset.status;
        const index = steps.indexOf(stepStatus);

        step.classList.toggle(
            "completed",
            index !== -1 && index <= currentIndex
        );

        step.classList.toggle(
            "current",
            stepStatus === status
        );
    });
}

function setupTracking() {
    const openButtons = [
        "#btnMyOrder",
        "#btnMyOrderReview"
    ];

    openButtons.forEach(selector => {
        $(selector)?.addEventListener("click", () => {
            openTracking();
        });
    });

    $$("[data-open-tracking]").forEach(button => {
        button.addEventListener("click", () => openTracking());
    });

    $$("[data-close-tracking]").forEach(button => {
        button.addEventListener("click", () => {
            $("#orderTrackingOverlay")?.classList.remove("active");
        });
    });

    $("#btnAdvanceTestStatus")?.addEventListener("click", () => {
        const order = getLatestOrder();
        if (!order) {
            notify("Você ainda não tem pedidos.");
            return;
        }

        const steps = ["recebido", "preparando", "enviado", "entregue"];
        const index = steps.indexOf(order.status);

        if (index >= steps.length - 1) {
            notify("Este pedido já foi marcado como entregue.");
            return;
        }

        order.status = steps[index + 1];
        activeOrder = order;

        saveOrders();
        writeStorage(CONFIG.storage.activeOrder, activeOrder);

        const status = $("#trackingStatus");
        if (status) status.textContent = getStatusLabel(order.status);

        updateTrackingTimeline(order.status);
        notify("Status de teste atualizado.");
    });
}

/* =========================
   AVALIAÇÕES
========================= */

function setupReviews() {
    const stars = $("#reviewStars");
    if (!stars) return;

    stars.addEventListener("click", event => {
        const button = event.target.closest("[data-stars]");
        if (!button) return;

        currentRating = Number(button.dataset.stars);

        $$("[data-stars]", stars).forEach(star => {
            const active = Number(star.dataset.stars) <= currentRating;
            star.classList.toggle("active", active);
            star.setAttribute("aria-pressed", active ? "true" : "false");
        });

        const hidden = $("#reviewRating");
        if (hidden) hidden.value = currentRating;
    });

    $("#btnReviewOrderOpen")?.addEventListener("click", () => {
        const order = getLatestOrder();

        if (!order) {
            notify("Faça um pedido antes de avaliar.");
            return;
        }

        if (order.status !== "entregue") {
            notify("A avaliação estará disponível quando o pedido for entregue.");
            return;
        }

        $("#reviewModalOverlay")?.classList.add("active");
    });

    $$("[data-close-review]").forEach(button => {
        button.addEventListener("click", () => {
            $("#reviewModalOverlay")?.classList.remove("active");
        });
    });

    $("#reviewForm")?.addEventListener("submit", event => {
        event.preventDefault();

        if (!currentRating) {
            notify("Selecione uma nota de 1 a 5 estrelas.");
            return;
        }

        const description = $("#reviewDescription")?.value.trim() || "";

        reviews.unshift({
            id: Date.now(),
            rating: currentRating,
            description,
            createdAt: new Date().toISOString()
        });

        saveReviews();

        $("#reviewForm").reset();
        currentRating = 0;

        $$("[data-stars]", stars).forEach(star => {
            star.classList.remove("active");
            star.setAttribute("aria-pressed", "false");
        });

        $("#reviewModalOverlay")?.classList.remove("active");

        notify("Obrigado pela sua avaliação!");
    });
}

/* =========================
   FAQ
========================= */

function setupFAQ() {
    $$(".faq-question").forEach(question => {
        question.addEventListener("click", () => {
            const item = question.closest(".faq-item");
            if (!item) return;

            const answer = $(".faq-answer", item);
            const wasOpen = item.classList.contains("open");

            $$(".faq-item").forEach(other => {
                other.classList.remove("open");

                const otherAnswer = $(".faq-answer", other);
                const otherQuestion = $(".faq-question", other);

                if (otherAnswer) otherAnswer.style.maxHeight = null;
                if (otherQuestion) otherQuestion.setAttribute("aria-expanded", "false");
            });

            if (!wasOpen) {
                item.classList.add("open");

                if (answer) {
                    answer.style.maxHeight = `${answer.scrollHeight}px`;
                }

                question.setAttribute("aria-expanded", "true");
            }
        });
    });
}

/* =========================
   MENU MOBILE
========================= */

function setupMobileMenu() {
    const toggle = $("#menuToggle");
    const nav = $(".nav");

    if (!toggle || !nav) return;

    toggle.addEventListener("click", () => {
        const isOpen = nav.classList.toggle("open");

        toggle.classList.toggle("active", isOpen);
        toggle.setAttribute("aria-expanded", String(isOpen));
        document.body.classList.toggle("menu-open", isOpen);
    });

    $$(".nav a").forEach(link => {
        link.addEventListener("click", () => {
            nav.classList.remove("open");
            toggle.classList.remove("active");
            toggle.setAttribute("aria-expanded", "false");
            document.body.classList.remove("menu-open");
        });
    });

    document.addEventListener("click", event => {
        if (!nav.contains(event.target) && !toggle.contains(event.target)) {
            nav.classList.remove("open");
            toggle.classList.remove("active");
            toggle.setAttribute("aria-expanded", "false");
            document.body.classList.remove("menu-open");
        }
    });
}

/* =========================
   EXPERIÊNCIA DO HAMBÚRGUER
========================= */

function setupBurgerExperience() {
    const stage = $("#burgerScrollStage");
    const visual = $("#burgerVisual");

    if (!stage || !visual) return;

    const layers = $$(".burger-layer", visual);
    const infoCards = $$("[data-burger-info]");

    if (!layers.length) return;

    let ticking = false;

    function updateBurger() {
        const rect = stage.getBoundingClientRect();
        const available = Math.max(stage.offsetHeight - window.innerHeight, 1);

        const progress = Math.min(
            1,
            Math.max(0, -rect.top / available)
        );

        layers.forEach((layer, index) => {
            const delay = index * 0.11;
            const localProgress = Math.min(
                1,
                Math.max(0, (progress - delay) / 0.42)
            );

            const distance = (1 - localProgress) * 85;

            layer.style.transform =
                `translate3d(0, ${distance}px, 0)`;
            layer.style.opacity = String(
                Math.min(1, 0.2 + localProgress * 1.3)
            );
        });

        const activeIndex = Math.min(
            infoCards.length - 1,
            Math.floor(progress * infoCards.length)
        );

        infoCards.forEach((card, index) => {
            card.classList.toggle("active", index === activeIndex);
        });

        ticking = false;
    }

    function requestUpdate() {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(updateBurger);
    }

    window.addEventListener("scroll", requestUpdate, { passive: true });
    window.addEventListener("resize", requestUpdate);
    updateBurger();
}

/* =========================
   ETAPAS DE FUNCIONAMENTO
========================= */

function setupHowSteps() {
    const steps = $$("[data-order-step]");
    if (!steps.length) return;

    const observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (!entry.isIntersecting) return;

            steps.forEach(step => step.classList.remove("active"));
            entry.target.classList.add("active");
        });
    }, {
        threshold: 0.55
    });

    steps.forEach(step => observer.observe(step));
}

/* =========================
   ANIMAÇÕES DE ENTRADA
========================= */

function setupRevealAnimations() {
    const elements = $$("[data-reveal]");

    if (!elements.length) return;

    if (!("IntersectionObserver" in window)) {
        elements.forEach(element => element.classList.add("revealed"));
        return;
    }

    const observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add("revealed");
                observer.unobserve(entry.target);
            }
        });
    }, {
        threshold: 0.08
    });

    elements.forEach(element => observer.observe(element));
}

/* =========================
   PROGRESSO DE ROLAGEM
========================= */

function setupScrollProgress() {
    const bar = $("#scrollProgress");
    if (!bar) return;

    function update() {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        const progress = max > 0 ? window.scrollY / max : 0;

        bar.style.width = `${progress * 100}%`;
    }

    window.addEventListener("scroll", update, { passive: true });
    update();
}

/* =========================
   MODAIS
========================= */

function setupModalClosing() {
    const modalSelectors = [
        "#paymentModalOverlay",
        "#orderTrackingOverlay",
        "#reviewModalOverlay"
    ];

    modalSelectors.forEach(selector => {
        const overlay = $(selector);
        if (!overlay) return;

        overlay.addEventListener("click", event => {
            if (event.target === overlay) {
                overlay.classList.remove("active");
            }
        });
    });

    document.addEventListener("keydown", event => {
        if (event.key !== "Escape") return;

        closeCart();

        modalSelectors.forEach(selector => {
            $(selector)?.classList.remove("active");
        });

        $(".nav")?.classList.remove("open");
        $("#menuToggle")?.classList.remove("active");
        document.body.classList.remove("menu-open");
    });
}

/* =========================
   BOTÕES DE WHATSAPP
========================= */

function setupWhatsAppButtons() {
    $$("[data-whatsapp]").forEach(button => {
        button.addEventListener("click", () => {
            const message = button.dataset.whatsapp || "Olá! Gostaria de conhecer o cardápio da Osasco Chic.";

            window.open(
                `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(message)}`,
                "_blank",
                "noopener,noreferrer"
            );
        });
    });
}

/* =========================
   MÁSCARA DE TELEFONE E CEP
========================= */

function setupMasks() {
    const phone = $("#customerPhone");

    phone?.addEventListener("input", () => {
        let value = phone.value.replace(/\D/g, "").slice(0, 11);

        if (value.length > 10) {
            value = value.replace(
                /^(\d{2})(\d{5})(\d{4})$/,
                "($1) $2-$3"
            );
        } else if (value.length > 6) {
            value = value.replace(
                /^(\d{2})(\d{4})(\d{0,4})$/,
                "($1) $2-$3"
            );
        } else if (value.length > 2) {
            value = value.replace(/^(\d{2})(\d+)/, "($1) $2");
        }

        phone.value = value;
    });

    ["#customerCep", "#deliveryCep"].forEach(selector => {
        const cep = $(selector);

        cep?.addEventListener("input", () => {
            let value = cep.value.replace(/\D/g, "").slice(0, 8);

            if (value.length > 5) {
                value = value.replace(/^(\d{5})(\d{1,3})$/, "$1-$2");
            }

            cep.value = value;
        });
    });
}

/* =========================
   ACESSIBILIDADE E ESTADO INICIAL
========================= */

function setupInitialState() {
    renderProducts();
    renderCart();

    const nav = $(".nav");
    const toggle = $("#menuToggle");

    toggle?.setAttribute("aria-expanded", "false");

    $$(".faq-question").forEach(question => {
        question.setAttribute("aria-expanded", "false");
    });

    if (nav) nav.classList.remove("open");

    updateDeliveryFields();
}

/* =========================
   INICIALIZAÇÃO
========================= */

function initOsascoChic() {
    setupInitialState();

    setupCategoryFilters();
    setupCartEvents();
    setupCartOpening();
    setupOrderType();
    setupCheckout();
    setupFakePayment();
    setupTracking();
    setupReviews();

    setupFAQ();
    setupMobileMenu();
    setupBurgerExperience();
    setupHowSteps();
    setupRevealAnimations();
    setupScrollProgress();

    setupModalClosing();
    setupWhatsAppButtons();
    setupMasks();

    console.info("Osasco Chic iniciado — modo local de testes.");
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initOsascoChic);
} else {
    initOsascoChic();
}
