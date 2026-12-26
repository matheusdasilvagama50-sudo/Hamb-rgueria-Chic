"use strict";

/* =====================================================
   OSASCO CHIC — SCRIPT PRINCIPAL
   Versão corrigida.
   Sem Supabase — armazenamento local.
   Avaliação opcional: não altera o status do pedido.
===================================================== */

const CONFIG = {
    whatsapp: "551145650990",
    deliveryFee: 8,
    keys: {
        cart: "osasco_chic_cart",
        orders: "osasco_chic_test_orders",
        active: "osasco_chic_active_order",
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

function read(key, fallback) {
    try {
        const value = JSON.parse(localStorage.getItem(key));
        return value ?? fallback;
    } catch {
        return fallback;
    }
}

function save(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
        return true;
    } catch (error) {
        console.error("Erro ao salvar:", error);
        notify("Não foi possível salvar os dados no navegador.");
        return false;
    }
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

/* =====================================================
   PRODUTOS
===================================================== */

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
        description: "Água mineral com gás.",
        price: 5,
        image: "https://images.unsplash.com/photo-1523362628745-0c100150b504?w=900&auto=format&fit=crop&q=85",
        tag: ""
    }
];

/* =====================================================
   ESTADO
===================================================== */

let cart = read(CONFIG.keys.cart, []);
let orders = read(CONFIG.keys.orders, []);
let reviews = read(CONFIG.keys.reviews, []);
let activeOrder = read(CONFIG.keys.active, null);

if (!Array.isArray(cart)) cart = [];
if (!Array.isArray(orders)) orders = [];
if (!Array.isArray(reviews)) reviews = [];

cart = cart
    .filter(item => item && item.id && PRODUCTS.some(p => p.id === item.id))
    .map(item => {
        const product = PRODUCTS.find(p => p.id === item.id);

        return {
            id: product.id,
            name: product.name,
            price: product.price,
            image: product.image,
            quantity: Math.max(1, Number(item.quantity) || 1)
        };
    });

let selectedCategory = "all";
let checkoutData = null;
let currentRating = 0;
let currentReviewOrderId = null;

/* =====================================================
   PEDIDOS — FUNÇÕES CENTRAIS
===================================================== */

function loadOrders() {
    const stored = read(CONFIG.keys.orders, []);
    orders = Array.isArray(stored) ? stored : [];
    return orders;
}

function findOrder(orderId) {
    loadOrders();
    return orders.find(order => order.id === orderId) || null;
}

function updateOrder(orderId, changes) {
    loadOrders();

    const index = orders.findIndex(order => order.id === orderId);

    if (index === -1) {
        return null;
    }

    orders[index] = {
        ...orders[index],
        ...changes
    };

    if (!save(CONFIG.keys.orders, orders)) {
        return null;
    }

    if (activeOrder?.id === orderId) {
        activeOrder = orders[index];
        save(CONFIG.keys.active, activeOrder);
    }

    return orders[index];
}

function getLatestOrder() {
    loadOrders();
    return orders[0] || null;
}

/* =====================================================
   NOTIFICAÇÕES
===================================================== */

function notify(message) {
    let toast = $("#chicToast");

    if (!toast) {
        toast = document.createElement("div");
        toast.id = "chicToast";
        toast.className = "chic-toast";

        Object.assign(toast.style, {
            position: "fixed",
            left: "50%",
            bottom: "25px",
            transform: "translateX(-50%)",
            zIndex: "99999",
            background: "#202020",
            color: "#fff",
            padding: "14px 22px",
            borderRadius: "12px",
            boxShadow: "0 8px 30px rgba(0,0,0,.3)",
            opacity: "0",
            pointerEvents: "none",
            transition: "opacity .25s ease"
        });

        document.body.appendChild(toast);
    }

    toast.textContent = message;
    toast.style.opacity = "1";

    clearTimeout(toast.timer);

    toast.timer = setTimeout(() => {
        toast.style.opacity = "0";
    }, 2800);
}

/* =====================================================
   CARDÁPIO
===================================================== */

