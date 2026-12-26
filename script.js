(() => {
"use strict";

/* =========================================
   CONFIGURAÇÃO
========================================= */

// Crie um projeto em https://supabase.com
// Depois substitua os dois valores abaixo.

const SUPABASE_URL = "COLOQUE_A_URL_DO_SEU_PROJETO";
const SUPABASE_ANON_KEY = "COLOQUE_SUA_CHAVE_ANON";

const WHATSAPP = "551145650990";
const DELIVERY_FEE = 8;
const CART_KEY = "carrinho_osasco-chic-956fb6";
const ORDER_KEY = "osasco_chic_active_order";

/* =========================================
   PRODUTOS
========================================= */

const products = [
    {
        id: 1,
        name: "Chic Classic Burger",
        category: "Hambúrgueres",
        price: 36,
        description: "Hambúrguer artesanal, queijo especial, alface, tomate e molho da casa.",
        image: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=700&q=85"
    },
    {
        id: 2,
        name: "Osasco Trufado",
        category: "Hambúrgueres",
        price: 44,
        description: "Blend artesanal, queijo cremoso e toque especial de molho trufado.",
        image: "https://images.unsplash.com/photo-1553979459-d2229ba7433b?auto=format&fit=crop&w=700&q=85"
    },
    {
        id: 3,
        name: "Chic Crispy Chicken",
        category: "Hambúrgueres",
        price: 34,
        description: "Frango crocante, pão artesanal e molho especial.",
        image: "https://images.unsplash.com/photo-1606755962773-d324e0a13086?auto=format&fit=crop&w=700&q=85"
    },
    {
        id: 4,
        name: "Batata Rústica com Alecrim",
        category: "Acompanhamentos",
        price: 22,
        description: "Batatas rústicas douradas com alecrim e temperos especiais.",
        image: "https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&w=700&q=85"
    },
    {
        id: 5,
        name: "Onion Rings Crocantes",
        category: "Acompanhamentos",
        price: 24,
        description: "Anéis de cebola empanados e crocantes.",
        image: "https://images.unsplash.com/photo-1639024471283-03518883512d?auto=format&fit=crop&w=700&q=85"
    },
    {
        id: 6,
        name: "Refrigerante Lata",
        category: "Bebidas",
        price: 7.5,
        description: "Refrigerante em lata gelado.",
        image: "https://images.unsplash.com/photo-1581636625402-29b2a704ef13?auto=format&fit=crop&w=700&q=85"
    },
    {
        id: 7,
        name: "Água Mineral com Gás",
        category: "Bebidas",
        price: 5,
        description: "Água mineral com gás.",
        image: "https://images.unsplash.com/photo-1606168094336-48f2057b7b6c?auto=format&fit=crop&w=700&q=85"
    }
];

/* =========================================
   ELEMENTOS E ESTADO
========================================= */

const $ = selector => document.querySelector(selector);

let cart = [];
let selectedCategory = "all";
let currentOrder = null;
let supabase = null;
let orderSubscription = null;
let selectedRating = 0;
let supabaseReady = false;

const money = value =>
    Number(value || 0).toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL"
    });

const escapeHTML = value =>
    String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);

function show(element) {
    if (element) element.classList.add("active");
}

function hide(element) {
    if (element) element.classList.remove("active");
}

function lockBody() {
    const opened =
        $(".cart-drawer")?.classList.contains("active") ||
        $("#paymentModalOverlay")?.classList.contains("active") ||
        $("#orderTrackingOverlay")?.classList.contains("active") ||
        $("#reviewModalOverlay")?.classList.contains("active");

    document.body.classList.toggle("no-scroll", !!opened);
}

/* =========================================
   SUPABASE
========================================= */

function loadSupabase() {
    return new Promise((resolve, reject) => {
        if (window.supabase?.createClient) {
            resolve(window.supabase);
            return;
        }

        const script = document.createElement("script");
        script.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";
        script.onload = () => {
            if (window.supabase?.createClient) {
                resolve(window.supabase);
            } else {
                reject(new Error("Biblioteca Supabase não encontrada."));
            }
        };

        script.onerror = () =>
            reject(new Error("Não foi possível carregar o Supabase."));

        document.head.appendChild(script);
    });
}

