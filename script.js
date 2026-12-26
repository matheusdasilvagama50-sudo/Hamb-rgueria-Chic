"use strict";

/* =====================================================
   OSASCO CHIC — SCRIPT PRINCIPAL
   Sem Supabase — armazenamento local.
   Avaliação opcional.
   Efeitos: cursor, loading, hover, tilt e animações.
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

    if (index === -1) return null;

    orders[index] = {
        ...orders[index],
        ...changes
    };

    if (!save(CONFIG.keys.orders, orders)) return null;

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

    // Reativa o tilt nos novos cards.
    setupTiltCards();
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
        (sum, item) => sum + Number(item.price) * Number(item.quantity),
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
    if (subtotalElement) subtotalElement.textContent = money(subtotal);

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
    if (document.documentElement.dataset.cartReady === "true") return;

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
        if (!data.cep || !data.street || !data.number || !data.neighborhood) {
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
        status: "recebido",
        reviewed: false,
        reviewedAt: null,
        test: true
    };

    loadOrders();

    orders.unshift(order);
    activeOrder = order;

    if (!save(CONFIG.keys.orders, orders)) return null;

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

    const orderNumber = $("#reviewTrackingOrderNumber");

    if (orderNumber) orderNumber.textContent = selected.id;

    $("#orderTrackingOverlay")?.classList.remove("active");
    $("#reviewModalOverlay")?.classList.add("active");
}

function closeReview() {
    $("#reviewModalOverlay")?.classList.remove("active");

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

        if (ratingInput) ratingInput.value = currentRating;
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

                otherQuestion?.setAttribute("aria-expanded", "false");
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
        if (!nav.contains(event.target) && !toggle.contains(event.target)) {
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

    window.addEventListener("scroll", requestUpdate, { passive: true });
    window.addEventListener("resize", requestUpdate);

    updateBurgerExperience();
}

/* =====================================================
   ETAPAS DE FUNCIONAMENTO
===================================================== */

function setupHowSteps() {
    const steps = $$("[data-order-step]");

    if (!steps.length || !("IntersectionObserver" in window)) return;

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
            if (!entry.isIntersecting) return;

            entry.target.classList.add("revealed");
            observer.unobserve(entry.target);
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

        const progress = max > 0 ? window.scrollY / max : 0;

        bar.style.width = `${progress * 100}%`;
    }

    window.addEventListener("scroll", update, { passive: true });
    update();
}

/* =====================================================
   MÁSCARAS
===================================================== */

