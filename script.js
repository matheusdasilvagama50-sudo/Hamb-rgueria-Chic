/* =========================================================
   OSASCO CHIC — SCRIPT PRINCIPAL
   Versão de testes: armazenamento local, sem Supabase.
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

const safeParse = (value, fallback) => {
    try {
        return value ? JSON.parse(value) : fallback;
    } catch {
        return fallback;
    }
};

const storage = {
    get(key, fallback) {
        return safeParse(localStorage.getItem(key), fallback);
    },
    set(key, value) {
        localStorage.setItem(key, JSON.stringify(value));
    }
};

/* =========================
   PRODUTOS
========================= */

const products = [
    {
        id: "chic-classic",
        name: "Chic Classic Burger",
        category: "Hambúrgueres",
        description: "O clássico da casa, com sabor marcante e ingredientes selecionados.",
        price: 36,
        image: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=900&auto=format&fit=crop&q=85",
        tag: "Mais pedido"
    },
    {
        id: "osasco-trufado",
        name: "Osasco Trufado",
        category: "Hambúrgueres",
        description: "Uma combinação especial com molho cremoso e muito sabor.",
        price: 44,
        image: "https://images.unsplash.com/photo-1553979459-d2229ba7433a?w=900&auto=format&fit=crop&q=85",
        tag: "Especial da casa"
    },
    {
        id: "crispy-chicken",
        name: "Chic Crispy Chicken",
        category: "Hambúrgueres",
        description: "Frango crocante, textura irresistível e combinação deliciosa.",
        price: 34,
        image: "https://images.unsplash.com/photo-1606755962773-d324e0a13086?w=900&auto=format&fit=crop&q=85",
        tag: "Crocante"
    },
    {
        id: "batata-rustica",
        name: "Batata Rústica com Alecrim",
        category: "Acompanhamentos",
        description: "Batatas douradas e crocantes com toque especial de alecrim.",
        price: 22,
        image: "https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=900&auto=format&fit=crop&q=85",
        tag: ""
    },
    {
        id: "onion-rings",
        name: "Onion Rings Crocantes",
        category: "Acompanhamentos",
        description: "Anéis de cebola empanados e preparados até ficarem dourados.",
        price: 24,
        image: "https://images.unsplash.com/photo-1639024471283-03518883512d?w=900&auto=format&fit=crop&q=85",
        tag: ""
    },
    {
        id: "refrigerante",
        name: "Refrigerante Lata",
        category: "Bebidas",
        description: "Uma bebida gelada para acompanhar seu pedido.",
        price: 7.5,
        image: "https://images.unsplash.com/photo-1581636625402-29b2a704ef13?w=900&auto=format&fit=crop&q=85",
        tag: ""
    },
    {
        id: "agua",
        name: "Água Mineral com Gás",
        category: "Bebidas",
        description: "Água mineral com gás, servida gelada.",
        price: 5,
        image: "https://images.unsplash.com/photo-1527960471264-932f39eb5846?w=900&auto=format&fit=crop&q=85",
        tag: ""
    }
];

let cart = storage.get(CONFIG.storage.cart, []);
let orders = storage.get(CONFIG.storage.orders, []);
let activeOrder = storage.get(CONFIG.storage.activeOrder, null);
let selectedRating = 0;
let selectedCategory = "all";

/* =========================
   ELEMENTOS DO CARRINHO
========================= */

const cartDrawer = $("#cartDrawer");
const cartOverlay = $("#cartOverlay");
const cartItemsList = $("#cartItemsList");
const cartSubtotal = $("#cartSubtotal");
const cartFooterSummary = $("#cartFooterSummary");

function saveCart() {
    storage.set(CONFIG.storage.cart, cart);
}

function getCartSubtotal() {
    return cart.reduce((total, item) => {
        return total + item.price * item.quantity;
    }, 0);
}

function getCartCount() {
    return cart.reduce((total, item) => total + item.quantity, 0);
}

function getDeliveryFee() {
    const orderType = $("#orderType")?.value || "delivery";
    return orderType === "pickup" ? 0 : CONFIG.deliveryFee;
}

function getCartTotal() {
    return getCartSubtotal() + getDeliveryFee();
}

/* =========================
   RENDERIZAÇÃO DO MENU
========================= */