async function initializeSupabase() {
    if (
        SUPABASE_URL.includes("COLOQUE_") ||
        SUPABASE_ANON_KEY.includes("COLOQUE_")
    ) {
        console.warn("Configure a URL e a chave pública do Supabase.");
        return false;
    }

    try {
        const library = await loadSupabase();

        supabase = library.createClient(
            SUPABASE_URL,
            SUPABASE_ANON_KEY
        );

        supabaseReady = true;
        return true;
    } catch (error) {
        console.error(error);
        return false;
    }
}

/* =========================================
   CARRINHO
========================================= */

function loadCart() {
    try {
        cart = JSON.parse(localStorage.getItem(CART_KEY)) || [];
    } catch {
        cart = [];
    }

    renderCart();
}

function saveCart() {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
    renderCart();
}

function addToCart(id) {
    const product = products.find(item => item.id === id);
    if (!product) return;

    const existing = cart.find(item => item.id === id);

    if (existing) {
        existing.quantity++;
    } else {
        cart.push({
            ...product,
            quantity: 1
        });
    }

    saveCart();
    openCart();
}

function changeQuantity(id, amount) {
    const item = cart.find(product => product.id === id);
    if (!item) return;

    item.quantity += amount;

    if (item.quantity <= 0) {
        cart = cart.filter(product => product.id !== id);
    }

    saveCart();
}

function removeFromCart(id) {
    cart = cart.filter(item => item.id !== id);
    saveCart();
}

function cartSubtotal() {
    return cart.reduce(
        (total, item) => total + item.price * item.quantity,
        0
    );
}

function cartCount() {
    return cart.reduce((total, item) => total + item.quantity, 0);
}

function renderCart() {
    const list = $("#cartItemsList");
    const empty = $("#cartEmptyMsg");
    const summary = $("#cartFooterSummary");

    if (!list) return;

    const count = cartCount();
    const subtotal = cartSubtotal();

    list.innerHTML = cart.map(item => `
        <div class="cart-item">
            <div>
                <h4>${escapeHTML(item.name)}</h4>
                <p>${money(item.price)} cada</p>
                <div class="quantity-controls">
                    <button type="button" data-minus="${item.id}">−</button>
                    <span>${item.quantity}</span>
                    <button type="button" data-plus="${item.id}">+</button>
                </div>
            </div>

            <div>
                <strong>${money(item.price * item.quantity)}</strong>
                <button type="button" data-remove="${item.id}">
                    Remover
                </button>
            </div>
        </div>
    `).join("");

    if (empty) empty.style.display = count ? "none" : "block";
    if (summary) summary.style.display = count ? "block" : "none";

    $("#cartSubtotal").textContent = money(subtotal);
    $("#cartBadge").textContent = count;
    $("#mobileCartCount").textContent =
        `${count} ${count === 1 ? "item" : "itens"}`;
    $("#mobileCartTotal").textContent = money(subtotal);

    $("#mobileCartBar")?.classList.toggle("active", count > 0);
}

function renderMenu() {
    const grid = $("#menuGrid");
    if (!grid) return;

    const filtered = products.filter(product =>
        selectedCategory === "all" ||
        product.category === selectedCategory
    );

    grid.innerHTML = filtered.map(product => `
        <article class="menu-card" data-reveal>
            <img
                src="${escapeHTML(product.image)}"
                alt="${escapeHTML(product.name)}"
                loading="lazy"
            >

            <div class="menu-card-content">
                <h3>${escapeHTML(product.name)}</h3>
                <p>${escapeHTML(product.description)}</p>

                <div class="menu-card-footer">
                    <strong class="menu-card-price">
                        ${money(product.price)}
                    </strong>

                    <button
                        class="btn btn-primary btn-sm"
                        type="button"
                        data-add="${product.id}"
                    >
                        Adicionar
                    </button>
                </div>
            </div>
        </article>
    `).join("");

    observeReveals();
}

/* =========================================
   ABRIR E FECHAR CARRINHO
========================================= */

function openCart() {
    show($("#cartOverlay"));
    show($("#cartDrawer"));
    lockBody();
}

function closeCart() {
    hide($("#cartOverlay"));
    hide($("#cartDrawer"));
    lockBody();
}