function renderProducts() {
    const grid = $("#menuGrid");

    if (!grid) {
        console.error("Elemento #menuGrid não encontrado.");
        return;
    }

    const products = selectedCategory === "all"
        ? PRODUCTS
        : PRODUCTS.filter(p => p.category === selectedCategory);

    grid.innerHTML = products.map(product => `
        <article class="menu-card" data-product-id="${product.id}">
            <div class="menu-card-image">
                <img
                    src="${product.image}"
                    alt="${escapeHTML(product.name)}"
                    loading="lazy"
                    onerror="this.onerror=null;this.style.opacity='.2';"
                >

                ${product.tag
                    ? `<span class="product-tag">${escapeHTML(product.tag)}</span>`
                    : ""}
            </div>

            <div class="menu-card-content">
                <span class="product-category">
                    ${escapeHTML(product.category)}
                </span>

                <h3>${escapeHTML(product.name)}</h3>

                <p>${escapeHTML(product.description)}</p>

                <div class="menu-card-bottom">
                    <strong>${money(product.price)}</strong>

                    <button
                        class="btn btn-primary add-product-btn"
                        type="button"
                        data-add-product="${product.id}"
                        data-add-to-cart="${product.id}"
                    >
                        <span>Adicionar</span>
                        <span aria-hidden="true">+</span>
                    </button>
                </div>
            </div>
        </article>
    `).join("");
}

function setupFilters() {
    $("#categoryFilters")?.addEventListener("click", event => {
        const button = event.target.closest("[data-category]");
        if (!button) return;

        selectedCategory = button.dataset.category;

        $$("[data-category]").forEach(item => {
            item.classList.toggle("active", item === button);
        });

        renderProducts();
    });
}

/* =====================================================
   CARRINHO
===================================================== */

function getCartCount() {
    return cart.reduce(
        (sum, item) => sum + Number(item.quantity || 0),
        0
    );
}

function getSubtotal() {
    return cart.reduce(
        (sum, item) =>
            sum + Number(item.price) * Number(item.quantity),
        0
    );
}

function addToCart(id) {
    const product = PRODUCTS.find(p => p.id === String(id));

    if (!product) {
        notify("Produto não encontrado.");
        console.error("ID inválido:", id);
        return;
    }

    const existing = cart.find(item => item.id === product.id);

    if (existing) {
        existing.quantity++;
    } else {
        cart.push({
            id: product.id,
            name: product.name,
            price: product.price,
            image: product.image,
            quantity: 1
        });
    }

    if (!save(CONFIG.keys.cart, cart)) return;

    renderCart();
    notify(`${product.name} adicionado ao carrinho!`);
}

function changeQuantity(id, amount) {
    const item = cart.find(p => p.id === id);
    if (!item) return;

    item.quantity += amount;

    if (item.quantity <= 0) {
        cart = cart.filter(p => p.id !== id);
    }

    save(CONFIG.keys.cart, cart);
    renderCart();
}

function removeFromCart(id) {
    cart = cart.filter(item => item.id !== id);

    save(CONFIG.keys.cart, cart);
    renderCart();
}