function setupMasks() {
    $("#customerPhone")?.addEventListener("input", event => {
        let value = event.target.value.replace(/\D/g, "").slice(0, 11);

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

        event.target.value = value;
    });

    $("#cep")?.addEventListener("input", event => {
        let value = event.target.value.replace(/\D/g, "").slice(0, 8);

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
            if (event.target !== overlay) return;

            if (selector === "#reviewModalOverlay") {
                closeReview();
            } else {
                overlay.classList.remove("active");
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
   EFEITOS VISUAIS — CSS DINÂMICO
   Mantém os efeitos disponíveis mesmo sem depender
   de novos elementos escritos no HTML.
===================================================== */

function setupEffectsStyles() {
    if ($("#chicEffectsStyles")) return;

    const style = document.createElement("style");
    style.id = "chicEffectsStyles";

    style.textContent = `
        .chic-cursor,
        .chic-cursor-glow {
            position: fixed;
            top: 0;
            left: 0;
            pointer-events: none;
            z-index: 100001;
            border-radius: 50%;
            opacity: 0;
            will-change: transform;
        }

        .chic-cursor {
            width: 9px;
            height: 9px;
            background: #d6a94f;
            box-shadow: 0 0 12px rgba(214,169,79,.7);
            transition: width .2s ease, height .2s ease,
                opacity .2s ease;
        }

        .chic-cursor-glow {
            width: 34px;
            height: 34px;
            border: 1px solid rgba(214,169,79,.65);
            background: rgba(214,169,79,.08);
            transition: width .2s ease, height .2s ease,
                border-color .2s ease;
        }

        .chic-cursor.is-visible,
        .chic-cursor-glow.is-visible {
            opacity: 1;
        }

        .chic-cursor.is-hovering {
            width: 15px;
            height: 15px;
        }

        .chic-cursor-glow.is-hovering {
            width: 52px;
            height: 52px;
            border-color: rgba(214,169,79,.95);
        }

        .chic-cursor.is-clicking {
            transform: translate(-50%,-50%) scale(.65);
        }

        .site-loader {
            position: fixed;
            inset: 0;
            z-index: 100000;
            display: flex;
            align-items: center;
            justify-content: center;
            background: #090909;
            color: #fff;
            opacity: 1;
            visibility: visible;
            transition: opacity .65s ease, visibility .65s ease;
        }

        .site-loader.is-hidden {
            opacity: 0;
            visibility: hidden;
            pointer-events: none;
        }

        .loader-content {
            width: min(320px, calc(100% - 48px));
            text-align: center;
        }

        .loader-logo {
            display: flex;
            align-items: center;
            justify-content: center;
            width: 76px;
            height: 76px;
            margin: 0 auto 24px;
            border: 1px solid rgba(214,169,79,.5);
            border-radius: 22px;
            color: #d6a94f;
            font-family: Georgia, serif;
            font-size: 36px;
            box-shadow: 0 0 40px rgba(214,169,79,.12);
            animation: chicLoaderPulse 1.8s ease-in-out infinite;
        }

        .loader-content h2 {
            margin: 0 0 8px;
            color: #f7f1e5;
            font-size: 22px;
            letter-spacing: 2px;
        }

        .loader-content p {
            margin: 0 0 24px;
            color: #a9a39a;
            font-size: 12px;
            letter-spacing: 2px;
            text-transform: uppercase;
        }

        .loader-progress {
            height: 3px;
            overflow: hidden;
            border-radius: 20px;
            background: rgba(255,255,255,.1);
        }

        .loader-progress-bar {
            width: 0;
            height: 100%;
            border-radius: inherit;
            background: linear-gradient(90deg,#9b7130,#f0cf82);
            transition: width .25s ease;
        }

        .loader-status {
            display: block;
            margin-top: 12px;
            color: #77716a;
            font-size: 11px;
        }

        @keyframes chicLoaderPulse {
            0%,100% { transform: scale(1); }
            50% { transform: scale(1.06); }
        }

        .tilt-card {
            position: relative;
            transform-style: preserve-3d;
            will-change: transform;
            --tilt-x: 0deg;
            --tilt-y: 0deg;
            --tilt-scale: 1;
        }

        .tilt-card.tilt-active {
            transform:
                perspective(900px)
                rotateX(var(--tilt-x))
                rotateY(var(--tilt-y))
                scale(var(--tilt-scale));
            transition: transform .12s ease-out;
        }

        .tilt-glare {
            position: absolute;
            inset: 0;
            z-index: 5;
            pointer-events: none;
            border-radius: inherit;
            opacity: 0;
            background: radial-gradient(
                circle at var(--glare-x,50%) var(--glare-y,50%),
                rgba(255,255,255,.18),
                transparent 55%
            );
            transition: opacity .2s ease;
        }

        .tilt-card.is-tilting .tilt-glare {
            opacity: 1;
        }

        .magnetic-element {
            transition: translate .25s ease;
            will-change: translate;
        }

        .menu-card,
        .feature-card,
        .review-card {
            transition: box-shadow .35s ease, border-color .35s ease;
        }

        .menu-card:hover,
        .feature-card:hover,
        .review-card:hover {
            box-shadow: 0 18px 48px rgba(0,0,0,.25);
        }

        .menu-card-image img {
            transition: transform .65s cubic-bezier(.2,.7,.2,1);
        }

        .menu-card:hover .menu-card-image img {
            transform: scale(1.055);
        }

        .btn,
        button {
            -webkit-tap-highlight-color: transparent;
        }

        @media (hover: none), (pointer: coarse) {
            .chic-cursor,
            .chic-cursor-glow {
                display: none !important;
            }

            .tilt-card,
            .tilt-card.tilt-active {
                transform: none !important;
            }

            .tilt-glare {
                display: none !important;
            }
        }

        @media (prefers-reduced-motion: reduce) {
            .chic-cursor,
            .chic-cursor-glow,
            .site-loader,
            .loader-logo,
            .tilt-card,
            .tilt-glare,
            .magnetic-element {
                animation: none !important;
                transition-duration: .01ms !important;
            }
        }
    `;

    document.head.appendChild(style);
}

/* =====================================================
   LOADING EFFECT
===================================================== */

function setupLoadingEffect() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        return;
    }

    if ($("#chicSiteLoader")) return;

    const loader = document.createElement("div");
    loader.id = "chicSiteLoader";
    loader.className = "site-loader";

    loader.innerHTML = `
        <div class="loader-content">
            <div class="loader-logo">C</div>
            <h2>OSASCO CHIC</h2>
            <p>Hamburgueria artesanal</p>

            <div class="loader-progress">
                <div class="loader-progress-bar"></div>
            </div>

            <span class="loader-status">Preparando sua experiência...</span>
        </div>
    `;

    document.body.appendChild(loader);

    const progress = $(".loader-progress-bar", loader);
    const status = $(".loader-status", loader);

    const startedAt = Date.now();
    let currentProgress = 0;
    let finished = false;

    const progressTimer = setInterval(() => {
        if (finished) return;

        currentProgress = Math.min(
            90,
            currentProgress + Math.random() * 13 + 4
        );

        if (progress) {
            progress.style.width = `${currentProgress}%`;
        }

        if (status) {
            status.textContent = currentProgress < 40
                ? "Preparando sua experiência..."
                : currentProgress < 75
                    ? "Carregando cardápio..."
                    : "Quase tudo pronto...";
        }
    }, 160);

    function finishLoading() {
        if (finished) return;

        finished = true;
        clearInterval(progressTimer);

        const elapsed = Date.now() - startedAt;
        const wait = Math.max(0, 850 - elapsed);

        setTimeout(() => {
            if (progress) progress.style.width = "100%";
            if (status) status.textContent = "Tudo pronto!";

            setTimeout(() => {
                loader.classList.add("is-hidden");

                setTimeout(() => {
                    loader.remove();
                }, 700);
            }, 220);
        }, wait);
    }

    if (document.readyState === "complete") {
        finishLoading();
    } else {
        window.addEventListener("load", finishLoading, { once: true });
    }

    // Evita loader preso em conexões lentas.
    setTimeout(finishLoading, 4500);
}

/* =====================================================
   CURSOR EFFECT
===================================================== */

function setupCursorEffects() {
    const isDesktop = window.matchMedia(
        "(hover: hover) and (pointer: fine)"
    ).matches;

    const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches;

    if (!isDesktop || reducedMotion) return;

    if ($("#chicCursor")) return;

    const cursor = document.createElement("div");
    cursor.id = "chicCursor";
    cursor.className = "chic-cursor";

    const glow = document.createElement("div");
    glow.id = "chicCursorGlow";
    glow.className = "chic-cursor-glow";

    document.body.append(cursor, glow);

    let mouseX = -100;
    let mouseY = -100;
    let glowX = -100;
    let glowY = -100;
    let animationFrame = null;

    function animateCursor() {
        glowX += (mouseX - glowX) * 0.16;
        glowY += (mouseY - glowY) * 0.16;

        cursor.style.transform =
            `translate3d(${mouseX}px,${mouseY}px,0) translate(-50%,-50%)`;

        glow.style.transform =
            `translate3d(${glowX}px,${glowY}px,0) translate(-50%,-50%)`;

        animationFrame = requestAnimationFrame(animateCursor);
    }

    document.addEventListener("mousemove", event => {
        mouseX = event.clientX;
        mouseY = event.clientY;

        cursor.classList.add("is-visible");
        glow.classList.add("is-visible");

        if (!animationFrame) {
            animationFrame = requestAnimationFrame(animateCursor);
        }
    }, { passive: true });

    document.addEventListener("mouseleave", () => {
        cursor.classList.remove("is-visible");
        glow.classList.remove("is-visible");
    });

    document.addEventListener("mouseenter", () => {
        cursor.classList.add("is-visible");
        glow.classList.add("is-visible");
    });

    document.addEventListener("mouseover", event => {
        const interactive = event.target.closest(
            "a, button, input, textarea, select, [role='button'], .menu-card"
        );

        cursor.classList.toggle("is-hovering", Boolean(interactive));
        glow.classList.toggle("is-hovering", Boolean(interactive));
    });

    document.addEventListener("mousedown", () => {
        cursor.classList.add("is-clicking");
    });

    document.addEventListener("mouseup", () => {
        cursor.classList.remove("is-clicking");
    });
}

/* =====================================================
   MAGNETIC HOVER EFFECT
===================================================== */

function setupMagneticEffects() {
    const isDesktop = window.matchMedia(
        "(hover: hover) and (pointer: fine)"
    ).matches;

    const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches;

    if (!isDesktop || reducedMotion) return;

    const elements = $$(
        ".btn, .header-actions button, .add-product-btn, .whatsapp-float"
    );

    elements.forEach(element => {
        if (element.dataset.magneticReady === "true") return;

        element.dataset.magneticReady = "true";
        element.classList.add("magnetic-element");

        element.addEventListener("mousemove", event => {
            const rect = element.getBoundingClientRect();

            const x = event.clientX - rect.left - rect.width / 2;
            const y = event.clientY - rect.top - rect.height / 2;

            element.style.translate =
                `${x * 0.10}px ${y * 0.10}px`;
        });

        element.addEventListener("mouseleave", () => {
            element.style.translate = "0 0";
        });
    });
}

/* =====================================================
   TILT CARD EFFECT
===================================================== */

function setupTiltCards() {
    const isDesktop = window.matchMedia(
        "(hover: hover) and (pointer: fine)"
    ).matches;

    const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches;

    if (!isDesktop || reducedMotion) return;

    const cards = $$(".menu-card, .feature-card, .review-card");

    cards.forEach(card => {
        if (card.dataset.tiltReady === "true") return;

        card.dataset.tiltReady = "true";
        card.classList.add("tilt-card");

        const glare = document.createElement("div");
        glare.className = "tilt-glare";

        if (getComputedStyle(card).position === "static") {
            card.style.position = "relative";
        }

        card.appendChild(glare);

        card.addEventListener("mousemove", event => {
            const rect = card.getBoundingClientRect();

            const x = (event.clientX - rect.left) / rect.width;
            const y = (event.clientY - rect.top) / rect.height;

            const rotateY = (x - 0.5) * 9;
            const rotateX = (0.5 - y) * 9;

            card.style.setProperty("--tilt-x", `${rotateX}deg`);
            card.style.setProperty("--tilt-y", `${rotateY}deg`);
            card.style.setProperty("--tilt-scale", "1.015");

            card.style.setProperty("--glare-x", `${x * 100}%`);
            card.style.setProperty("--glare-y", `${y * 100}%`);

            card.classList.add("tilt-active", "is-tilting");
        });

        card.addEventListener("mouseleave", () => {
            card.style.setProperty("--tilt-x", "0deg");
            card.style.setProperty("--tilt-y", "0deg");
            card.style.setProperty("--tilt-scale", "1");

            card.classList.remove("is-tilting");

            setTimeout(() => {
                card.classList.remove("tilt-active");
            }, 120);
        });
    });
}

/* =====================================================
   HOVER EFFECTS
===================================================== */

function setupHoverEffects() {
    const interactiveElements = $$(
        "button, .btn, .menu-card, .feature-card, .review-card, .faq-item"
    );

    interactiveElements.forEach(element => {
        if (element.dataset.hoverReady === "true") return;

        element.dataset.hoverReady = "true";

        element.addEventListener("pointerdown", () => {
            element.classList.add("is-pressed");
        });

        ["pointerup", "pointerleave", "pointercancel"].forEach(name => {
            element.addEventListener(name, () => {
                element.classList.remove("is-pressed");
            });
        });
    });
}

/* =====================================================
   INICIALIZAÇÃO DOS EFEITOS
===================================================== */

function setupVisualEffects() {
    setupEffectsStyles();
    setupLoadingEffect();
    setupCursorEffects();
    setupMagneticEffects();
    setupTiltCards();
    setupHoverEffects();
}

/* =====================================================
   INICIALIZAÇÃO GERAL
===================================================== */

function init() {
    console.info("Iniciando Osasco Chic...");

    save(CONFIG.keys.cart, cart);

    loadOrders();

    reviews = read(CONFIG.keys.reviews, []);
    if (!Array.isArray(reviews)) reviews = [];

    // Efeitos visuais.
    setupVisualEffects();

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

    // Reaplica efeitos após renderização.
    setupTiltCards();
    setupMagneticEffects();
    setupHoverEffects();

    console.info("Osasco Chic iniciado corretamente.");
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
} else {
    init();
}