function setStep(stepId) {
    document.querySelectorAll(".drawer-step").forEach(step => {
        step.classList.toggle("active", step.id === stepId);
    });
}

/* =========================================
   CHECKOUT
========================================= */

function getOrderData() {
    const type = $("#orderType").value;
    const subtotal = cartSubtotal();
    const fee = type === "Entrega" ? DELIVERY_FEE : 0;

    return {
        customer: {
            name: $("#customerName").value.trim(),
            phone: $("#customerPhone").value.trim()
        },

        delivery: {
            type,
            cep: $("#cep").value.trim(),
            street: $("#addressStreet").value.trim(),
            number: $("#addressNumber").value.trim(),
            complement: $("#addressComplement").value.trim(),
            neighborhood: $("#addressNeighborhood").value.trim()
        },

        payment: {
            method: $("#paymentMethod").value,
            change: $("#changeFor").value.trim()
        },

        notes: $("#orderNotes").value.trim(),

        items: cart.map(item => ({
            product_id: item.id,
            name: item.name,
            price: item.price,
            quantity: item.quantity
        })),

        subtotal,
        delivery_fee: fee,
        total: subtotal + fee
    };
}

function validateCheckout() {
    let valid = true;

    const name = $("#customerName").value.trim();
    const phone = $("#customerPhone").value.replace(/\D/g, "");
    const type = $("#orderType").value;

    $("#errName").textContent = "";
    $("#errPhone").textContent = "";
    $("#errCep").textContent = "";
    $("#errNumber").textContent = "";

    if (name.length < 3) {
        $("#errName").textContent = "Informe seu nome completo.";
        valid = false;
    }

    if (phone.length < 10 || phone.length > 11) {
        $("#errPhone").textContent = "Informe um WhatsApp válido.";
        valid = false;
    }

    if (type === "Entrega") {
        const cep = $("#cep").value.replace(/\D/g, "");

        if (cep.length !== 8) {
            $("#errCep").textContent = "Informe um CEP válido.";
            valid = false;
        }

        if (!$("#addressStreet").value.trim()) {
            $("#addressStreet").focus();
            valid = false;
        }

        if (!$("#addressNumber").value.trim()) {
            $("#errNumber").textContent = "Informe o número.";
            valid = false;
        }
    }

    if (!cart.length) {
        alert("Seu carrinho está vazio.");
        valid = false;
    }

    return valid;
}

function renderSummary() {
    const data = getOrderData();
    const box = $("#summaryReviewBox");

    box.innerHTML = `
        <strong>Cliente:</strong> ${escapeHTML(data.customer.name)}<br>
        <strong>Telefone:</strong> ${escapeHTML(data.customer.phone)}<br>
        <strong>Entrega:</strong> ${escapeHTML(data.delivery.type)}<br>

        ${data.delivery.type === "Entrega" ? `
            <strong>Endereço:</strong>
            ${escapeHTML(data.delivery.street)},
            ${escapeHTML(data.delivery.number)}<br>
            <strong>Bairro:</strong>
            ${escapeHTML(data.delivery.neighborhood)}<br>
            <strong>CEP:</strong> ${escapeHTML(data.delivery.cep)}<br>
        ` : ""}

        <hr>

        ${data.items.map(item => `
            ${item.quantity}x ${escapeHTML(item.name)}
            — ${money(item.price * item.quantity)}<br>
        `).join("")}

        <hr>

        <strong>Subtotal:</strong> ${money(data.subtotal)}<br>
        <strong>Entrega:</strong> ${money(data.delivery_fee)}<br>
        <strong>Total:</strong> ${money(data.total)}<br>

        <strong>Pagamento:</strong> ${escapeHTML(data.payment.method)}<br>
        <strong>Observações:</strong> ${escapeHTML(data.notes || "Nenhuma")}
    `;
}

/* =========================================
   PAGAMENTO DE TESTE E CRIAÇÃO DO PEDIDO
========================================= */