function renderCart() {
    const list = $("#cartItemsList");
    const empty = $("#cartEmptyMsg");
    const footer = $("#cartFooterSummary");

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
                    aria-label="Remover produto"
                >×</button>
            </article>
        `).join("");
    }

    if (empty) empty.hidden = count !== 0;
    if (footer) footer.hidden = count === 0;

    const subtotalElement = $("#cartSubtotal");
    if (subtotalElement) {
        subtotalElement.textContent = money(subtotal);
    }

    const badge = $("#cartBadge");

    if (badge) {
        badge.textContent = count;
        badge.classList.toggle("has-items", count > 0);
    }

    const mobileBar = $("#mobileCartBar");

    if (mobileBar) {
        mobileBar.classList.toggle("visible", count > 0);
    }

    const mobileCount = $("#mobileCartCount");

    if (mobileCount) {
        mobileCount.textContent =
            `${count} ${count === 1 ? "item" : "itens"}`;
    }

    const mobileTotal = $("#mobileCartTotal");

    if (mobileTotal) {
        mobileTotal.textContent = money(subtotal);
    }
}

/* =====================================================
   EVENTOS DO CARRINHO
===================================================== */

function setupCartEvents() {
    if (document.documentElement.dataset.cartReady === "true") {
        return;
    }

    document.documentElement.dataset.cartReady = "true";

    document.addEventListener("click", event => {
        const target = event.target;

        if (!(target instanceof Element)) return;

        const addButton = target.closest(
            "[data-add-product], [data-add-to-cart]"
        );

        if (addButton) {
            event.preventDefault();

            const productId =
                addButton.dataset.addProduct ||
                addButton.dataset.addToCart ||
                addButton.closest("[data-product-id]")?.dataset.productId;

            if (!productId) {
                notify("Não foi possível identificar o produto.");
                console.error("Botão sem ID:", addButton);
                return;
            }

            addToCart(productId);
            return;
        }

        const plus = target.closest("[data-cart-plus]");

        if (plus) {
            event.preventDefault();
            changeQuantity(plus.dataset.cartPlus, 1);
            return;
        }

        const minus = target.closest("[data-cart-minus]");

        if (minus) {
            event.preventDefault();
            changeQuantity(minus.dataset.cartMinus, -1);
            return;
        }

        const remove = target.closest("[data-cart-remove]");

        if (remove) {
            event.preventDefault();
            removeFromCart(remove.dataset.cartRemove);
        }
    }, true);

    console.info("Eventos do carrinho ativados.");
}

/* =====================================================
   ABRIR E FECHAR CARRINHO
===================================================== */

function openCart() {
    $("#cartDrawer")?.classList.add("active");
    $("#cartOverlay")?.classList.add("active");
    document.body.classList.add("cart-open");

    renderCart();
    showStep("stepCart");
}

function closeCart() {
    $("#cartDrawer")?.classList.remove("active");
    $("#cartOverlay")?.classList.remove("active");
    document.body.classList.remove("cart-open");
}

function setupCartOpening() {
    $("#btnCartOpen")?.addEventListener("click", openCart);
    $("#btnMobileViewCart")?.addEventListener("click", openCart);
    $("#btnCloseCart")?.addEventListener("click", closeCart);
    $("#cartOverlay")?.addEventListener("click", closeCart);

    $("#btnContinueShopping")?.addEventListener("click", closeCart);

    $("#btnGoMenu")?.addEventListener("click", () => {
        closeCart();
        $("#cardapio")?.scrollIntoView({ behavior: "smooth" });
    });

    $("#btnProceedToCheckout")?.addEventListener("click", () => {
        if (!cart.length) {
            notify("Seu carrinho está vazio.");
            return;
        }

        showStep("stepCheckout");
    });

    $("#btnBackToCart")?.addEventListener("click", () => {
        showStep("stepCart");
    });

    $("#btnBackToCheckout")?.addEventListener("click", () => {
        showStep("stepCheckout");
    });
}

function showStep(id) {
    $$(".drawer-step").forEach(step => {
        step.classList.toggle("active", step.id === id);
    });
}

/* =====================================================
   ENTREGA / RETIRADA
===================================================== */

function getOrderType() {
    return $("#orderType")?.value || "Retirada";
}

function isDelivery() {
    return getOrderType().toLowerCase() === "entrega";
}

function updateDeliveryFields() {
    const fields = $("#deliveryFields");
    const delivery = isDelivery();

    if (fields) {
        fields.style.display = delivery ? "block" : "none";
    }

    [
        "#cep",
        "#addressStreet",
        "#addressNumber",
        "#addressNeighborhood"
    ].forEach(selector => {
        const input = $(selector);
        if (input) input.required = delivery;
    });

    const changeDiv = $("#changeDiv");
    const payment = $("#paymentMethod")?.value;

    if (changeDiv) {
        changeDiv.style.display =
            payment === "Dinheiro" ? "block" : "none";
    }
}

function setupDelivery() {
    $("#orderType")?.addEventListener("change", updateDeliveryFields);
    $("#paymentMethod")?.addEventListener("change", updateDeliveryFields);

    updateDeliveryFields();
}

/* =====================================================
   CHECKOUT
===================================================== */

function valueOf(selector) {
    return $(selector)?.value.trim() || "";
}

function getCheckoutData() {
    return {
        name: valueOf("#customerName"),
        phone: valueOf("#customerPhone"),
        type: getOrderType(),
        cep: valueOf("#cep"),
        street: valueOf("#addressStreet"),
        number: valueOf("#addressNumber"),
        complement: valueOf("#addressComplement"),
        neighborhood: valueOf("#addressNeighborhood"),
        payment: valueOf("#paymentMethod"),
        changeFor: valueOf("#changeFor"),
        notes: valueOf("#orderNotes")
    };
}

function validateCheckout(data) {
    const form = $("#checkoutForm");

    if (form && !form.checkValidity()) {
        form.reportValidity();
        return false;
    }

    if (!data.name || !data.phone) {
        notify("Informe seu nome e WhatsApp.");
        return false;
    }

    if (data.type.toLowerCase() === "entrega") {
        if (
            !data.cep ||
            !data.street ||
            !data.number ||
            !data.neighborhood
        ) {
            notify("Preencha todos os dados do endereço.");
            return false;
        }
    }

    if (!data.payment) {
        notify("Selecione uma forma de pagamento.");
        return false;
    }

    return true;
}

/* =====================================================
   RESUMO DO PEDIDO
===================================================== */

function getTotals(data) {
    const subtotal = getSubtotal();

    const fee = data.type.toLowerCase() === "entrega"
        ? CONFIG.deliveryFee
        : 0;

    return {
        subtotal,
        fee,
        total: subtotal + fee
    };
}

function renderSummary(data) {
    const box = $("#summaryReviewBox");
    if (!box) return;

    const totals = getTotals(data);

    const address = data.type.toLowerCase() === "entrega"
        ? `
            <p>${escapeHTML(data.street)}, ${escapeHTML(data.number)}</p>
            ${data.complement
                ? `<p>Complemento: ${escapeHTML(data.complement)}</p>`
                : ""}
            <p>${escapeHTML(data.neighborhood)} — Osasco/SP</p>
            <p>CEP: ${escapeHTML(data.cep)}</p>
        `
        : `<p>Retirada no estabelecimento.</p>`;

    box.innerHTML = `
        <div class="summary-section">
            <h3>Seus dados</h3>
            <p><strong>Nome:</strong> ${escapeHTML(data.name)}</p>
            <p><strong>WhatsApp:</strong> ${escapeHTML(data.phone)}</p>
            <p><strong>Modalidade:</strong> ${escapeHTML(data.type)}</p>
            ${address}
        </div>

        <div class="summary-section">
            <h3>Itens do pedido</h3>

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

            ${data.changeFor
                ? `<p>Troco para: ${escapeHTML(data.changeFor)}</p>`
                : ""}

            ${data.notes
                ? `<p>Observações: ${escapeHTML(data.notes)}</p>`
                : ""}
        </div>

        <div class="summary-total">
            <div>
                <span>Subtotal</span>
                <strong>${money(totals.subtotal)}</strong>
            </div>

            <div>
                <span>Entrega</span>
                <strong>${money(totals.fee)}</strong>
            </div>

            <div class="summary-grand-total">
                <span>Total</span>
                <strong>${money(totals.total)}</strong>
            </div>
        </div>
    `;
}

function setupCheckout() {
    $("#btnReviewOrder")?.addEventListener("click", () => {
        if (!cart.length) {
            notify("Seu carrinho está vazio.");
            showStep("stepCart");
            return;
        }

        const data = getCheckoutData();

        if (!validateCheckout(data)) return;

        checkoutData = data;
        renderSummary(data);
        showStep("stepSummary");
    });

    $("#btnFinalPay")?.addEventListener("click", () => {
        if (!checkoutData || !cart.length) {
            notify("Confira os dados do pedido.");
            return;
        }

        $("#paymentModalOverlay")?.classList.add("active");
    });
}

/* =====================================================
   PAGAMENTO DE TESTE
===================================================== */

function createOrder() {
    const totals = getTotals(checkoutData);

    const order = {
        id: "CHIC-" + Date.now().toString().slice(-8),
        createdAt: new Date().toISOString(),
        customer: { ...checkoutData },
        items: cart.map(item => ({ ...item })),
        subtotal: totals.subtotal,
        deliveryFee: totals.fee,
        total: totals.total,

        // O pedido começa como recebido.
        // A avaliação não participa do status.
        status: "recebido",

        // Avaliação é opcional.
        reviewed: false,
        reviewedAt: null,

        test: true
    };

    loadOrders();

    orders.unshift(order);
    activeOrder = order;

    if (!save(CONFIG.keys.orders, orders)) {
        return null;
    }

    save(CONFIG.keys.active, activeOrder);

    cart = [];
    save(CONFIG.keys.cart, cart);

    renderCart();

    return order;
}

function setupPayment() {
    $("#btnFakePayment")?.addEventListener("click", () => {
        if (!checkoutData || !cart.length) {
            notify("Não foi possível criar o pedido.");
            return;
        }

        const order = createOrder();

        if (!order) {
            notify("Não foi possível salvar o pedido.");
            return;
        }

        $("#paymentModalOverlay")?.classList.remove("active");

        checkoutData = null;
        $("#checkoutForm")?.reset();

        updateDeliveryFields();
        showStep("stepCart");
        closeCart();

        notify("Pedido de teste criado com sucesso!");

        openTracking(order);
    });

    $("#btnSendWhatsappFinal")?.addEventListener("click", () => {
        const order = activeOrder || read(CONFIG.keys.active, null);

        if (!order) {
            notify("Nenhum pedido disponível.");
            return;
        }

        sendOrderWhatsApp(order);
    });

    $("#btnClosePayment")?.addEventListener("click", () => {
        $("#paymentModalOverlay")?.classList.remove("active");
    });
}

/* =====================================================
   WHATSAPP
===================================================== */

function sendOrderWhatsApp(order) {
    if (!order?.customer || !Array.isArray(order.items)) {
        notify("Dados do pedido inválidos.");
        return;
    }

    const customer = order.customer;

    const items = order.items.map(item =>
        `${item.quantity}x ${item.name} — ${money(item.price * item.quantity)}`
    ).join("\n");

    const address = customer.type.toLowerCase() === "entrega"
        ? `${customer.street}, ${customer.number}, ${customer.neighborhood}, Osasco/SP. CEP ${customer.cep}`
        : "Retirada no estabelecimento.";

    const message = [
        "Olá! Gostaria de confirmar meu pedido na Osasco Chic.",
        "",
        `Pedido: ${order.id}`,
        `Nome: ${customer.name}`,
        `WhatsApp: ${customer.phone}`,
        `Modalidade: ${customer.type}`,
        `Endereço: ${address}`,
        "",
        "PRODUTOS:",
        items,
        "",
        `Pagamento: ${customer.payment}`,
        `Total: ${money(order.total)}`,
        "",
        "Pedido criado pelo site."
    ].join("\n");

    window.open(
        `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(message)}`,
        "_blank",
        "noopener,noreferrer"
    );
}

/* =====================================================
   ACOMPANHAMENTO DE PEDIDOS
===================================================== */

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

function openTracking(order = null) {
    const selected = order
        ? findOrder(order.id) || order
        : getLatestOrder();

    $("#orderTrackingOverlay")?.classList.add("active");

    const empty = $("#trackingEmpty");
    const content = $("#trackingContent");

    if (!selected) {
        if (empty) empty.hidden = false;
        if (content) content.hidden = true;
        return;
    }

    activeOrder = selected;
    save(CONFIG.keys.active, activeOrder);

    if (empty) empty.hidden = true;
    if (content) content.hidden = false;

    const number = $("#trackingOrderNumber");
    const status = $("#trackingStatus");

    if (number) number.textContent = selected.id;
    if (status) status.textContent = getStatusLabel(selected.status);

    updateTimeline(selected.status);

    const reviewButton = $("#btnReviewOrderOpen");

    if (reviewButton) {
        // A avaliação só aparece depois da entrega.
        // Ela nunca é obrigatória.
        reviewButton.hidden = selected.status !== "entregue";

        const alreadyReviewed = reviews.some(
            review => review.orderId === selected.id
        );

        reviewButton.textContent = alreadyReviewed
            ? "Pedido avaliado"
            : "Avaliar pedido";
    }

    const advanceButton = $("#btnAdvanceTestStatus");

    if (advanceButton) {
        advanceButton.hidden =
            selected.status === "entregue" ||
            selected.status === "cancelado";
    }
}

function updateTimeline(status) {
    const statuses = [
        "recebido",
        "preparando",
        "enviado",
        "entregue"
    ];

    const current = statuses.indexOf(status);

    $$(".tracking-step").forEach(step => {
        const index = statuses.indexOf(step.dataset.status);

        step.classList.toggle(
            "completed",
            index !== -1 && index <= current
        );

        step.classList.toggle(
            "current",
            step.dataset.status === status
        );
    });
}

function setupTracking() {
    $("#btnMyOrder")?.addEventListener("click", () => {
        openTracking();
    });

    $("#btnCloseTracking")?.addEventListener("click", () => {
        $("#orderTrackingOverlay")?.classList.remove("active");
    });

    $("#btnAdvanceTestStatus")?.addEventListener("click", () => {
        const order = getLatestOrder();

        if (!order) {
            notify("Você ainda não possui pedidos.");
            return;
        }

        const statuses = [
            "recebido",
            "preparando",
            "enviado",
            "entregue"
        ];

        const index = statuses.indexOf(order.status);

        if (index === -1 || index >= statuses.length - 1) {
            notify("Não é possível avançar o status deste pedido.");
            return;
        }

        const updated = updateOrder(order.id, {
            status: statuses[index + 1]
        });

        if (!updated) {
            notify("Não foi possível atualizar o pedido.");
            return;
        }

        openTracking(updated);
        notify("Status atualizado para teste.");
    });

    $("#btnReceivedOrder")?.addEventListener("click", () => {
        const order = getLatestOrder();

        if (!order) {
            notify("Você ainda não possui pedidos.");
            return;
        }

        if (order.status === "cancelado") {
            notify("Este pedido foi cancelado.");
            return;
        }

        if (order.status === "entregue") {
            notify("Este pedido já foi entregue.");
            return;
        }

        // IMPORTANTE:
        // Entregar o pedido não exige avaliação.
        const updated = updateOrder(order.id, {
            status: "entregue",
            deliveredAt: new Date().toISOString()
        });

        if (!updated) {
            notify("Não foi possível atualizar o pedido.");
            return;
        }

        openTracking(updated);
        notify("Pedido marcado como entregue!");
    });

    $("#btnMyOrderReview")?.addEventListener("click", () => {
        const order = getLatestOrder();

        if (order?.status === "entregue") {
            openReview(order);
        } else {
            openTracking();
        }
    });
}

/* =====================================================
   AVALIAÇÕES
   OPCIONAIS — NÃO ALTERAM O STATUS DO PEDIDO
===================================================== */

function openReview(order = null) {
    const selected = order
        ? findOrder(order.id) || order
        : getLatestOrder();

    if (!selected || selected.status !== "entregue") {
        notify("A avaliação fica disponível após a entrega.");
        return;
    }

    const alreadyReviewed = reviews.some(
        review => review.orderId === selected.id
    );

    if (alreadyReviewed) {
        notify("Este pedido já foi avaliado. Obrigado!");
        return;
    }

    currentReviewOrderId = selected.id;
    currentRating = 0;

    const ratingInput = $("#reviewRating");
    if (ratingInput) ratingInput.value = "";

    $$("[data-stars]").forEach(star => {
        star.classList.remove("active");
        star.setAttribute("aria-pressed", "false");
    });

    $("#reviewTrackingOrderNumber") &&
        ($("#reviewTrackingOrderNumber").textContent = selected.id);

    $("#orderTrackingOverlay")?.classList.remove("active");
    $("#reviewModalOverlay")?.classList.add("active");
}

function closeReview() {
    $("#reviewModalOverlay")?.classList.remove("active");

    // Fechar a avaliação não modifica o pedido.
    currentRating = 0;
    currentReviewOrderId = null;
}

function setupReviews() {
    const stars = $("#reviewStars");

    stars?.addEventListener("click", event => {
        const button = event.target.closest("[data-stars]");
        if (!button) return;

        currentRating = Number(button.dataset.stars);

        $$("[data-stars]", stars).forEach(star => {
            const active =
                Number(star.dataset.stars) <= currentRating;

            star.classList.toggle("active", active);
            star.setAttribute("aria-pressed", String(active));
        });

        const ratingInput = $("#reviewRating");

        if (ratingInput) {
            ratingInput.value = currentRating;
        }
    });

    $("#btnReviewOrderOpen")?.addEventListener("click", () => {
        const order = activeOrder || getLatestOrder();
        openReview(order);
    });

    $("#btnCloseReview")?.addEventListener("click", closeReview);

    $("#reviewModalOverlay")?.addEventListener("click", event => {
        if (event.target === $("#reviewModalOverlay")) {
            closeReview();
        }
    });

    $("#reviewForm")?.addEventListener("submit", event => {
        event.preventDefault();

        const order = currentReviewOrderId
            ? findOrder(currentReviewOrderId)
            : getLatestOrder();

        if (!order || order.status !== "entregue") {
            notify("Você só pode avaliar um pedido entregue.");
            return;
        }

        if (!currentRating || currentRating < 1 || currentRating > 5) {
            notify("Escolha uma quantidade de estrelas.");
            return;
        }

        reviews = read(CONFIG.keys.reviews, []);

        if (!Array.isArray(reviews)) reviews = [];

        if (reviews.some(review => review.orderId === order.id)) {
            notify("Este pedido já foi avaliado.");
            closeReview();
            return;
        }

        const description = valueOf("#reviewDescription");

        const review = {
            id: Date.now(),
            orderId: order.id,
            rating: currentRating,
            description,
            createdAt: new Date().toISOString()
        };

        reviews.unshift(review);

        if (!save(CONFIG.keys.reviews, reviews)) {
            reviews.shift();
            return;
        }

        // Marca apenas que foi avaliado.
        // O status continua exatamente como estava: entregue.
        const updated = updateOrder(order.id, {
            reviewed: true,
            reviewedAt: review.createdAt
        });

        if (updated) {
            activeOrder = updated;
            save(CONFIG.keys.active, activeOrder);
        }

        $("#reviewForm")?.reset();

        closeReview();

        notify("Obrigado pela sua avaliação!");

        if ($("#orderTrackingOverlay")?.classList.contains("active")) {
            openTracking(updated || order);
        }
    });
}

/* =====================================================
   FAQ
===================================================== */

function setupFAQ() {
    $$(".faq-question").forEach(question => {
        question.addEventListener("click", () => {
            const item = question.closest(".faq-item");
            const answer = $(".faq-answer", item);

            if (!item || !answer) return;

            const wasOpen = item.classList.contains("open");

            $$(".faq-item").forEach(other => {
                other.classList.remove("open");

                const otherAnswer = $(".faq-answer", other);
                const otherQuestion = $(".faq-question", other);

                if (otherAnswer) otherAnswer.style.maxHeight = null;

                otherQuestion?.setAttribute(
                    "aria-expanded",
                    "false"
                );
            });

            if (!wasOpen) {
                item.classList.add("open");
                answer.style.maxHeight = answer.scrollHeight + "px";

                question.setAttribute("aria-expanded", "true");
            }
        });
    });
}

/* =====================================================
   MENU MOBILE
===================================================== */

function setupMobileMenu() {
    const toggle = $("#menuToggle");
    const nav = $(".nav");

    if (!toggle || !nav) return;

    function closeMenu() {
        nav.classList.remove("open");
        toggle.classList.remove("active");
        toggle.setAttribute("aria-expanded", "false");
        document.body.classList.remove("menu-open");
    }

    toggle.addEventListener("click", () => {
        const open = nav.classList.toggle("open");

        toggle.classList.toggle("active", open);
        toggle.setAttribute("aria-expanded", String(open));
        document.body.classList.toggle("menu-open", open);
    });

    $$(".nav a").forEach(link => {
        link.addEventListener("click", closeMenu);
    });

    document.addEventListener("click", event => {
        if (
            !nav.contains(event.target) &&
            !toggle.contains(event.target)
        ) {
            closeMenu();
        }
    });
}

/* =====================================================
   HAMBÚRGUER VISUAL
===================================================== */

function setupBurgerExperience() {
    const stage = $("#burgerScrollStage");

    if (!stage) return;

    const infoCards = $$("[data-burger-info]");
    const layers = $$(".burger-layer");

    if (!infoCards.length) return;

    let ticking = false;

    function updateBurgerExperience() {
        const rect = stage.getBoundingClientRect();

        const available = Math.max(
            stage.offsetHeight - window.innerHeight,
            1
        );

        const progress = Math.min(
            1,
            Math.max(0, -rect.top / available)
        );

        const index = Math.min(
            infoCards.length - 1,
            Math.floor(progress * infoCards.length)
        );

        infoCards.forEach((card, i) => {
            card.classList.toggle("active", i === index);
        });

        const activeName = infoCards[index]?.dataset.burgerInfo;

        layers.forEach(layer => {
            layer.classList.toggle(
                "is-active",
                layer.dataset.layer === activeName
            );
        });

        ticking = false;
    }

    function requestUpdate() {
        if (ticking) return;

        ticking = true;
        requestAnimationFrame(updateBurgerExperience);
    }

    window.addEventListener("scroll", requestUpdate, {
        passive: true
    });

    window.addEventListener("resize", requestUpdate);

    updateBurgerExperience();
}

/* =====================================================
   ETAPAS DE FUNCIONAMENTO
===================================================== */

function setupHowSteps() {
    const steps = $$("[data-order-step]");

    if (!steps.length || !("IntersectionObserver" in window)) {
        return;
    }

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

/* =====================================================
   ANIMAÇÕES DE ENTRADA
===================================================== */

function setupReveal() {
    const elements = $$("[data-reveal]");

    if (!elements.length) return;

    if (!("IntersectionObserver" in window)) {
        elements.forEach(el => el.classList.add("revealed"));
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

    elements.forEach(el => observer.observe(el));
}

/* =====================================================
   BARRA DE PROGRESSO
===================================================== */

function setupScrollProgress() {
    const bar = $("#scrollProgress");
    if (!bar) return;

    function update() {
        const max =
            document.documentElement.scrollHeight - window.innerHeight;

        const progress = max > 0
            ? window.scrollY / max
            : 0;

        bar.style.width = `${progress * 100}%`;
    }

    window.addEventListener("scroll", update, {
        passive: true
    });

    update();
}

/* =====================================================
   MÁSCARAS
===================================================== */

function setupMasks() {
    $("#customerPhone")?.addEventListener("input", event => {
        let value = event.target.value
            .replace(/\D/g, "")
            .slice(0, 11);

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
            value = value.replace(
                /^(\d{2})(\d+)/,
                "($1) $2"
            );
        }

        event.target.value = value;
    });

    $("#cep")?.addEventListener("input", event => {
        let value = event.target.value
            .replace(/\D/g, "")
            .slice(0, 8);

        if (value.length > 5) {
            value = value.replace(
                /^(\d{5})(\d{1,3})$/,
                "$1-$2"
            );
        }

        event.target.value = value;
    });
}

/* =====================================================
   MODAIS
===================================================== */

function setupModals() {
    const selectors = [
        "#paymentModalOverlay",
        "#orderTrackingOverlay",
        "#reviewModalOverlay"
    ];

    selectors.forEach(selector => {
        const overlay = $(selector);
        if (!overlay) return;

        overlay.addEventListener("click", event => {
            if (event.target === overlay) {
                if (selector === "#reviewModalOverlay") {
                    closeReview();
                } else {
                    overlay.classList.remove("active");
                }
            }
        });
    });

    document.addEventListener("keydown", event => {
        if (event.key !== "Escape") return;

        closeCart();

        $("#paymentModalOverlay")?.classList.remove("active");
        $("#orderTrackingOverlay")?.classList.remove("active");
        closeReview();

        $(".nav")?.classList.remove("open");
        $("#menuToggle")?.classList.remove("active");

        document.body.classList.remove("menu-open");
    });
}

/* =====================================================
   INICIALIZAÇÃO
===================================================== */

function init() {
    console.info("Iniciando Osasco Chic...");

    // Salva o carrinho normalizado.
    save(CONFIG.keys.cart, cart);

    // Recupera os dados atuais.
    loadOrders();

    reviews = read(CONFIG.keys.reviews, []);
    if (!Array.isArray(reviews)) reviews = [];

    // Cardápio e carrinho.
    renderProducts();
    renderCart();

    // Eventos.
    setupFilters();
    setupCartEvents();
    setupCartOpening();

    // Checkout.
    setupDelivery();
    setupCheckout();
    setupPayment();

    // Pedidos e avaliações.
    setupTracking();
    setupReviews();

    // Navegação.
    setupFAQ();
    setupMobileMenu();
    setupBurgerExperience();
    setupHowSteps();

    // Animações.
    setupReveal();
    setupScrollProgress();

    // Utilidades.
    setupMasks();
    setupModals();

    console.info("Osasco Chic iniciado corretamente.");
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
} else {
    init();
}