function renderProducts(category = selectedCategory) {
    const grid = $("#menuGrid");
    if (!grid) return;

    const filtered = category === "all"
        ? products
        : products.filter(product => product.category === category);

    grid.innerHTML = filtered.map(product => `
        <article class="product-card" data-product-id="${product.id}">
            <div class="product-image-wrap">
                <img
                    class="product-image"
                    src="${product.image}"
                    alt="${product.name}"
                    loading="lazy"
                    onerror="this.src='https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=900&auto=format&fit=crop&q=80'"
                >
                ${product.tag ? `<span class="product-tag">${product.tag}</span>` : ""}
            </div>

            <div class="product-content">
                <span class="product-category">${product.category}</span>
                <h3>${product.name}</h3>
                <p>${product.description}</p>

                <div class="product-card-bottom">
                    <strong>${money(product.price)}</strong>
                    <button
                        class="btn-add-cart"
                        type="button"
                        data-add-product="${product.id}"
                        aria-label="Adicionar ${product.name} ao carrinho"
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

        renderProducts(selectedCategory);
    });
}

/* =========================
   ADICIONAR AO CARRINHO
========================= */

function addToCart(productId) {
    const product = products.find(item => item.id === productId);
    if (!product) return;

    const existing = cart.find(item => item.id === productId);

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

    saveCart();
    renderCart();
    updateCartCounters();
    showToast(`${product.name} adicionado ao carrinho`);
}

function changeQuantity(productId, amount) {
    const item = cart.find(product => product.id === productId);
    if (!item) return;

    item.quantity += amount;

    if (item.quantity <= 0) {
        cart = cart.filter(product => product.id !== productId);
    }

    saveCart();
    renderCart();
    updateCartCounters();
}

function removeFromCart(productId) {
    cart = cart.filter(item => item.id !== productId);
    saveCart();
    renderCart();
    updateCartCounters();
}

function renderCart() {
    if (!cartItemsList) return;

    const emptyMessage = $("#cartEmptyMsg");
    const footer = $("#cartFooterSummary");

    if (cart.length === 0) {
        cartItemsList.innerHTML = "";
        if (emptyMessage) emptyMessage.hidden = false;
        if (footer) footer.hidden = true;
    } else {
        if (emptyMessage) emptyMessage.hidden = true;
        if (footer) footer.hidden = false;

        cartItemsList.innerHTML = cart.map(item => `
            <article class="cart-item" data-cart-item="${item.id}">
                <img src="${item.image}" alt="${item.name}" loading="lazy">

                <div class="cart-item-info">
                    <h4>${item.name}</h4>
                    <strong>${money(item.price)}</strong>

                    <div class="cart-item-controls">
                        <button
                            type="button"
                            data-quantity="${item.id}"
                            data-change="-1"
                            aria-label="Diminuir quantidade"
                        >−</button>

                        <span>${item.quantity}</span>

                        <button
                            type="button"
                            data-quantity="${item.id}"
                            data-change="1"
                            aria-label="Aumentar quantidade"
                        >+</button>
                    </div>
                </div>

                <button
                    type="button"
                    class="cart-remove"
                    data-remove="${item.id}"
                    aria-label="Remover ${item.name}"
                >×</button>
            </article>
        `).join("");
    }

    if (cartSubtotal) {
        cartSubtotal.textContent = money(getCartSubtotal());
    }

    updateCartCounters();
}

function updateCartCounters() {
    const count = getCartCount();

    $$("[data-cart-count], #cartCount, .cart-count").forEach(element => {
        element.textContent = count;
        element.classList.toggle("has-items", count > 0);
    });

    const mobileCount = $("#mobileCartCount");
    if (mobileCount) mobileCount.textContent = count;

    const mobileTotal = $("#mobileCartTotal");
    if (mobileTotal) mobileTotal.textContent = money(getCartSubtotal());

    const mobileBar = $("#mobileCartBar");
    if (mobileBar) {
        mobileBar.classList.toggle("visible", count > 0);
    }
}

/* =========================
   ABRIR E FECHAR CARRINHO
========================= */

function openCart() {
    if (!cartDrawer) return;

    cartDrawer.classList.add("open");
    cartDrawer.setAttribute("aria-hidden", "false");
    cartOverlay?.classList.add("visible");
    document.body.classList.add("cart-open");
}

function closeCart() {
    cartDrawer?.classList.remove("open");
    cartDrawer?.setAttribute("aria-hidden", "true");
    cartOverlay?.classList.remove("visible");
    document.body.classList.remove("cart-open");
}

function setupCartEvents() {
    $("#cartButton")?.addEventListener("click", openCart);
    $("#openCart")?.addEventListener("click", openCart);
    $("#mobileCartButton")?.addEventListener("click", openCart);
    $("#mobileCartBar")?.addEventListener("click", openCart);

    $("#closeCart")?.addEventListener("click", closeCart);
    $("#cartClose")?.addEventListener("click", closeCart);
    cartOverlay?.addEventListener("click", closeCart);

    $("#btnContinueShopping")?.addEventListener("click", closeCart);

    $("#btnGoMenu")?.addEventListener("click", () => {
        closeCart();
        $("#cardapio")?.scrollIntoView({ behavior: "smooth" });
    });

    cartItemsList?.addEventListener("click", event => {
        const quantityButton = event.target.closest("[data-quantity]");
        const removeButton = event.target.closest("[data-remove]");

        if (quantityButton) {
            changeQuantity(
                quantityButton.dataset.quantity,
                Number(quantityButton.dataset.change)
            );
        }

        if (removeButton) {
            removeFromCart(removeButton.dataset.remove);
        }
    });
}

/* =========================
   ETAPAS DO PEDIDO
========================= */

function showCartStep(step) {
    const steps = {
        cart: $("#stepCart"),
        checkout: $("#stepCheckout"),
        summary: $("#stepSummary")
    };

    Object.entries(steps).forEach(([name, element]) => {
        if (!element) return;
        element.hidden = name !== step;
        element.classList.toggle("active", name === step);
    });
}

function setupCheckout() {
    $("#btnProceedToCheckout")?.addEventListener("click", () => {
        if (!cart.length) {
            showToast("Adicione algum produto antes de continuar");
            return;
        }

        showCartStep("checkout");
        updateCheckoutFields();
    });

    $("#orderType")?.addEventListener("change", updateCheckoutFields);

    $("#checkoutForm")?.addEventListener("submit", event => {
        event.preventDefault();

        if (!cart.length) {
            showToast("Seu carrinho está vazio");
            return;
        }

        if (!event.currentTarget.reportValidity()) return;

        buildOrderSummary();
        showCartStep("summary");
    });

    $("#btnBackToCart")?.addEventListener("click", () => {
        showCartStep("cart");
    });

    $("#btnBackToCheckout")?.addEventListener("click", () => {
        showCartStep("checkout");
    });
}

function updateCheckoutFields() {
    const type = $("#orderType")?.value || "delivery";
    const deliveryFields = $("#deliveryFields");

    if (deliveryFields) {
        deliveryFields.hidden = type !== "delivery";
    }

    const address = $("#customerAddress");
    const number = $("#customerNumber");
    const neighborhood = $("#customerNeighborhood");

    [address, number, neighborhood].forEach(field => {
        if (field) {
            field.required = type === "delivery";
        }
    });

    const feeElement = $("#checkoutDeliveryFee");
    if (feeElement) {
        feeElement.textContent = money(getDeliveryFee());
    }

    const totalElement = $("#checkoutTotal");
    if (totalElement) {
        totalElement.textContent = money(getCartTotal());
    }
}

function buildOrderSummary() {
    const name = $("#customerName")?.value.trim() || "";
    const phone = $("#customerPhone")?.value.trim() || "";
    const type = $("#orderType")?.value || "delivery";
    const payment = $("#paymentMethod")?.value || "pix";

    const address = [
        $("#customerAddress")?.value,
        $("#customerNumber")?.value,
        $("#customerNeighborhood")?.value,
        $("#customerComplement")?.value
    ].filter(Boolean).join(", ");

    const items = cart.map(item => ({
        ...item
    }));

    const order = {
        name,
        phone,
        type,
        payment,
        address,
        notes: $("#orderNotes")?.value.trim() || "",
        items,
        subtotal: getCartSubtotal(),
        deliveryFee: type === "pickup" ? 0 : CONFIG.deliveryFee,
        total: getCartSubtotal() + (type === "pickup" ? 0 : CONFIG.deliveryFee)
    };

    const box = $("#summaryReviewBox");

    if (box) {
        box.innerHTML = `
            <div class="summary-customer">
                <span>Cliente</span>
                <strong>${escapeHTML(order.name)}</strong>
                <small>${escapeHTML(order.phone)}</small>
            </div>

            <div class="summary-delivery">
                <span>${type === "pickup" ? "Retirada no local" : "Entrega"}</span>
                ${type === "delivery" ? `<p>${escapeHTML(address)}</p>` : ""}
            </div>

            <div class="summary-products">
                ${items.map(item => `
                    <div class="summary-product">
                        <span>${item.quantity}x ${escapeHTML(item.name)}</span>
                        <strong>${money(item.price * item.quantity)}</strong>
                    </div>
                `).join("")}
            </div>

            <div class="summary-total-row">
                <span>Subtotal</span>
                <strong>${money(order.subtotal)}</strong>
            </div>

            <div class="summary-total-row">
                <span>Entrega</span>
                <strong>${money(order.deliveryFee)}</strong>
            </div>

            <div class="summary-grand-total">
                <span>Total do pedido</span>
                <strong>${money(order.total)}</strong>
            </div>

            <p class="summary-payment">
                Pagamento escolhido: ${escapeHTML(payment.toUpperCase())}
            </p>

            ${order.notes ? `
                <p class="summary-notes">
                    Observações: ${escapeHTML(order.notes)}
                </p>
            ` : ""}
        `;
    }

    return order;
}

/* =========================
   MODAL DE PAGAMENTO
========================= */

function openPaymentModal() {
    $("#paymentModalOverlay")?.classList.add("visible");
    document.body.classList.add("modal-open");
}

function closePaymentModal() {
    $("#paymentModalOverlay")?.classList.remove("visible");
    document.body.classList.remove("modal-open");
}

function setupPayment() {
    $("#btnFinalPay")?.addEventListener("click", openPaymentModal);

    $("#closePaymentModal")?.addEventListener("click", closePaymentModal);

    $("#paymentModalOverlay")?.addEventListener("click", event => {
        if (event.target.id === "paymentModalOverlay") {
            closePaymentModal();
        }
    });

    $("#btnFakePayment")?.addEventListener("click", confirmTestOrder);
}

function confirmTestOrder() {
    if (!cart.length) {
        showToast("Seu carrinho está vazio");
        closePaymentModal();
        return;
    }

    const order = buildOrderSummary();

    const newOrder = {
        ...order,
        id: "CHIC-" + Date.now().toString().slice(-7),
        status: "recebido",
        createdAt: new Date().toISOString(),
        test: true
    };

    orders.unshift(newOrder);
    activeOrder = newOrder;

    storage.set(CONFIG.storage.orders, orders);
    storage.set(CONFIG.storage.activeOrder, activeOrder);

    cart = [];
    saveCart();
    renderCart();

    closePaymentModal();
    closeCart();

    showToast("Pedido de teste confirmado!");

    setTimeout(() => {
        openTracking();
    }, 350);
}

/* =========================
   ACOMPANHAMENTO DO PEDIDO
========================= */

const orderStatuses = [
    "recebido",
    "preparando",
    "enviado",
    "entregue"
];

const statusLabels = {
    recebido: "Pedido recebido",
    preparando: "Preparando seu pedido",
    enviado: "Pedido a caminho",
    entregue: "Pedido entregue"
};

function openTracking() {
    const overlay = $("#orderTrackingOverlay");
    if (!overlay) return;

    overlay.classList.add("visible");
    document.body.classList.add("modal-open");

    renderTracking();
}

function closeTracking() {
    $("#orderTrackingOverlay")?.classList.remove("visible");
    document.body.classList.remove("modal-open");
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

    const number = $("#trackingOrderNumber");
    const status = $("#trackingStatus");

    if (number) number.textContent = activeOrder.id;
    if (status) {
        status.textContent =
            statusLabels[activeOrder.status] || "Pedido recebido";
    }

    const currentIndex = orderStatuses.indexOf(activeOrder.status);

    $$("[data-status]").forEach(element => {
        const index = orderStatuses.indexOf(element.dataset.status);

        element.classList.toggle("completed", index <= currentIndex);
        element.classList.toggle("current", index === currentIndex);
    });

    const reviewButton = $("#btnReviewOrderOpen");
    if (reviewButton) {
        reviewButton.hidden = activeOrder.status !== "entregue";
    }

    const advanceButton = $("#btnAdvanceTestStatus");
    if (advanceButton) {
        advanceButton.hidden = activeOrder.status === "entregue";
    }
}

function setupTracking() {
    $("#btnMyOrder")?.addEventListener("click", openTracking);
    $("#btnMyOrderReview")?.addEventListener("click", openTracking);

    $("#closeTracking")?.addEventListener("click", closeTracking);

    $("#orderTrackingOverlay")?.addEventListener("click", event => {
        if (event.target.id === "orderTrackingOverlay") {
            closeTracking();
        }
    });

    $("#btnAdvanceTestStatus")?.addEventListener("click", () => {
        if (!activeOrder) return;

        const currentIndex = orderStatuses.indexOf(activeOrder.status);

        if (currentIndex < orderStatuses.length - 1) {
            activeOrder.status = orderStatuses[currentIndex + 1];

            const orderIndex = orders.findIndex(
                order => order.id === activeOrder.id
            );

            if (orderIndex >= 0) {
                orders[orderIndex] = activeOrder;
            }

            storage.set(CONFIG.storage.orders, orders);
            storage.set(CONFIG.storage.activeOrder, activeOrder);

            renderTracking();
            showToast(statusLabels[activeOrder.status]);
        }
    });

    $("#btnReviewOrderOpen")?.addEventListener("click", () => {
        if (activeOrder?.status !== "entregue") return;

        closeTracking();
        openReview();
    });
}

/* =========================
   AVALIAÇÕES
========================= */

function openReview() {
    if (!activeOrder || activeOrder.status !== "entregue") {
        showToast("A avaliação estará disponível após a entrega");
        return;
    }

    selectedRating = 0;
    $("#reviewRating").value = "";
    $("#reviewDescription").value = "";

    $$("#reviewStars [data-stars]").forEach(star => {
        star.classList.remove("active");
        star.setAttribute("aria-pressed", "false");
    });

    $("#reviewModalOverlay")?.classList.add("visible");
    document.body.classList.add("modal-open");
}

function closeReview() {
    $("#reviewModalOverlay")?.classList.remove("visible");
    document.body.classList.remove("modal-open");
}

function setupReviews() {
    $("#reviewStars")?.addEventListener("click", event => {
        const button = event.target.closest("[data-stars]");
        if (!button) return;

        selectedRating = Number(button.dataset.stars);

        $("#reviewRating").value = selectedRating;

        $$("#reviewStars [data-stars]").forEach(star => {
            const active = Number(star.dataset.stars) <= selectedRating;
            star.classList.toggle("active", active);
            star.setAttribute("aria-pressed", active ? "true" : "false");
        });
    });

    $("#reviewForm")?.addEventListener("submit", event => {
        event.preventDefault();

        if (!activeOrder || activeOrder.status !== "entregue") {
            showToast("Você precisa ter um pedido entregue para avaliar");
            return;
        }

        if (!selectedRating) {
            showToast("Selecione uma nota de 1 a 5 estrelas");
            return;
        }

        const reviews = storage.get(CONFIG.storage.reviews, []);

        const alreadyReviewed = reviews.some(
            review => review.orderId === activeOrder.id
        );

        if (alreadyReviewed) {
            showToast("Este pedido já foi avaliado");
            return;
        }

        const description = $("#reviewDescription")?.value.trim() || "";

        reviews.unshift({
            id: Date.now(),
            orderId: activeOrder.id,
            name: activeOrder.name || "Cliente",
            rating: selectedRating,
            description,
            date: new Date().toISOString()
        });

        storage.set(CONFIG.storage.reviews, reviews);

        closeReview();
        renderReviews();

        showToast("Obrigado por avaliar a Osasco Chic!");
    });

    $("#closeReview")?.addEventListener("click", closeReview);

    $("#reviewModalOverlay")?.addEventListener("click", event => {
        if (event.target.id === "reviewModalOverlay") {
            closeReview();
        }
    });
}

function renderReviews() {
    const reviews = storage.get(CONFIG.storage.reviews, []);
    const container = $("#reviewsList");

    if (!container || !reviews.length) return;

    container.innerHTML = reviews.slice(0, 6).map(review => `
        <article class="review-card">
            <div class="review-card-stars">
                ${"★".repeat(review.rating)}${"☆".repeat(5 - review.rating)}
            </div>
            <p>${escapeHTML(review.description || "Uma ótima experiência!")}</p>
            <strong>${escapeHTML(review.name)}</strong>
            <small>Cliente verificado • Pedido de teste</small>
        </article>
    `).join("");
}

/* =========================
   WHATSAPP
========================= */

function buildWhatsAppMessage(order = null) {
    if (!order) {
        return "Olá! Gostaria de conhecer o cardápio da Osasco Chic.";
    }

    const lines = [
        "Olá! Gostaria de confirmar meu pedido na Osasco Chic.",
        "",
        `Pedido: ${order.id || "Novo pedido"}`,
        `Cliente: ${order.name}`,
        "",
        ...order.items.map(item =>
            `${item.quantity}x ${item.name} — ${money(item.price * item.quantity)}`
        ),
        "",
        `Subtotal: ${money(order.subtotal)}`,
        `Entrega: ${money(order.deliveryFee)}`,
        `Total: ${money(order.total)}`,
        "",
        order.type === "pickup"
            ? "Retirada no local"
            : `Endereço: ${order.address}`,
        order.notes ? `Observações: ${order.notes}` : ""
    ];

    return lines.filter(Boolean).join("\n");
}

function openWhatsApp(message) {
    const url =
        `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(message)}`;

    window.open(url, "_blank", "noopener,noreferrer");
}

function setupWhatsApp() {
    $$("[data-whatsapp], #whatsappFloat, #btnWhatsApp").forEach(button => {
        button.addEventListener("click", event => {
            event.preventDefault();
            openWhatsApp(buildWhatsAppMessage());
        });
    });

    $("#btnSendWhatsappFinal")?.addEventListener("click", () => {
        if (!activeOrder) return;

        openWhatsApp(buildWhatsAppMessage(activeOrder));
    });
}

/* =========================
   HAMBÚRGUER INTERATIVO
========================= */

const burgerLayers = [
    "top-bun",
    "lettuce",
    "tomato",
    "cheese",
    "patty",
    "bottom-bun"
];

let burgerTicking = false;

function updateBurgerScroll() {
    const stage = $("#burgerScrollStage");
    const visual = $("#burgerVisual");

    if (!stage || !visual) return;

    const rect = stage.getBoundingClientRect();
    const scrollableDistance = Math.max(
        1,
        stage.offsetHeight - window.innerHeight
    );

    const progress = Math.min(
        1,
        Math.max(0, -rect.top / scrollableDistance)
    );

    /*
      A separação acontece progressivamente conforme a rolagem.
      Ao chegar ao fim da seção, as camadas voltam a se aproximar.
    */

    const separation = Math.sin(progress * Math.PI);
    const spread = 88;

    burgerLayers.forEach((layerName, index) => {
        const layer = $(`[data-layer="${layerName}"]`);
        if (!layer) return;

        const direction = index < 3 ? -1 : 1;
        const distance = (index + 1) * spread * separation;

        const rotation = (
            index % 2 === 0 ? -1 : 1
        ) * 2.5 * separation;

        layer.style.transform =
            `translate3d(0, ${direction * distance}px, 0) rotate(${rotation}deg)`;

        layer.style.zIndex = String(20 - index);
    });

    const infoCards = $$("[data-burger-info]");

    const activeIndex = Math.min(
        infoCards.length - 1,
        Math.floor(progress * infoCards.length)
    );

    infoCards.forEach((card, index) => {
        card.classList.toggle("active", index === activeIndex);
    });

    visual.style.setProperty("--burger-progress", progress.toFixed(3));

    const stageProgress = $("#burgerProgress");
    if (stageProgress) {
        stageProgress.style.width = `${progress * 100}%`;
    }
}

function requestBurgerUpdate() {
    if (burgerTicking) return;

    burgerTicking = true;

    requestAnimationFrame(() => {
        updateBurgerScroll();
        burgerTicking = false;
    });
}

function setupBurgerExperience() {
    const stage = $("#burgerScrollStage");
    if (!stage) return;

    window.addEventListener("scroll", requestBurgerUpdate, {
        passive: true
    });

    window.addEventListener("resize", requestBurgerUpdate);

    updateBurgerScroll();
}

/* =========================
   ANIMAÇÕES DE ENTRADA
========================= */

function setupRevealAnimations() {
    const elements = $$("[data-reveal]");

    if (!elements.length) return;

    document.body.classList.add("js-ready");

    if (!("IntersectionObserver" in window)) {
        elements.forEach(element => {
            element.classList.add("revealed");
        });
        return;
    }

    const observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (!entry.isIntersecting) return;

            entry.target.classList.add("revealed");
            observer.unobserve(entry.target);
        });
    }, {
        threshold: 0.12,
        rootMargin: "0px 0px -35px 0px"
    });

    elements.forEach(element => observer.observe(element));
}

/* =========================
   ETAPAS "COMO FUNCIONA"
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
   PROGRESSO DA PÁGINA
========================= */

function setupScrollProgress() {
    const progress = $("#scrollProgress");
    if (!progress) return;

    let ticking = false;

    function update() {
        const scrollable =
            document.documentElement.scrollHeight - window.innerHeight;

        const percentage = scrollable > 0
            ? (window.scrollY / scrollable) * 100
            : 0;

        progress.style.width = `${percentage}%`;
        ticking = false;
    }

    window.addEventListener("scroll", () => {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(update);
    }, { passive: true });

    update();
}

/* =========================
   MENU MOBILE
========================= */

function setupMobileMenu() {
    const toggle = $("#menuToggle");
    const nav = $("#mainNav");

    if (!toggle || !nav) return;

    toggle.addEventListener("click", () => {
        const open = nav.classList.toggle("open");

        toggle.classList.toggle("active", open);
        toggle.setAttribute("aria-expanded", String(open));
        document.body.classList.toggle("menu-open", open);
    });

    $$("a", nav).forEach(link => {
        link.addEventListener("click", () => {
            nav.classList.remove("open");
            toggle.classList.remove("active");
            toggle.setAttribute("aria-expanded", "false");
            document.body.classList.remove("menu-open");
        });
    });
}

/* =========================
   FAQ
========================= */

function setupFAQ() {
    $$(".faq-item").forEach(item => {
        const question = $(".faq-question", item);

        if (!question) return;

        question.addEventListener("click", () => {
            const wasOpen = item.classList.contains("active");

            $$(".faq-item").forEach(other => {
                other.classList.remove("active");

                const button = $(".faq-question", other);
                button?.setAttribute("aria-expanded", "false");
            });

            if (!wasOpen) {
                item.classList.add("active");
                question.setAttribute("aria-expanded", "true");
            }
        });
    });
}

/* =========================
   NAVEGAÇÃO SUAVE
========================= */

function setupSmoothLinks() {
    $$('a[href^="#"]').forEach(link => {
        link.addEventListener("click", event => {
            const target = $(link.getAttribute("href"));
            if (!target) return;

            event.preventDefault();

            target.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });
        });
    });
}

/* =========================
   TOAST / NOTIFICAÇÕES
========================= */

let toastTimer;

function showToast(message) {
    let toast = $("#chicToast");

    if (!toast) {
        toast = document.createElement("div");
        toast.id = "chicToast";
        toast.className = "chic-toast";
        toast.setAttribute("role", "status");
        document.body.appendChild(toast);
    }

    toast.textContent = message;
    toast.classList.add("show");

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {
        toast.classList.remove("show");
    }, 2800);
}

/* =========================
   SEGURANÇA DE TEXTO
========================= */

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

/* =========================
   ANO AUTOMÁTICO
========================= */

function setupYear() {
    const year = $("#currentYear");

    if (year) {
        year.textContent = new Date().getFullYear();
    }
}

/* =========================
   INICIALIZAÇÃO
========================= */

function initOsascoChic() {
    renderProducts();
    renderCart();
    renderReviews();

    setupCategoryFilters();
    setupCartEvents();
    setupCheckout();
    setupPayment();
    setupTracking();
    setupReviews();
    setupWhatsApp();

    setupBurgerExperience();
    setupRevealAnimations();
    setupHowSteps();
    setupScrollProgress();

    setupMobileMenu();
    setupFAQ();
    setupSmoothLinks();
    setupYear();

    updateCheckoutFields();

    console.log(
        "Osasco Chic iniciado. Modo de teste local ativo — sem Supabase."
    );
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initOsascoChic);
} else {
    initOsascoChic();
}