async function fakePayment() {
    if (!supabaseReady || !supabase) {
        alert(
            "O sistema de pedidos ainda não está conectado. Configure o Supabase antes de realizar testes."
        );
        return;
    }

    const button = $("#btnFakePayment");
    button.disabled = true;
    button.textContent = "Registrando pedido...";

    try {
        const data = getOrderData();

        const orderPayload = {
            customer_name: data.customer.name,
            customer_phone: data.customer.phone,
            order_type: data.delivery.type,
            cep: data.delivery.cep || null,
            street: data.delivery.street || null,
            address_number: data.delivery.number || null,
            complement: data.delivery.complement || null,
            neighborhood: data.delivery.neighborhood || null,
            payment_method: data.payment.method,
            payment_status: "simulated",
            payment_test: true,
            change_for: data.payment.change || null,
            notes: data.notes || null,
            items: data.items,
            subtotal: data.subtotal,
            delivery_fee: data.delivery_fee,
            total: data.total,
            status: "recebido"
        };

        const { data: created, error } = await supabase
            .from("orders")
            .insert(orderPayload)
            .select()
            .single();

        if (error) throw error;

        currentOrder = created;

        localStorage.setItem(ORDER_KEY, created.id);

        cart = [];
        saveCart();

        $("#checkoutForm").reset();
        closeCart();
        hide($("#paymentModalOverlay"));
        lockBody();

        alert("Pedido registrado! O pagamento foi simulado com sucesso.");

        openTracking();
        subscribeToOrder(created.id);

        sendOrderToWhatsapp(data, created.id);

    } catch (error) {
        console.error("Erro ao criar pedido:", error);

        alert(
            "Não foi possível registrar o pedido. Verifique a configuração do banco de dados."
        );
    } finally {
        button.disabled = false;
        button.textContent = "Confirmar pagamento de teste";
    }
}

/* =========================================
   WHATSAPP
========================================= */

function sendOrderToWhatsapp(data, orderId) {
    const message = [
        "*NOVO PEDIDO - OSASCO CHIC*",
        `Pedido: ${orderId}`,
        "",
        `Cliente: ${data.customer.name}`,
        `WhatsApp: ${data.customer.phone}`,
        `Tipo: ${data.delivery.type}`,
        "",
        ...data.items.map(item =>
            `${item.quantity}x ${item.name} - ${money(item.price * item.quantity)}`
        ),
        "",
        `Subtotal: ${money(data.subtotal)}`,
        `Entrega: ${money(data.delivery_fee)}`,
        `Total: ${money(data.total)}`,
        "",
        `Pagamento: ${data.payment.method}`,
        "Pagamento: SIMULAÇÃO",
        `Observações: ${data.notes || "Nenhuma"}`
    ];

    if (data.delivery.type === "Entrega") {
        message.push(
            "",
            `Endereço: ${data.delivery.street}, ${data.delivery.number}`,
            `Bairro: ${data.delivery.neighborhood}`,
            `CEP: ${data.delivery.cep}`
        );
    }

    const url =
        `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(message.join("\n"))}`;

    window.open(url, "_blank", "noopener");
}

/* =========================================
   ACOMPANHAMENTO DO PEDIDO
========================================= */

function openTracking() {
    show($("#orderTrackingOverlay"));
    lockBody();

    if (currentOrder) {
        renderTracking(currentOrder);
    } else {
        $("#trackingEmpty").hidden = false;
        $("#trackingContent").hidden = true;
    }
}

function renderTracking(order) {
    currentOrder = order;

    $("#trackingEmpty").hidden = true;
    $("#trackingContent").hidden = false;

    $("#trackingOrderNumber").textContent =
        "#" + String(order.id).slice(0, 8).toUpperCase();

    const statusLabels = {
        recebido: "Pedido recebido",
        preparando: "Fazendo pedido",
        enviado: "Enviando pedido",
        entregue: "Pedido entregue",
        cancelado: "Pedido cancelado"
    };

    $("#trackingStatus").textContent =
        statusLabels[order.status] || "Aguardando atualização";

    const stages = ["recebido", "preparando", "enviado", "entregue"];
    const currentIndex = stages.indexOf(order.status);

    document.querySelectorAll(".tracking-step").forEach(step => {
        const status = step.dataset.status;
        const index = stages.indexOf(status);

        step.classList.toggle(
            "completed",
            index >= 0 && currentIndex >= index
        );
    });

    const receivedButton = $("#btnReceivedOrder");
    const reviewButton = $("#btnReviewOrderOpen");

    receivedButton.hidden = order.status !== "enviado";
    reviewButton.hidden = order.status !== "entregue";
}

async function loadSavedOrder() {
    const id = localStorage.getItem(ORDER_KEY);

    if (!id || !supabaseReady) return;

    const { data, error } = await supabase
        .from("orders")
        .select("*")
        .eq("id", id)
        .maybeSingle();

    if (error) {
        console.error(error);
        return;
    }

    if (data) {
        currentOrder = data;
        subscribeToOrder(data.id);
    }
}

function subscribeToOrder(id) {
    if (!supabaseReady) return;

    if (orderSubscription) {
        supabase.removeChannel(orderSubscription);
    }

    orderSubscription = supabase
        .channel("customer-order-" + id)
        .on(
            "postgres_changes",
            {
                event: "UPDATE",
                schema: "public",
                table: "orders",
                filter: `id=eq.${id}`
            },
            payload => {
                currentOrder = payload.new;
                renderTracking(currentOrder);
            }
        )
        .subscribe();
}

async function confirmReceivedOrder() {
    if (!currentOrder || !supabaseReady) return;

    const { data, error } = await supabase
        .from("orders")
        .update({
            status: "entregue",
            received_at: new Date().toISOString()
        })
        .eq("id", currentOrder.id)
        .eq("status", "enviado")
        .select()
        .single();

    if (error) {
        console.error(error);
        alert("Não foi possível confirmar o recebimento.");
        return;
    }

    currentOrder = data;
    renderTracking(data);

    openReview();
}

/* =========================================
   AVALIAÇÃO
========================================= */

function openReview() {
    if (!currentOrder || currentOrder.status !== "entregue") {
        alert("Você poderá avaliar após confirmar o recebimento.");
        return;
    }

    show($("#reviewModalOverlay"));
    lockBody();
}

function closeReview() {
    hide($("#reviewModalOverlay"));
    lockBody();
}

function setRating(value) {
    selectedRating = Number(value);
    $("#reviewRating").value = selectedRating;

    document.querySelectorAll("#reviewStars button").forEach(button => {
        button.classList.toggle(
            "active",
            Number(button.dataset.stars) <= selectedRating
        );
    });
}

async function submitReview(event) {
    event.preventDefault();

    if (!currentOrder || currentOrder.status !== "entregue") {
        alert("Pedido não disponível para avaliação.");
        return;
    }

    if (selectedRating < 1 || selectedRating > 5) {
        alert("Selecione uma quantidade de estrelas.");
        return;
    }

    if (!supabaseReady) {
        alert("Supabase não está conectado.");
        return;
    }

    const description = $("#reviewDescription").value.trim();
    const files = Array.from($("#reviewPhotos").files || []);

    const submitButton = $("#reviewForm button[type='submit']");
    submitButton.disabled = true;

    try {
        const photoUrls = [];

        for (const file of files) {
            if (!file.type.startsWith("image/")) continue;

            if (file.size > 5 * 1024 * 1024) {
                throw new Error("Cada foto deve ter no máximo 5 MB.");
            }

            const extension = file.name.split(".").pop();
            const path =
                `${currentOrder.id}/${crypto.randomUUID()}.${extension}`;

            const { error: uploadError } = await supabase
                .storage
                .from("review-photos")
                .upload(path, file, {
                    contentType: file.type,
                    upsert: false
                });

            if (uploadError) throw uploadError;

            const { data: publicData } = supabase
                .storage
                .from("review-photos")
                .getPublicUrl(path);

            photoUrls.push(publicData.publicUrl);
        }

        const { error } = await supabase
            .from("reviews")
            .insert({
                order_id: currentOrder.id,
                rating: selectedRating,
                description,
                photos: photoUrls
            });

        if (error) throw error;

        alert("Obrigado! Sua avaliação foi enviada.");

        $("#reviewForm").reset();
        setRating(0);
        closeReview();

        localStorage.removeItem(ORDER_KEY);
        currentOrder = null;

        hide($("#orderTrackingOverlay"));
        lockBody();

    } catch (error) {
        console.error(error);
        alert("Erro ao enviar avaliação: " + error.message);
    } finally {
        submitButton.disabled = false;
    }
}

/* =========================================
   BUSCA DE CEP
========================================= */

async function searchCEP() {
    const input = $("#cep");
    const cep = input.value.replace(/\D/g, "");

    if (cep.length !== 8) return;

    try {
        const response = await fetch(
            `https://viacep.com.br/ws/${cep}/json/`
        );

        const data = await response.json();

        if (data.erro) {
            $("#errCep").textContent = "CEP não encontrado.";
            return;
        }

        $("#addressStreet").value = data.logradouro || "";
        $("#addressNeighborhood").value = data.bairro || "";

        $("#addressNumber").focus();

    } catch {
        $("#errCep").textContent = "Erro ao consultar o CEP.";
    }
}

/* =========================================
   MÁSCARAS
========================================= */

function maskPhone(value) {
    value = value.replace(/\D/g, "").slice(0, 11);

    if (value.length > 10) {
        return value.replace(
            /^(\d{2})(\d{5})(\d{4})$/,
            "($1) $2-$3"
        );
    }

    if (value.length > 6) {
        return value.replace(
            /^(\d{2})(\d{4})(\d{0,4})$/,
            "($1) $2-$3"
        );
    }

    if (value.length > 2) {
        return value.replace(/^(\d{2})(\d+)/, "($1) $2");
    }

    return value;
}

function maskCEP(value) {
    return value
        .replace(/\D/g, "")
        .slice(0, 8)
        .replace(/^(\d{5})(\d)/, "$1-$2");
}

/* =========================================
   TIPO DE ENTREGA
========================================= */

function updateDeliveryFields() {
    const isDelivery = $("#orderType").value === "Entrega";

    $("#deliveryFields").style.display =
        isDelivery ? "block" : "none";
}

/* =========================================
   PAGAMENTO EM DINHEIRO
========================================= */

function updatePaymentFields() {
    $("#changeDiv").style.display =
        $("#paymentMethod").value === "Dinheiro"
            ? "block"
            : "none";
}

/* =========================================
   ANIMAÇÕES DE REVELAÇÃO
========================================= */

let revealObserver;

function observeReveals() {
    if (!("IntersectionObserver" in window)) {
        document.querySelectorAll("[data-reveal], [data-reveal-text]")
            .forEach(element => element.classList.add("revealed"));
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

    document.querySelectorAll(
        "[data-reveal]:not(.revealed), [data-reveal-text]:not(.revealed)"
    ).forEach(element => revealObserver.observe(element));
}

/* =========================================
   MENU MOBILE
========================================= */

function toggleMobileMenu() {
    $(".nav")?.classList.toggle("active");
}

document.querySelectorAll(".nav-list a").forEach(link => {
    link.addEventListener("click", () => {
        $(".nav")?.classList.remove("active");
    });
});

/* =========================================
   FAQ
========================================= */

function initializeFAQ() {
    document.querySelectorAll(".faq-question").forEach(button => {
        button.addEventListener("click", () => {
            const item = button.closest(".faq-item");
            const wasActive = item.classList.contains("active");

            document.querySelectorAll(".faq-item").forEach(other => {
                other.classList.remove("active");
            });

            if (!wasActive) {
                item.classList.add("active");
            }
        });
    });
}

/* =========================================
   EVENTOS
========================================= */

function initializeEvents() {

    $("#menuGrid")?.addEventListener("click", event => {
        const button = event.target.closest("[data-add]");
        if (!button) return;

        addToCart(Number(button.dataset.add));
    });

    $("#categoryFilters")?.addEventListener("click", event => {
        const button = event.target.closest("[data-category]");
        if (!button) return;

        selectedCategory = button.dataset.category;

        document.querySelectorAll(".filter-btn").forEach(filter => {
            filter.classList.toggle("active", filter === button);
        });

        renderMenu();
    });

    $("#cartItemsList")?.addEventListener("click", event => {
        const plus = event.target.closest("[data-plus]");
        const minus = event.target.closest("[data-minus]");
        const remove = event.target.closest("[data-remove]");

        if (plus) changeQuantity(Number(plus.dataset.plus), 1);
        if (minus) changeQuantity(Number(minus.dataset.minus), -1);
        if (remove) removeFromCart(Number(remove.dataset.remove));
    });

    $("#btnCartOpen")?.addEventListener("click", openCart);
    $("#btnMobileViewCart")?.addEventListener("click", openCart);
    $("#btnCloseCart")?.addEventListener("click", closeCart);
    $("#cartOverlay")?.addEventListener("click", closeCart);

    $("#btnGoMenu")?.addEventListener("click", closeCart);

    $("#btnProceedToCheckout")?.addEventListener("click", () => {
        if (!cart.length) return;
        setStep("stepCheckout");
    });

    $("#btnBackToCart")?.addEventListener("click", () => {
        setStep("stepCart");
    });

    $("#btnBackToCheckout")?.addEventListener("click", () => {
        setStep("stepCheckout");
    });

    $("#btnReviewOrder")?.addEventListener("click", () => {
        if (!validateCheckout()) return;

        renderSummary();
        setStep("stepSummary");
    });

    $("#btnFinalPay")?.addEventListener("click", () => {
        show($("#paymentModalOverlay"));
        lockBody();
    });

    $("#btnFakePayment")?.addEventListener("click", fakePayment);

    $("#btnSendWhatsappFinal")?.addEventListener("click", () => {
        const data = getOrderData();

        const message = [
            "*PEDIDO - OSASCO CHIC*",
            `Cliente: ${data.customer.name}`,
            `WhatsApp: ${data.customer.phone}`,
            ...data.items.map(item =>
                `${item.quantity}x ${item.name} - ${money(item.price * item.quantity)}`
            ),
            `Total: ${money(data.total)}`,
            "Pagamento a combinar."
        ];

        window.open(
            `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(message.join("\n"))}`,
            "_blank",
            "noopener"
        );
    });

    $("#orderType")?.addEventListener("change", updateDeliveryFields);
    $("#paymentMethod")?.addEventListener("change", updatePaymentFields);

    $("#cep")?.addEventListener("blur", searchCEP);

    $("#cep")?.addEventListener("input", event => {
        event.target.value = maskCEP(event.target.value);
    });

    $("#customerPhone")?.addEventListener("input", event => {
        event.target.value = maskPhone(event.target.value);
    });

    $("#menuToggle")?.addEventListener("click", toggleMobileMenu);

    $("#btnMyOrder")?.addEventListener("click", openTracking);
    $("#btnCloseTracking")?.addEventListener("click", () => {
        hide($("#orderTrackingOverlay"));
        lockBody();
    });

    $("#btnReceivedOrder")?.addEventListener(
        "click",
        confirmReceivedOrder
    );

    $("#btnReviewOrderOpen")?.addEventListener("click", openReview);

    $("#btnCloseReview")?.addEventListener("click", closeReview);

    $("#reviewStars")?.addEventListener("click", event => {
        const button = event.target.closest("[data-stars]");
        if (!button) return;

        setRating(button.dataset.stars);
    });

    $("#reviewForm")?.addEventListener("submit", submitReview);

    $("#reviewPhotos")?.addEventListener("change", event => {
        const files = Array.from(event.target.files || []);

        if (files.length > 5) {
            alert("Você pode enviar no máximo 5 fotos.");
            event.target.value = "";
        }
    });

    $("#orderTrackingOverlay")?.addEventListener("click", event => {
        if (event.target === $("#orderTrackingOverlay")) {
            hide($("#orderTrackingOverlay"));
            lockBody();
        }
    });

    $("#reviewModalOverlay")?.addEventListener("click", event => {
        if (event.target === $("#reviewModalOverlay")) {
            closeReview();
        }
    });

    $("#paymentModalOverlay")?.addEventListener("click", event => {
        if (event.target === $("#paymentModalOverlay")) {
            hide($("#paymentModalOverlay"));
            lockBody();
        }
    });

    document.addEventListener("keydown", event => {
        if (event.key === "Escape") {
            closeCart();
            hide($("#paymentModalOverlay"));
            hide($("#orderTrackingOverlay"));
            closeReview();
            lockBody();
        }
    });
}

/* =========================================
   INICIALIZAÇÃO
========================================= */

async function initialize() {
    loadCart();
    renderMenu();
    initializeEvents();
    initializeFAQ();
    updateDeliveryFields();
    updatePaymentFields();
    observeReveals();

    await initializeSupabase();

    if (supabaseReady) {
        await loadSavedOrder();
    }

    console.log("Osasco Chic iniciado.");
}

document.addEventListener("DOMContentLoaded", initialize);

})();
