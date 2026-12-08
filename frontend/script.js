function getProductImageUrl(imageUrl) {

    if (!imageUrl) {
        return null;
    }

    imageUrl = String(imageUrl).trim();

    if (
        imageUrl.startsWith("http://") ||
        imageUrl.startsWith("https://") ||
        imageUrl.startsWith("blob:") ||
        imageUrl.startsWith("data:")
    ) {
        return imageUrl;
    }

    if (imageUrl.startsWith("/")) {
        return "http://localhost:8080" + imageUrl;
    }

    return "http://localhost:8080/" + imageUrl;
}
function createProductImage(imageUrl, alt, className, onError) {

    const resolvedUrl = getProductImageUrl(imageUrl);

    if (!resolvedUrl) {
        return null;
    }

    const image = document.createElement("img");

    image.alt = alt;
    image.loading = "lazy";
    image.className = className;

    let objectUrl = null;

    const showFallback = function () {

        if (objectUrl) {
            URL.revokeObjectURL(objectUrl);
            objectUrl = null;
        }

        image.remove();

        if (onError) {
            onError();
        }
    };

    image.onerror = function () {
        console.error("Product image could not be displayed:", resolvedUrl);
        showFallback();
    };

    // Do not revoke the Blob URL immediately after loading.
    image.onload = function () {
        console.log("Product image loaded successfully:", image.alt);
    };

    const token = localStorage.getItem("tyremartToken");

    if (
        token &&
        resolvedUrl.startsWith("http://localhost:8080/")
    ) {

        fetch(resolvedUrl, {
            headers: {
                Authorization: "Bearer " + token
            }
        })
        .then(response => {

            if (!response.ok) {
                throw new Error("Image HTTP error: " + response.status);
            }

            return response.blob();
        })
        .then(blob => {

            if (!blob.type.startsWith("image/")) {
                throw new Error("Server did not return a valid image.");
            }

            objectUrl = URL.createObjectURL(blob);

            image.src = objectUrl;

        })
        .catch(error => {

            console.error("Product image load failed:", error);

            showFallback();
        });

    } else {

        image.src = resolvedUrl;
    }

    return image;
}

// ==================================================
// SEARCH + FILTER PRODUCTS
// ==================================================

function applyProductFilters() {

    let searchInput =
        document.getElementById("searchInput");

    let vehicleFilter =
        document.getElementById("vehicleFilter");

    let priceFilter =
        document.getElementById("priceFilter");

    if (!searchInput || !vehicleFilter || !priceFilter) {
        return;
    }

    let searchText =
        searchInput.value.toLowerCase();

    let vehicle =
        vehicleFilter.value;

    let price =
        priceFilter.value;

    let products =
        document.querySelectorAll(".product-card");

    products.forEach(function (product) {

        let productName =
            product.querySelector("h3")
                .textContent
                .toLowerCase();

        let productDetails =
            product.querySelector("p")
                .textContent
                .toLowerCase();

        let productType =
            product.getAttribute("data-type");

        let productPrice =
            Number(
                product.getAttribute("data-price")
            );

        let searchMatch =
            productName.includes(searchText) ||
            productDetails.includes(searchText);

        let vehicleMatch =
            vehicle === "all" ||
            productType === vehicle;

        let priceMatch =
            price === "all" ||
            productPrice <= Number(price);

        if (
            searchMatch &&
            vehicleMatch &&
            priceMatch
        ) {

            product.style.display = "block";

        } else {

            product.style.display = "none";

        }

    });
2
}


// ==================================================
// SEARCH PRODUCTS
// ==================================================

function searchProducts() {

    applyProductFilters();

}


// ==========================================
// FILTER PRODUCTS
// ==========================================

function filterProducts() {

    const searchText =
        document.getElementById("searchInput")?.value.toLowerCase().trim() || "";

    const selectedVehicle =
        document.getElementById("vehicleFilter")?.value.toLowerCase() || "all";

    const selectedType =
        document.getElementById("productTypeFilter")?.value.toLowerCase() || "all";

    const selectedBrand =
        document.getElementById("brandFilter")?.value.toLowerCase().trim() || "";

    const selectedSize =
        document.getElementById("sizeFilter")?.value.toLowerCase().trim() || "";

    const productCount =
        document.getElementById("productCount");

    const productContainer =
        document.getElementById("productContainer");

    const productCards =
        document.querySelectorAll("#productContainer .product-card");

    let visibleProductCount = 0;

    productCards.forEach(card => {

        const productName =
            card.querySelector(".product-name")
                ?.innerText.toLowerCase() || "";

        const productBrand =
            (card.dataset.brand || "").toLowerCase();

        const productVehicle =
            (card.dataset.vehicle || "").toLowerCase();

        const productType =
            (card.dataset.type || "").toLowerCase();

        const productSize =
            (card.dataset.size || "").toLowerCase();

        // Search by product name or brand
        const searchMatch =
            searchText === "" ||
            productName.includes(searchText) ||
            productBrand.includes(searchText);

        // Product Type
        const typeMatch =
            selectedType === "all" ||
            productType === selectedType;

        // Brand
        const brandMatch =
            selectedBrand === "" ||
            productBrand.includes(selectedBrand);

        // Vehicle
        const vehicleMatch =
            selectedVehicle === "all" ||
            productVehicle === selectedVehicle ||
            (
                selectedVehicle === "truck" &&
                productVehicle.includes("commercial")
            );

        // Size
        const sizeMatch =
            selectedSize === "" ||
            productSize.includes(selectedSize);

        // Final Filter
        if (
            searchMatch &&
            typeMatch &&
            brandMatch &&
            vehicleMatch &&
            sizeMatch
        ) {

            card.style.display = "";
            visibleProductCount++;

        } else {

            card.style.display = "none";

        }

    });

    // Update product count
    if (productCount) {

        productCount.textContent =
            `${visibleProductCount} ${visibleProductCount === 1 ? "product" : "products"} found`;

    }

    // Empty result message
    if (productContainer) {

        let emptyState =
            productContainer.querySelector(".filter-empty-state");

        if (visibleProductCount === 0) {

            if (!emptyState) {

                emptyState = document.createElement("p");

                emptyState.className = "filter-empty-state";

                emptyState.textContent =
                    "No products match your selected filters.";

                productContainer.appendChild(emptyState);

            }

        } else {

            emptyState?.remove();

        }

    }

}

// ==========================================
// LOAD PRODUCTS FROM DATABASE
// ==========================================

async function loadProductsFromAPI() {

    const productContainer =
        document.getElementById("productContainer");

    if (!productContainer) return;

    const vehicleFilter =
        document.getElementById("vehicleFilter");

    const requestedVehicle =
        new URLSearchParams(window.location.search)
            .get("vehicleType")
            ?.trim()
            .toLowerCase();

    if (vehicleFilter && requestedVehicle) {

        const vehicleAliases = {
            commercial: "truck"
        };

        const vehicle =
            vehicleAliases[requestedVehicle] || requestedVehicle;

        if (
            Array.from(vehicleFilter.options)
                .some(option => option.value === vehicle)
        ) {
            vehicleFilter.value = vehicle;
        }
    }

    try {

        const response = await fetch(
            "http://localhost:8080/api/products"
        );

        if (!response.ok) {
            throw new Error("Failed to load products.");
        }

        const products = await response.json();

        productContainer.innerHTML = "";

        if (!Array.isArray(products)) {
            throw new Error("Invalid product response.");
        }

        // ==========================================
        // POPULATE BRAND SUGGESTIONS
        // ==========================================

        const brandOptions =
            document.getElementById("brandOptions");

        if (brandOptions) {

            brandOptions.innerHTML = "";

            const brands = [...new Set(
                products
                    .map(product => product.brand?.trim())
                    .filter(Boolean)
            )].sort();

            brands.forEach(brand => {

                const option = document.createElement("option");

                option.value = brand;

                brandOptions.appendChild(option);

            });
        }

        // ==========================================
        // POPULATE SIZE SUGGESTIONS
        // ==========================================

        const sizeOptions =
            document.getElementById("sizeOptions");

        if (sizeOptions) {

            sizeOptions.innerHTML = "";

            const sizes = [...new Set(
                products
                    .map(product => product.size?.trim())
                    .filter(Boolean)
            )].sort();

            sizes.forEach(size => {

                const option = document.createElement("option");

                option.value = size;

                sizeOptions.appendChild(option);

            });
        }

        // ==========================================
        // CHECK EMPTY PRODUCTS
        // ==========================================

        if (products.length === 0) {

            productContainer.innerHTML =
                '<p class="products-message">No tyres are available right now.</p>';

            const productCount =
                document.getElementById("productCount");

            if (productCount) {
                productCount.textContent = "0 products found";
            }

            return;
        }

        // ==========================================
        // CREATE PRODUCT CARDS
        // ==========================================

        products.forEach(product => {

            const productCard =
                document.createElement("div");

            productCard.className = "product-card";

            // Store filter values
            productCard.dataset.type =
                (product.productType || "").toLowerCase();

            productCard.dataset.brand =
                (product.brand || "").toLowerCase();

            productCard.dataset.size =
                (product.size || "").toLowerCase();

            productCard.dataset.vehicle =
                (product.vehicleType || "").toLowerCase();

            productCard.dataset.price =
                Number(product.price) || 0;

            productCard.innerHTML = `

                <div
                    class="product-click"
                    onclick="openProductDetails(${product.id})"
                    style="cursor: pointer;"
                >

                    <div class="product-image" aria-hidden="true"></div>

                    <h3 class="product-name">
                        ${product.name || "Unnamed Product"}
                    </h3>

                    <p class="product-brand">
                        <strong>Brand:</strong>
                        ${product.brand || "N/A"}
                    </p>

                    <p class="product-type">
                        <strong>Type:</strong>
                        ${product.productType || "N/A"}
                    </p>

                    <p class="product-size">
                        <strong>Size:</strong>
                        ${product.size || "N/A"}
                    </p>

                    <p class="product-vehicle">
                        <strong>Vehicle:</strong>
                        ${product.vehicleType || "N/A"}
                    </p>

                    <p class="product-price">
                        <strong>Price:</strong>
                        ₹${product.price}
                    </p>

                    <p>
                        <strong>Stock:</strong>
                        ${product.stock}
                    </p>

                </div>

                <button
                    onclick="event.stopPropagation(); addToCart(${product.id})"
                >
                    Add to Cart
                </button>

            `;

            productContainer.appendChild(productCard);

            const visual =
                productCard.querySelector(".product-image");

            const tyreMark = document.createElement("span");

            tyreMark.className = "product-tyre-mark";
            tyreMark.setAttribute("aria-hidden", "true");
            tyreMark.textContent = "TM";

            const productImage = createProductImage(
                product.imageUrl,
                product.name || "Product image",
                "product-tyre-image",
                function () {
                    visual.replaceChildren(tyreMark);
                }
            );

            if (productImage) {
                visual.replaceChildren(productImage);
            } else {
                visual.appendChild(tyreMark);
            }

        });

        // Apply filters
        filterProducts();

    } catch (error) {

        console.error("Product API Error:", error);

        productContainer.innerHTML = `
            <p class="products-message">
                Unable to load products. Please make sure the backend is running.
            </p>
        `;
    }
}

// ==========================================
// LOAD HOMEPAGE FEATURED PRODUCTS
// ==========================================

async function loadHomepageProducts() {

    const productContainer =
        document.getElementById("homeProductContainer");

    if (!productContainer) {
        return;
    }

    try {

        const response =
            await fetch("http://localhost:8080/api/products");

        if (!response.ok) {
            throw new Error(`Failed to load featured tyres (HTTP ${response.status}).`);
        }

        const products = await response.json();

        productContainer.replaceChildren();

        if (!Array.isArray(products) || products.length === 0) {

            const emptyMessage = document.createElement("p");
            emptyMessage.className = "home-products-message";
            emptyMessage.textContent = "No tyres are available right now.";

            productContainer.appendChild(emptyMessage);

            return;
        }

        // Display first 4 products
        products.slice(0, 4).forEach(product => {

            const card = document.createElement("article");

            card.className = "product-card home-product-card";

            // Product Image
            const visual = document.createElement("div");

            visual.className = "product-image";
            visual.setAttribute("aria-hidden", "true");

            const tyreMark = document.createElement("span");

            tyreMark.className = "home-tyre-mark";
            tyreMark.textContent = "TM";

            visual.appendChild(tyreMark);

            const productImage = createProductImage(
                product.imageUrl,
                product.name || "Product image",
                "home-product-image",
                function () {
                    visual.replaceChildren(tyreMark);
                }
            );

            if (productImage) {
                visual.replaceChildren(productImage);
            }

            // Vehicle
            const vehicle = document.createElement("p");

            vehicle.className = "home-product-type";

            vehicle.innerHTML =
                `<strong>Vehicle:</strong> ${product.vehicleType || "N/A"}`;

            // Product Name
            const name = document.createElement("h3");

            name.className = "product-name";
            name.textContent = product.name || "Tyre";

            // Brand
            const brand = document.createElement("p");

            brand.className = "home-product-brand";

            brand.innerHTML =
                `<strong>Brand:</strong> ${product.brand || "N/A"}`;

            // Product Type (Tyre / Tube)
            const productType = document.createElement("p");

            productType.className = "home-product-category";

            productType.innerHTML =
                `<strong>Product Type:</strong> ${product.productType || "N/A"}`;

            // Product Size
            const size = document.createElement("p");

            size.className = "home-product-size";

            size.innerHTML =
                `<strong>Size:</strong> ${product.size || "N/A"}`;

            // Price
            const price = document.createElement("p");

            price.className = "price";

            const productPrice = Number(product.price);

            price.textContent = Number.isFinite(productPrice)
                ? new Intl.NumberFormat("en-IN", {
                    style: "currency",
                    currency: "INR",
                    maximumFractionDigits: 0
                }).format(productPrice)
                : "Price unavailable";

            // Stock
            const stock = document.createElement("p");

            stock.className = "home-product-stock";

            stock.innerHTML =
                `<strong>Stock:</strong> ${product.stock ?? 0}`;

            // Actions
            const actions = document.createElement("div");

            actions.className = "home-product-actions";

            const detailsLink = document.createElement("a");

            detailsLink.className = "home-details-link";

            detailsLink.href =
                `product-details.html?id=${encodeURIComponent(product.id)}`;

            detailsLink.textContent = "Details";

            const addButton = document.createElement("button");

            addButton.type = "button";
            addButton.textContent = "Add to cart";

            addButton.addEventListener("click", () => {
                addToCart(product.id);
            });

            actions.append(detailsLink, addButton);

            // Add all elements to product card
            card.append(
                visual,
                vehicle,
                name,
                brand,
                productType,
                size,
                price,
                stock,
                actions
            );

            productContainer.appendChild(card);

        });

    } catch (error) {

        console.error("Featured products error:", error);

        productContainer.replaceChildren();

        const errorMessage = document.createElement("p");

        errorMessage.className = "home-products-message";

        errorMessage.textContent =
            "Unable to load tyres. Please check that the shop server is running.";

        productContainer.appendChild(errorMessage);

    }
}

// ==================================================
// VIEW PRODUCT DETAILS
// ==================================================

function viewProductDetails(id) {

    window.location.href =
        "product-details.html?id=" + id;

}


// ==================================================
// LOAD PRODUCT DETAILS
// ==================================================

async function loadProductDetails() {

    const productDetails =
        document.getElementById("productDetails");

    if (!productDetails) {
        return;
    }

    const urlParams =
        new URLSearchParams(window.location.search);

    const productId =
        urlParams.get("id");

    if (!productId) {

        productDetails.innerHTML = `
            <p>
                Product ID not found.
            </p>
        `;

        return;
    }

    try {

        const response =
            await fetch(
                "http://localhost:8080/api/products/" + productId
            );

        if (!response.ok) {
            throw new Error("Product not found");
        }

        const product =
            await response.json();

        const detailsImage = document.querySelector(".details-image");
        const fallbackImage = document.createElement("span");
        fallbackImage.className = "product-details-fallback";
        fallbackImage.textContent = "TM";
        fallbackImage.setAttribute("aria-hidden", "true");

        if (detailsImage) {
            const productImage = createProductImage(
                product.imageUrl,
                product.name || "Product image",
                "product-details-image",
                function () {
                    detailsImage.replaceChildren(fallbackImage);
                }
            );

            if (productImage) {
                detailsImage.replaceChildren(productImage);
            } else {
                detailsImage.replaceChildren(fallbackImage);
            }
        }

        productDetails.innerHTML = `

            <h1>
                ${product.name}
            </h1>

            <p>
                <strong>Brand:</strong>
                ${product.brand}
            </p>

            <p>
                <strong>Vehicle Type:</strong>
                ${product.vehicleType}
            </p>

            <p class="product-price">
                <strong>Price:</strong>
                ₹${product.price}
            </p>

            <p>
                <strong>Available Stock:</strong>
                ${product.stock}
            </p>

            <p>
                <strong>Category:</strong>
                ${product.category
                ? product.category.name
                : "General"
            }
            </p>

            <button
                onclick="addToCart(${product.id})"
            >
                Add to Cart
            </button>

            <br><br>

            <button
                onclick="window.location.href='products.html'"
            >
                ← Back to Products
            </button>

        `;

    } catch (error) {

        console.error(
            "Product Details Error:",
            error
        );

        productDetails.innerHTML = `
            <p>
                Unable to load product details.
            </p>

            <button
                onclick="window.location.href='products.html'"
            >
                Back to Products
            </button>
        `;
    }
}


// ==================================================
// ADD PRODUCT DETAILS TO CART
// ==================================================

function addProductDetailsToCart(
    id,
    name,
    price
) {

    let cart =
        JSON.parse(
            localStorage.getItem("cart")
        ) || [];

    // Check if this product is already in cart
    let existingProduct =
        cart.find(
            item =>
                Number(item.id) === Number(id)
        );

    if (existingProduct) {

        alert(
            name +
            " is already in your cart!"
        );

        return;
    }

    // Add new product
    let product = {
        id: Number(id),
        name: name,
        price: Number(price),
        quantity: 1
    };

    cart.push(product);

    localStorage.setItem(
        "cart",
        JSON.stringify(cart)
    );

    alert(
        name +
        " added to cart!"
    );
}



// ==================================================
// BUY PRODUCT NOW
// ==================================================

function buyProductNow(
    name,
    price
) {

    let quantityInput =
        document.getElementById(
            "quantity"
        );

    let quantity =
        Number(
            quantityInput.value
        );

    if (quantity < 1) {

        alert(
            "Quantity must be at least 1."
        );

        return;

    }

    for (
        let i = 0;
        i < quantity;
        i++
    ) {

        addProductToCart(
            name,
            price
        );

    }

    window.location.href =
        "checkout.html";

}


// ==================================================
// OLD VIEW PRODUCT FUNCTION
// ==================================================

function viewProduct() {

    window.location.href =
        "product-details.html";

}


// ==================================================
// BUY NOW
// ==================================================

function buyNow() {

    window.location.href =
        "checkout.html";

}


// ==================================================
// SHOPPING CART
// ==================================================

let cart =
    JSON.parse(
        localStorage.getItem("cart")
    ) || [];


// ==================================================
// ADD PRODUCT TO CART
// ==================================================

function addProductToCart(
    name,
    price
) {

    let product = {

        name: name,

        price: price

    };

    cart.push(product);

    localStorage.setItem(
        "cart",
        JSON.stringify(cart)
    );

    alert(
        name +
        " added to cart!"
    );

}


// ==================================================
// OLD addToCart FUNCTION
// ==================================================

function addToCart(productId) {

    fetch("http://localhost:8080/api/products/" + productId)
        .then(response => {
            if (!response.ok) {
                throw new Error("Product not found");
            }

            return response.json();
        })
        .then(product => {

            let cart = JSON.parse(localStorage.getItem("cart")) || [];

            // Check whether product is already in cart
            let existingProduct = cart.find(
                item => item.id === product.id
            );

            if (existingProduct) {
                alert(product.name + " is already in your cart!");
                return;
            }

            // Add new product only once
            cart.push({
                id: product.id,
                name: product.name,
                brand: product.brand,
                price: product.price,
                vehicleType: product.vehicleType,
                quantity: 1
            });

            localStorage.setItem("cart", JSON.stringify(cart));

            alert(product.name + " added to cart!");

        })
        .catch(error => {
            console.error("Error:", error);
            alert("Unable to add product to cart.");
        });
}


// ==================================================
// DISPLAY CART
// ==================================================

function displayCart() {

    let cartContainer =
        document.getElementById(
            "cartContainer"
        );

    let totalItems =
        document.getElementById(
            "totalItems"
        );

    let totalPrice =
        document.getElementById(
            "totalPrice"
        );

    if (!cartContainer) {
        return;
    }

    cartContainer.innerHTML = "";

    let total = 0;
    let itemCount = 0;

    if (cart.length === 0) {
        const emptyState = document.createElement("div");
        emptyState.className = "cart-empty-state";

        const icon = document.createElement("span");
        icon.className = "cart-empty-icon";
        icon.setAttribute("aria-hidden", "true");
        icon.textContent = "▣";

        const title = document.createElement("h3");
        title.textContent = "Your cart is waiting";

        const message = document.createElement("p");
        message.textContent =
            "You haven't added any tyres yet. Explore the range and find the right fit.";

        const link = document.createElement("a");
        link.className = "cart-empty-link";
        link.href = "products.html";
        link.textContent = "Browse tyres";

        emptyState.append(icon, title, message, link);
        cartContainer.appendChild(emptyState);
    }

    cart.forEach(
        function (product, index) {

            // Make sure quantity exists
            if (!product.quantity) {
                product.quantity = 1;
            }

            let quantity =
                Number(product.quantity);

            let price =
                Number(product.price);

            let subtotal =
                price * quantity;

            total =
                total + subtotal;

            itemCount =
                itemCount + quantity;

            let item =
                document.createElement("div");

            item.className =
                "cart-item";

            item.innerHTML = `

                <h3>
                    ${product.name}
                </h3>

                <p>
                    Price: ₹${price}
                </p>

                <div class="quantity-control">

                    <button
                        onclick="decreaseQuantity(${index})">

                        −

                    </button>

                    <span>
                        ${quantity}
                    </span>

                    <button
                        onclick="increaseQuantity(${index})">

                        +

                    </button>

                </div>

                <p>
                    Subtotal:
                    ₹${subtotal}
                </p>

                <button
                    onclick="removeFromCart(${index})">

                    Remove

                </button>

            `;

            cartContainer.appendChild(
                item
            );

        }
    );

    // Save quantity changes
    localStorage.setItem(
        "cart",
        JSON.stringify(cart)
    );

    if (totalItems) {

        totalItems.textContent =
            itemCount;

    }

    if (totalPrice) {

        totalPrice.textContent =
            total;

    }

}


// ==================================================
// REMOVE PRODUCT FROM CART
// ==================================================

function removeFromCart(index) {

    cart.splice(
        index,
        1
    );

    localStorage.setItem(
        "cart",
        JSON.stringify(cart)
    );

    displayCart();

}
// ==================================================
// INCREASE PRODUCT QUANTITY
// ==================================================

function increaseQuantity(index) {

    cart[index].quantity =
        Number(cart[index].quantity || 1) + 1;

    localStorage.setItem(
        "cart",
        JSON.stringify(cart)
    );

    displayCart();

}


// ==================================================
// DECREASE PRODUCT QUANTITY
// ==================================================

function decreaseQuantity(index) {

    let quantity =
        Number(cart[index].quantity || 1);

    if (quantity > 1) {

        cart[index].quantity =
            quantity - 1;

    } else {

        // If quantity is already 1,
        // remove the product from cart

        cart.splice(
            index,
            1
        );

    }

    localStorage.setItem(
        "cart",
        JSON.stringify(cart)
    );

    displayCart();

}

// ==================================================
// CHECKOUT
// ==================================================

function checkout() {

    if (cart.length === 0) {

        alert("Your cart is empty!");

        return;
    }

    window.location.href = "checkout.html";
}

function displayCheckoutSummary() {
    const itemsContainer = document.getElementById("checkoutItems");
    const itemCountElement = document.getElementById("checkoutItemCount");
    const totalElement = document.getElementById("checkoutTotal");

    if (!itemsContainer || !itemCountElement || !totalElement) {
        return;
    }

    itemsContainer.replaceChildren();

    let itemCount = 0;
    let total = 0;

    cart.forEach(product => {
        const quantity = Number(product.quantity || 1);
        const price = Number(product.price);
        const subtotal = price * quantity;

        itemCount += quantity;
        total += subtotal;

        const itemRow = document.createElement("div");
        itemRow.className = "checkout-item";

        const itemText = document.createElement("div");
        const itemName = document.createElement("strong");
        itemName.textContent = product.name || "Tyre";

        const itemQuantity = document.createElement("span");
        itemQuantity.textContent = `Qty ${quantity}`;
        itemText.append(itemName, itemQuantity);

        const itemPrice = document.createElement("strong");
        itemPrice.textContent = new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 0
        }).format(subtotal);

        itemRow.append(itemText, itemPrice);
        itemsContainer.appendChild(itemRow);
    });

    if (cart.length === 0) {
        const emptyMessage = document.createElement("p");
        emptyMessage.className = "checkout-summary-state";
        emptyMessage.textContent = "Your cart is empty. Add tyres before checkout.";
        itemsContainer.appendChild(emptyMessage);
    }

    itemCountElement.textContent = String(itemCount);
    totalElement.textContent = new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0
    }).format(total);
}


// ==================================================
// REGISTER - PUBLIC CUSTOMER REGISTRATION
// ==================================================

const registerForm = document.getElementById("registerForm");

if (registerForm) {

    registerForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        const name =
            document.getElementById("registerName").value.trim();

        const email =
            document.getElementById("registerEmail").value.trim();

        const phone =
            document.getElementById("registerPhone").value.trim();

        const password =
            document.getElementById("registerPassword").value;

        if (!name || !email || !phone || !password) {
            alert("Please fill in all required fields.");
            return;
        }

        if (!/^[0-9]{10}$/.test(phone)) {
            alert("Please enter a valid 10-digit mobile number.");
            return;
        }

        const submitButton =
            registerForm.querySelector('button[type="submit"]');

        try {

            if (submitButton) {
                submitButton.disabled = true;
                submitButton.textContent = "Creating account...";
            }

            const response = await fetch(
                "http://localhost:8080/api/auth/register",
                {
                    method: "POST",

                    headers: {
                        "Content-Type": "application/json"
                    },

                    body: JSON.stringify({
                        name: name,
                        email: email,
                        password: password,
                        phone: phone
                    })
                }
            );

            const responseText = await response.text();

            let data = {};

            if (responseText.trim()) {
                try {
                    data = JSON.parse(responseText);
                } catch (error) {
                    data = {
                        message: responseText.trim()
                    };
                }
            }

            if (!response.ok) {

                throw new Error(
                    data.message ||
                    data.error ||
                    `Registration failed (HTTP ${response.status}).`
                );
            }

            alert("Registration successful! Please log in.");

            window.location.href = "login.html";

        } catch (error) {

            console.error("Registration error:", error);

            if (error instanceof TypeError) {
                alert(
                    "Unable to reach TyreMart backend. " +
                    "Please check that Spring Boot is running."
                );
            } else {
                alert(error.message || "Registration failed.");
            }

        } finally {

            if (submitButton) {
                submitButton.disabled = false;
                submitButton.textContent = "Create Account";
            }
        }
    });
}
// ==================================================
// LOGIN - BACKEND + JWT
// ==================================================

const loginForm = document.getElementById("loginForm");

const adminLoginDialog = document.getElementById("adminLoginDialog");
const openAdminDashboardButton = document.getElementById("openAdminDashboard");
const stayOnLoginPageButton = document.getElementById("stayOnLoginPage");

const API_BASE_URL = "http://localhost:8080";

// ==================================================
// ADMIN LOGIN DIALOG
// ==================================================

if (openAdminDashboardButton) {
    openAdminDashboardButton.addEventListener("click", function () {
        window.location.href = "admin.html";
    });
}

if (stayOnLoginPageButton && adminLoginDialog) {
    stayOnLoginPageButton.addEventListener("click", function () {
        adminLoginDialog.close();
    });
}

// ==================================================
// LOGIN FORM
// ==================================================

if (loginForm) {
    loginForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const email = document.getElementById("loginEmail").value.trim();
        const password = document.getElementById("loginPassword").value;

        if (!email || !password) {
            alert("Please enter your email and password.");
            return;
        }

        const submitButton = loginForm.querySelector('button[type="submit"]');

        if (submitButton) {
            submitButton.disabled = true;
            submitButton.textContent = "Signing in...";
        }

        try {
            const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    email: email,
                    password: password
                })
            });

            const responseText = await response.text();

            let data = {};

            if (responseText) {
                try {
                    data = JSON.parse(responseText);
                } catch (parseError) {
                    console.error("Login response was not valid JSON.");
                    throw new Error(
                        `The server returned an invalid response (HTTP ${response.status}).`
                    );
                }
            }

            if (!response.ok) {
                throw new Error(
                    data.message ||
                    data.error ||
                    `Login failed (HTTP ${response.status}).`
                );
            }

            // The backend must return a JWT token.
            if (typeof data.token !== "string" || !data.token.trim()) {
                console.error("Login response does not contain a token field.");
                throw new Error(
                    "The server did not return an authentication token. Please check the backend login response."
                );
            }

            // Determine the user's role.
            const role = String(data.role || "").trim().toUpperCase();

            if (!role) {
                throw new Error(
                    "The server did not return your account role. Please check the backend login response."
                );
            }

            // Save the token used for authenticated API requests.
            localStorage.setItem("tyremartToken", data.token);

            // Save the login response and user details.
            localStorage.setItem("tyremartUser", JSON.stringify(data));

            // Keep this flag for existing frontend code that uses it.
            localStorage.setItem("isLoggedIn", "true");

            console.info("Login successful. Authentication data saved.");
            console.log(
    "Token saved:",
    !!localStorage.getItem("tyremartToken")
);

console.log(
    "User saved:",
    !!localStorage.getItem("tyremartUser")
);

console.log(
    "Saved role:",
    JSON.parse(localStorage.getItem("tyremartUser") || "{}").role
);

            // Open the admin dialog for ADMIN accounts.
            if (role === "ADMIN" && adminLoginDialog) {
                adminLoginDialog.showModal();
                return;
            }

            alert("Login successful!");
            window.location.href = "index.html";

        } catch (error) {
            console.error("Login error:", error.message);

            alert(error.message || "Unable to connect to the TyreMart server.");

        } finally {
            if (submitButton) {
                submitButton.disabled = false;
                submitButton.innerHTML = 'Sign in <span aria-hidden="true">→</span>';
            }
        }
    });
}
// =====================================
// FORGOT PASSWORD - BACKEND CONNECTION
// =====================================

const showForgotPasswordButton =
    document.getElementById("showForgotPassword");

const forgotPasswordSection =
    document.getElementById("forgotPasswordSection");

const backToLoginButton =
    document.getElementById("backToLogin");

const forgotPasswordForm =
    document.getElementById("forgotPasswordForm");

const resetPasswordMessage =
    document.getElementById("resetPasswordMessage");
// SHOW FORGOT PASSWORD FORM
if (showForgotPasswordButton && forgotPasswordSection) {

    showForgotPasswordButton.addEventListener("click", function () {

        loginForm.hidden = true;
        forgotPasswordSection.hidden = false;

    });

}

// BACK TO LOGIN
if (backToLoginButton && forgotPasswordSection && loginForm) {

    backToLoginButton.addEventListener("click", function () {

        forgotPasswordSection.hidden = true;
        loginForm.hidden = false;

        forgotPasswordForm.reset();
        resetPasswordMessage.textContent = "";

    });

}


// SUBMIT RESET REQUEST
if (forgotPasswordForm) {

    forgotPasswordForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        const email = document.getElementById("resetEmail").value.trim();
        const mobile = document.getElementById("resetMobile").value.trim();

        if (!/^[6-9][0-9]{9}$/.test(mobile)) {
            resetPasswordMessage.textContent =
                "Enter a valid 10-digit mobile number.";
            return;
        }

        const submitButton =
            forgotPasswordForm.querySelector('button[type="submit"]');

        submitButton.disabled = true;
        submitButton.textContent = "Submitting...";

        try {

            const response = await fetch(
                `${API_BASE_URL}/api/password-reset-requests`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({ email, mobile })
                }
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error("Request failed.");
            }

            resetPasswordMessage.textContent = result.message;
            forgotPasswordForm.reset();

        } catch (error) {

            resetPasswordMessage.textContent =
                "Unable to connect to server. Please try again.";

            console.error(error);

        } finally {

            submitButton.disabled = false;
            submitButton.textContent = "Submit Reset Request";

        }

    });

}
// BACK TO LOGIN
if (backToLoginButton && forgotPasswordSection) {

    backToLoginButton.addEventListener("click", function () {

        forgotPasswordSection.hidden = true;
        loginForm.hidden = false;

    });

}

// SHOW FORGOT PASSWORD FORM
if (showForgotPasswordButton) {

    showForgotPasswordButton.addEventListener("click", function () {

        loginForm.hidden = true;
        forgotPasswordSection.hidden = false;

    });

}


// BACK TO LOGIN
if (backToLoginButton) {

    backToLoginButton.addEventListener("click", function () {

        forgotPasswordSection.hidden = true;
        loginForm.hidden = false;

        forgotPasswordForm.reset();
        resetPasswordMessage.textContent = "";

    });

}


// SUBMIT PASSWORD RESET REQUEST
if (forgotPasswordForm) {

    forgotPasswordForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        const email = document.getElementById("resetEmail")
            .value.trim();

        const mobile = document.getElementById("resetMobile")
            .value.trim();

        if (!/^[6-9][0-9]{9}$/.test(mobile)) {

            resetPasswordMessage.textContent =
                "Enter a valid 10-digit mobile number.";

            return;
        }

        const submitButton =
            forgotPasswordForm.querySelector('button[type="submit"]');

        submitButton.disabled = true;
        submitButton.textContent = "Submitting...";

        resetPasswordMessage.textContent = "";

        try {

            const response = await fetch(
                `${API_BASE_URL}/api/password-reset-requests`,
                {
                    method: "POST",

                    headers: {
                        "Content-Type": "application/json"
                    },

                    body: JSON.stringify({
                        email: email,
                        mobile: mobile
                    })
                }
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error("Unable to submit your request.");
            }

            resetPasswordMessage.textContent = result.message;

            forgotPasswordForm.reset();

        } catch (error) {

            resetPasswordMessage.textContent =
                "Unable to connect to the server. Please try again.";

            console.error("Password reset request error:", error);

        } finally {

            submitButton.disabled = false;
            submitButton.textContent = "Submit Reset Request";

        }

    });

}

// ==================================================
// LOGOUT
// ==================================================

function logoutUser() {

    let dialog = document.getElementById("logoutConfirmDialog");

    if (!dialog) {
        dialog = document.createElement("dialog");
        dialog.id = "logoutConfirmDialog";
        dialog.className = "logout-confirm-dialog";
        dialog.setAttribute("aria-labelledby", "logoutConfirmTitle");
        dialog.innerHTML = `
            <span class="logout-confirm-icon" aria-hidden="true">TM</span>
            <p class="logout-confirm-eyebrow">TYREMART ACCOUNT</p>
            <h2 id="logoutConfirmTitle">Are you sure you want to log out?</h2>
            <p class="logout-confirm-copy">You can sign in again at any time to view your account and orders.</p>
            <div class="logout-confirm-actions">
                <button type="button" class="logout-confirm-yes">Log out</button>
                <button type="button" class="logout-confirm-no">Stay signed in</button>
            </div>
        `;
        document.body.appendChild(dialog);

        dialog.querySelector(".logout-confirm-yes").addEventListener("click", function () {
            localStorage.removeItem("tyremartToken");
            localStorage.removeItem("tyremartUser");
            localStorage.removeItem("isLoggedIn");
            window.location.href = "login.html";
        });

        dialog.querySelector(".logout-confirm-no").addEventListener("click", function () {
            dialog.close();
        });
    }

    dialog.showModal();

}


// ==================================================
// UPDATE NAVBAR LOGIN STATUS
// ==================================================

function updateNavbar() {

    let authSection =
        document.getElementById(
            "authSection"
        );

    if (!authSection) {
        return;
    }

    let token =
        localStorage.getItem(
            "tyremartToken"
        );

    let userData =
        localStorage.getItem(
            "tyremartUser"
        );

    if (token && userData) {
        authSection.innerHTML = `
            <a
                href="#"
                onclick="logoutUser(); return false;"
            >
                Logout
            </a>

        `;

    }

    else {

        authSection.innerHTML = `

            <a href="login.html">
                Login
            </a>

        `;

    }

}


// ==================================================
// PAGE LOAD
// ==================================================

displayCart();
displayCheckoutSummary();

loadProductsFromAPI();
loadHomepageProducts();
function openProductDetails(productId) {

    window.location.href =
        "product-details.html?id=" + productId;

}
// ==========================================
// CHECKOUT - SINGLE SECURE CHECKOUT HANDLER
// ==========================================

document.addEventListener("DOMContentLoaded", function () {

    const checkoutForm = document.getElementById("checkoutForm");

    if (!checkoutForm) {
        return;
    }

    let orderSubmitting = false;

    checkoutForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        if (orderSubmitting) {
            return;
        }

        const token = localStorage.getItem("tyremartToken");

        if (!token) {
            alert("Please login before placing your order.");
            window.location.href = "login.html";
            return;
        }

        if (!Array.isArray(cart) || cart.length === 0) {
            alert("Your cart is empty!");
            window.location.href = "cart.html";
            return;
        }

        // GET CUSTOMER DETAILS

        const customerName =
            document.getElementById("customerName").value.trim();

        const mobile =
            document.getElementById("mobile").value.trim();

        const email =
            document.getElementById("email").value.trim();

        const address =
            document.getElementById("address").value.trim();

        const city =
            document.getElementById("city").value.trim();

        const pincode =
            document.getElementById("pincode").value.trim();

        const paymentMethod =
            document.getElementById("paymentMethod").value;

        // VALIDATION

        if (!customerName || !mobile || !email ||
            !address || !city || !pincode || !paymentMethod) {

            alert("Please fill in all required details.");
            return;
        }

        if (!/^[0-9]{10}$/.test(mobile)) {
            alert("Please enter a valid 10-digit mobile number.");
            return;
        }

        if (!/^[0-9]{6}$/.test(pincode)) {
            alert("Please enter a valid 6-digit PIN code.");
            return;
        }

        if (!["COD", "UPI"].includes(paymentMethod)) {
            alert("Please select a valid payment method.");
            return;
        }

        // PREPARE CHECKOUT DATA

        const checkoutData = {

            items: cart.map(item => ({
                productId: Number(item.id),
                quantity: Number(item.quantity || 1)
            })),

            paymentMethod: paymentMethod,

            customerName: customerName,
            mobile: mobile,
            email: email,
            address: address,
            city: city,
            pincode: pincode
        };

        const submitButton =
            checkoutForm.querySelector('[type="submit"]');

        try {

            orderSubmitting = true;

            if (submitButton) {
                submitButton.disabled = true;
                submitButton.textContent = "Processing...";
            }

            // SEND CHECKOUT REQUEST TO BACKEND

            const response = await fetch(
                "http://localhost:8080/api/orders/checkout",
                {
                    method: "POST",

                    headers: {
                        "Content-Type": "application/json",
                        "Authorization": "Bearer " + token
                    },

                    body: JSON.stringify(checkoutData)
                }
            );

            if (!response.ok) {

                const errorText = await response.text();

                console.error("Checkout Error:", errorText);

                if (response.status === 401) {

                    alert("Your login session has expired. Please login again.");

                    localStorage.removeItem("tyremartToken");

                    window.location.href = "login.html";
                    return;
                }

                if (response.status === 409) {
                    alert("Stock unavailable!\n" + errorText);
                    return;
                }

                alert("Unable to place order.\n" + errorText);
                return;
            }

            // READ BACKEND RESPONSE

            const result = await response.json();

            const savedOrder = result.order;

            if (!savedOrder || !savedOrder.id) {
                alert("Order response is incomplete. Please contact support.");
                return;
            }

            const orderId = savedOrder.id;
            const totalAmount = savedOrder.totalAmount;

            // SAVE ORDER SUMMARY

            const orderSummary = {

                orderId: orderId,
                orderReference: savedOrder.orderReference || ("ORDER #" + orderId),

                customerName: customerName,
                mobile: mobile,
                email: email,
                address: address,
                city: city,
                pincode: pincode,

                paymentMethod: paymentMethod,

                totalAmount: totalAmount,

                status: savedOrder.status,
                paymentStatus: savedOrder.paymentStatus,

                orderDate: savedOrder.orderDate
            };

            localStorage.setItem(
                "lastOrder",
                JSON.stringify(orderSummary)
            );

            // CLEAR CART AFTER SUCCESSFUL ORDER CREATION

            localStorage.removeItem("cart");
            cart = [];

            // UPI PAYMENT

            if (paymentMethod === "UPI") {

                const paymentBox = document.createElement("div");

                paymentBox.style.padding = "20px";
                paymentBox.style.marginTop = "20px";
                paymentBox.style.border = "1px solid #ddd";
                paymentBox.style.borderRadius = "10px";
                paymentBox.style.textAlign = "center";

                const title = document.createElement("h2");
                title.textContent = "Order Created Successfully";

                const orderText = document.createElement("p");
                orderText.textContent = "Order Reference: " +
(savedOrder.orderReference || ("ORDER #" + orderId));

                const amountText = document.createElement("h3");
                amountText.textContent =
                    "Amount: ₹" + Number(totalAmount).toLocaleString("en-IN");

                const statusText = document.createElement("p");
                statusText.textContent =
                    "Payment Status: PENDING - Verification Required";

                paymentBox.append(
                    title,
                    orderText,
                    amountText,
                    statusText
                );

                if (result.qrCode) {

                    const qrImage = document.createElement("img");

                    qrImage.src = result.qrCode;
                    qrImage.alt = "UPI Payment QR Code";

                    qrImage.style.width = "250px";
                    qrImage.style.maxWidth = "100%";
                    qrImage.style.margin = "15px auto";
                    qrImage.style.display = "block";

                    paymentBox.appendChild(qrImage);

                } else {

                    const message = document.createElement("p");
                    message.textContent =
                        "Payment QR code is unavailable. Please contact the store.";

                    paymentBox.appendChild(message);
                }

                const instructions = document.createElement("p");

                instructions.textContent =
                    result.instructions ||
                    "Complete payment and keep your transaction reference.";

                const proofLink = document.createElement("a");
                proofLink.href =
                    "order-details.html?id=" +
                    encodeURIComponent(orderId);
                proofLink.className = "checkout-proof-link";
                proofLink.textContent =
                    "Paid already? Submit your transaction ID or payment proof.";

                paymentBox.append(instructions, proofLink);

                checkoutForm.replaceChildren(paymentBox);

                window.scrollTo({
                    top: 0,
                    behavior: "smooth"
                });

                return;
            }

            // CASH ON DELIVERY

            alert(
    "Order placed successfully!\n\n" +
    "Order Reference: " +
    (savedOrder.orderReference || ("ORDER #" + orderId)) +
    "\nTotal Amount: ₹" + totalAmount +
    "\nPayment Method: Cash on Delivery"
);

            window.location.href = "orders.html";

        } catch (error) {

            console.error("Checkout Error:", error);

            alert("Something went wrong while placing your order.");

        } finally {

            orderSubmitting = false;

            if (submitButton && submitButton.isConnected) {
                submitButton.disabled = false;
                submitButton.textContent = "Place Order";
            }
        }
    });
});
// ==========================================
// MY ORDERS
// ==========================================

document.addEventListener("DOMContentLoaded", function () {

    const ordersContainer = document.getElementById("ordersContainer");

    if (!ordersContainer) {
        return;
    }

    const token = localStorage.getItem("tyremartToken");

    if (!token) {
        const loginState = document.createElement("div");
        loginState.className = "orders-empty";

        const message = document.createElement("p");
        message.textContent = "Please sign in to view your order history.";

        const loginLink = document.createElement("a");
        loginLink.href = "login.html";
        loginLink.className = "orders-shop-link";
        loginLink.textContent = "Sign in";

        loginState.append(message, loginLink);
        ordersContainer.replaceChildren(loginState);
        return;
    }

    fetch("http://localhost:8080/api/orders", {
        method: "GET",
        cache: "no-store",
        headers: {
            "Authorization": "Bearer " + token
        }
    })
        .then(response => {

            if (response.status === 401) {
                throw new Error("SESSION_EXPIRED");
            }

            if (!response.ok) {
                throw new Error("Unable to load orders");
            }

            return response.json();
        })
        .then(orders => {

            if (!Array.isArray(orders)) {
                throw new Error("Invalid orders response");
            }

            ordersContainer.replaceChildren();

            if (orders.length === 0) {
                const emptyState = document.createElement("div");
                emptyState.className = "orders-empty";

                const icon = document.createElement("span");
                icon.className = "orders-empty-icon";
                icon.setAttribute("aria-hidden", "true");
                icon.textContent = "↗";

                const title = document.createElement("h3");
                title.textContent = "Your next journey starts here";

                const message = document.createElement("p");
                message.textContent = "You haven't placed an order yet. Browse the tyre range to find the right fit.";

                const link = document.createElement("a");
                link.href = "products.html";
                link.className = "orders-shop-link";
                link.textContent = "Browse tyres";

                emptyState.append(icon, title, message, link);
                ordersContainer.appendChild(emptyState);
                return;
            }

            // Sort orders from oldest to newest
            // Sort this customer's orders from oldest to newest
const sortedOrders = [...orders].sort(
    (a, b) => Number(a.id) - Number(b.id)
);

sortedOrders.forEach((order, index) => {

                const orderCard = document.createElement("article");
                orderCard.className = "order-card";

                const header = document.createElement("div");
                header.className = "order-card-header";

                const orderInfo = document.createElement("div");

                // Customer-specific order sequence
const customerOrderNumber = index + 1;

const orderLabel = document.createElement("p");
orderLabel.className = "order-label";
orderLabel.textContent = "YOUR PURCHASE";

const orderTitle = document.createElement("h3");
orderTitle.textContent =
    "Your " + getOrdinalNumber(customerOrderNumber) + " Order";

// Preserve the original database order ID
const orderReference = document.createElement("p");
orderReference.className = "order-reference-id";
orderReference.textContent =
    "Order Reference: " +
    (order.orderReference || ("ORDER #" + order.id));

orderInfo.append(
    orderLabel,
    orderTitle,
    orderReference
);

                const status = document.createElement("span");
                status.className = "order-status";
                status.textContent = order.status || "Processing";

                header.append(orderInfo, status);

                const details = document.createElement("div");
                details.className = "order-card-details";

                const dateDetail = document.createElement("div");

                const dateLabel = document.createElement("span");
                dateLabel.textContent = "ORDER DATE";

                const dateValue = document.createElement("strong");

                const orderDate = order.orderDate
                    ? new Date(order.orderDate)
                    : null;

                dateValue.textContent =
                    orderDate && !Number.isNaN(orderDate.getTime())
                        ? new Intl.DateTimeFormat("en-IN", {
                            day: "numeric",
                            month: "short",
                            year: "numeric"
                        }).format(orderDate)
                        : "Date unavailable";

                dateDetail.append(dateLabel, dateValue);

                const totalDetail = document.createElement("div");

                const totalLabel = document.createElement("span");
                totalLabel.textContent = "ORDER TOTAL";

                const totalValue = document.createElement("strong");

                const totalAmount = Number(order.totalAmount);

                totalValue.textContent = Number.isFinite(totalAmount)
                    ? new Intl.NumberFormat("en-IN", {
                        style: "currency",
                        currency: "INR",
                        maximumFractionDigits: 0
                    }).format(totalAmount)
                    : "Total unavailable";

                totalDetail.append(totalLabel, totalValue);

                const paymentMethod = String(
                    order.paymentMethod || "N/A"
                ).toUpperCase();
                const paymentStatus = String(
                    order.paymentStatus || "PENDING"
                ).toUpperCase();
                const paymentVerification =
                    getPaymentVerificationStatus(order);

                const orderStatusDetail = document.createElement("div");
                const orderStatusLabel = document.createElement("span");
                orderStatusLabel.textContent = "ORDER STATUS";
                const orderStatusValue = document.createElement("strong");
                orderStatusValue.textContent =
                    String(order.status || "PLACED").toUpperCase();
                orderStatusDetail.append(orderStatusLabel, orderStatusValue);

                const paymentMethodDetail = document.createElement("div");
                const paymentMethodLabel = document.createElement("span");
                paymentMethodLabel.textContent = "PAYMENT METHOD";
                const paymentMethodValue = document.createElement("strong");
                paymentMethodValue.textContent = paymentMethod;
                paymentMethodDetail.append(
                    paymentMethodLabel,
                    paymentMethodValue
                );

                const paymentDetail = document.createElement("div");
                const paymentLabel = document.createElement("span");
                paymentLabel.textContent = "PAYMENT STATUS";
                const paymentValue = document.createElement("strong");
                paymentValue.className =
                    "order-payment-status order-payment-status-" +
                    paymentStatus.toLowerCase().replace(/[^a-z0-9-]/g, "");
                paymentValue.textContent = paymentStatus;
                paymentDetail.append(paymentLabel, paymentValue);

                const verificationDetail = document.createElement("div");
                const verificationLabel = document.createElement("span");
                verificationLabel.textContent = "PAYMENT VERIFICATION";
                const verificationValue = document.createElement("strong");
                verificationValue.className =
                    "order-payment-status order-payment-status-" +
                    paymentVerification.toLowerCase()
                        .replace(/[^a-z0-9-]/g, "");
                verificationValue.textContent = paymentVerification;
                verificationDetail.append(
                    verificationLabel,
                    verificationValue
                );

                details.append(
                    dateDetail,
                    totalDetail,
                    orderStatusDetail,
                    paymentMethodDetail,
                    paymentDetail,
                    verificationDetail
                );

                const viewButton = document.createElement("button");
                viewButton.type = "button";
                viewButton.className = "order-view-button";
                viewButton.textContent = "View order";

                // Use actual database ID to open the correct order
                viewButton.addEventListener("click", () => viewOrder(order.id));

                orderCard.append(header, details, viewButton);

                ordersContainer.appendChild(orderCard);
            });
        })
        .catch(error => {

            console.error("Orders Error:", error);

            if (error.message === "SESSION_EXPIRED") {

                alert("Your login session has expired. Please login again.");

                localStorage.removeItem("tyremartToken");

                window.location.href = "login.html";

                return;
            }

            const errorState = document.createElement("p");
            errorState.className = "orders-state orders-error";
            errorState.textContent =
                "Unable to load your orders. Please try again later.";

            ordersContainer.replaceChildren(errorState);
        });
});
// ==========================================
// VIEW ORDER
// ==========================================

function viewOrder(orderId) {

    window.location.href =
        "order-details.html?id=" + encodeURIComponent(orderId);
}

function formatCustomerOrderReference(order) {
    if (order && order.orderReference) {
        return String(order.orderReference);
    }

    const databaseId = order && order.id != null ? order.id : order;
    return "ORDER #" + String(databaseId);
}
function getOrdinalNumber(number) {
    const remainder100 = number % 100;

    if (remainder100 >= 11 && remainder100 <= 13) {
        return number + "th";
    }

    switch (number % 10) {
        case 1:
            return number + "st";
        case 2:
            return number + "nd";
        case 3:
            return number + "rd";
        default:
            return number + "th";
    }
}
function getPaymentVerificationStatus(order) {
    const verification = String(
        order.paymentVerification ||
        order.paymentVerificationStatus ||
        order.paymentProofStatus ||
        order.verificationStatus ||
        ""
    ).trim().toUpperCase();

    if (verification) {
        return verification.replace(/_/g, " ");
    }

    const paymentStatus = String(order.paymentStatus || "").toUpperCase();
    const paymentMethod = String(order.paymentMethod || "").toUpperCase();
    if (paymentMethod === "COD") return "NOT REQUIRED";
    if (paymentStatus === "PAID") return "VERIFIED";
    if (paymentStatus === "FAILED") return "REJECTED";
    return "PENDING";
}

function getPaymentTransactionId(order) {
    return order.transactionId ||
        order.transactionID ||
        order.upiTransactionId ||
        order.paymentTransactionId ||
        "";
}

function hasPaymentProofFile(order) {
    return typeof order.paymentProofFilePath === "string" &&
        Boolean(order.paymentProofFilePath.trim());
}

function createAdminPaymentActions(order, feedback, onUpdated) {
    const actions = document.createElement("div");
    actions.className = "admin-payment-actions";

    const paymentMethod = String(order.paymentMethod || "").toUpperCase();
    const paymentStatus = String(order.paymentStatus || "PENDING").toUpperCase();
    const orderStatus = String(order.status || "").toUpperCase();
    const proofStatus = String(
        order.paymentProofStatus ||
        (paymentMethod === "UPI" ? "NOT_SUBMITTED" : "NOT_REQUIRED")
    ).toUpperCase();
    const isPending = paymentStatus === "PENDING";
    const proofSubmitted = proofStatus === "SUBMITTED";
    const canMarkUpiReceived =
        paymentMethod === "UPI" &&
        orderStatus === "PLACED" &&
        isPending &&
        proofSubmitted;
    const canMarkCodReceived =
        paymentMethod === "COD" &&
        orderStatus === "DELIVERED" &&
        isPending;
    const canRejectUpi =
        paymentMethod === "UPI" &&
        orderStatus === "PLACED" &&
        isPending &&
        proofSubmitted;
    const canRecordUpiRefund =
        paymentMethod === "UPI" &&
        paymentStatus === "PAID" &&
        ["PLACED", "CONFIRMED"].includes(orderStatus);

    if (feedback && isPending) {
        if (paymentMethod === "UPI" && !proofSubmitted) {
            feedback.textContent =
                "Customer UPI proof is required before payment can be received or rejected.";
        } else if (paymentMethod === "UPI" && canMarkUpiReceived) {
            feedback.textContent =
                "Verify the transaction and receipt against the actual UPI payment before selecting Received.";
        } else if (paymentMethod === "UPI") {
            feedback.textContent =
                "UPI payment review is available only while the order is placed.";
        } else if (paymentMethod === "COD" && !canMarkCodReceived) {
            feedback.textContent =
                "COD can be marked received only after delivery. Rejection is not applicable.";
        } else if (paymentMethod === "COD") {
            feedback.textContent =
                "Record COD payment only after confirming cash collection.";
        }
    } else if (feedback && canRecordUpiRefund) {
        feedback.textContent =
            "After completing the refund externally, record it here to cancel the order and restore stock.";
    } else if (
        feedback &&
        paymentMethod === "UPI" &&
        paymentStatus === "PAID" &&
        ["SHIPPED", "DELIVERED"].includes(orderStatus)
    ) {
        feedback.textContent =
            "Refund actions are available only before dispatch.";
    }

    const availableActions =
        paymentMethod === "UPI" && isPending
            ? [
            ["RECEIVED", "PAID", canMarkUpiReceived],
            ["REJECT PAYMENT", "FAILED", canRejectUpi]
        ]
            : paymentMethod === "COD" && isPending
                ? [["RECEIVED", "PAID", canMarkCodReceived]]
                : canRecordUpiRefund
                    ? [["RECORD REFUND", "REFUNDED", true]]
                    : [];

    if (availableActions.length === 0) {
        actions.hidden = true;
        return actions;
    }

    availableActions.forEach(([label, nextStatus, canUpdate]) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = nextStatus === "PAID"
            ? "admin-payment-action-received"
            : nextStatus === "FAILED"
                ? "admin-payment-action-reject"
                : "admin-payment-action-refund";
        button.textContent = label;
        button.disabled = !canUpdate;
        if (button.disabled) {
            if (paymentMethod === "UPI" && !proofSubmitted) {
                button.title = "Customer UPI proof is required first.";
            } else if (paymentMethod === "COD") {
                button.title = "COD can be marked received only after delivery.";
            } else {
                button.title =
                    "This action is unavailable for the current order status.";
            }
        }

        button.addEventListener("click", function () {
            if (button.disabled) return;

            const confirmation = nextStatus === "PAID"
                ? paymentMethod === "COD"
                    ? `Confirm cash was collected for order #${order.id}?`
                    : `Confirm UPI payment for order #${order.id} was received and verified?`
                : nextStatus === "FAILED"
                    ? `Reject payment for order #${order.id}? The order will be cancelled and reserved stock restored.`
                    : `Confirm the external refund for order #${order.id} has been completed? The order will be cancelled and reserved stock restored.`;
            if (!window.confirm(confirmation)) return;

            window.updateAdminPaymentStatus(
                order.id,
                nextStatus,
                button,
                function (updatedOrder) {
                    if (updatedOrder && typeof updatedOrder === "object") {
                        Object.assign(order, updatedOrder);
                    }
                    if (feedback) {
                        feedback.textContent = nextStatus === "PAID"
                            ? "Payment marked as received."
                            : nextStatus === "FAILED"
                                ? "Payment rejected; order cancelled and stock restored."
                                : "Refund recorded; order cancelled and stock restored.";
                    }
                    if (typeof onUpdated === "function") {
                        onUpdated(updatedOrder);
                    }
                },
                feedback,
                label
            );
        });

        actions.appendChild(button);
    });

    return actions;
}

async function openAdminPaymentProof(orderId, feedback) {
    const token = localStorage.getItem("tyremartToken");
    const proofWindow = window.open("about:blank", "_blank");

    if (!proofWindow) {
        feedback.textContent =
            "Allow pop-ups to open the payment proof.";
        return;
    }

    try {
        if (!token) {
            throw new Error("Please log in as an administrator.");
        }

        feedback.textContent = "Loading payment proof...";
        const response = await fetch(
            "http://localhost:8080/api/orders/" +
            encodeURIComponent(orderId) +
            "/payment-proof",
            {
                method: "GET",
                cache: "no-store",
                headers: {
                    Authorization: "Bearer " + token
                }
            }
        );

        if (response.status === 401) {
            localStorage.removeItem("tyremartToken");
            localStorage.removeItem("tyremartUser");
            localStorage.removeItem("isLoggedIn");
            window.location.href = "login.html";
            throw new Error("Your session expired. Please log in again.");
        }

        if (!response.ok) {
            const responseText = await response.text();
            throw new Error(
                responseText ||
                "Unable to load payment proof (HTTP " +
                response.status + ")."
            );
        }

        const proofUrl = URL.createObjectURL(await response.blob());
        proofWindow.location.href = proofUrl;
        window.setTimeout(() => URL.revokeObjectURL(proofUrl), 120000);
        feedback.textContent = "";
    } catch (error) {
        proofWindow.close();
        feedback.textContent =
            error.message || "Unable to load payment proof.";
        if (!token) {
            window.location.href = "login.html";
        }
    }
}

// ==========================================
// ORDER DETAILS
// ==========================================

document.addEventListener("DOMContentLoaded", function () {

    const orderDetailsContainer =
        document.getElementById("orderDetails");
    const orderItemsContainer = document.getElementById("orderItems");

    if (!orderDetailsContainer || !orderItemsContainer) {
        return;
    }

    const token = localStorage.getItem("tyremartToken");
    const urlParams =
        new URLSearchParams(window.location.search);
    const orderId = urlParams.get("id");

    function renderState(container, message, includeLoginLink) {
        const state = document.createElement("p");
        state.className = "order-details-state";
        state.textContent = message;
        container.replaceChildren(state);

        if (includeLoginLink) {
            const loginLink = document.createElement("a");
            loginLink.href = "login.html";
            loginLink.className = "order-details-login-link";
            loginLink.textContent = "Sign in";
            container.appendChild(loginLink);
        }
    }

    if (!token) {
        renderState(
            orderDetailsContainer,
            "Sign in to view this order.",
            true
        );
        renderState(
            orderItemsContainer,
            "Your order items are available after you sign in.",
            true
        );
        return;
    }

    if (!orderId) {
        renderState(orderDetailsContainer, "Order ID is missing.");
        renderState(orderItemsContainer, "No order was selected.");
        return;
    }

    const headers = {
        "Authorization": "Bearer " + token
    };
    const currencyFormatter = new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2
    });

    function displayValue(value) {
        if (value === null || value === undefined || !String(value).trim()) {
            return "Not available";
        }

        return String(value);
    }

    function formatCurrency(value) {
        const amount = Number(value);
        return Number.isFinite(amount)
            ? currencyFormatter.format(amount)
            : "Not available";
    }

    function createFact(label, value, className) {
        const fact = document.createElement("div");
        fact.className = "order-details-fact";

        if (className) {
            fact.classList.add(className);
        }

        const labelElement = document.createElement("span");
        labelElement.textContent = label;

        const valueElement = document.createElement("strong");
        valueElement.textContent = value;

        fact.append(labelElement, valueElement);
        return fact;
    }

    function formatOrderDate(value) {
        const date = value ? new Date(value) : null;

        return date && !Number.isNaN(date.getTime())
            ? new Intl.DateTimeFormat("en-IN", {
                day: "numeric",
                month: "short",
                year: "numeric"
            }).format(date)
            : "Date unavailable";
    }

    function renderPaymentProofSubmission(order) {
        if (String(order.paymentMethod || "").toUpperCase() !== "UPI") {
            return null;
        }

        const section = document.createElement("section");
        section.className = "customer-payment-proof";

        const heading = document.createElement("h3");
        heading.className = "order-details-section-title";
        heading.textContent = "UPI payment verification";
        section.appendChild(heading);

        const proofStatus = String(
            order.paymentProofStatus || "NOT_SUBMITTED"
        ).toUpperCase();
        const status = document.createElement("p");
        status.className = "customer-payment-proof-status";
        status.setAttribute("role", "status");

        if (proofStatus === "SUBMITTED") {
            status.textContent =
                "Payment proof submitted. Waiting for admin verification.";
            section.appendChild(status);
            return section;
        }

        if (proofStatus === "VERIFIED" || proofStatus === "REJECTED") {
            status.textContent =
                proofStatus === "VERIFIED"
                    ? "Payment proof verified."
                    : "Payment proof rejected. Please contact support.";
            section.appendChild(status);
            return section;
        }

        if (
            String(order.status || "").toUpperCase() !== "PLACED" ||
            String(order.paymentStatus || "").toUpperCase() !== "PENDING"
        ) {
            status.textContent = "Payment proof submission is unavailable.";
            section.appendChild(status);
            return section;
        }

        status.textContent =
            "After paying by UPI, submit the transaction ID or a screenshot/PDF receipt.";

        const form = document.createElement("form");
        form.className = "customer-payment-proof-form";

        const transactionLabel = document.createElement("label");
        transactionLabel.htmlFor = "upiTransactionId";
        transactionLabel.textContent = "UPI transaction ID";

        const transactionInput = document.createElement("input");
        transactionInput.id = "upiTransactionId";
        transactionInput.name = "upiTransactionId";
        transactionInput.type = "text";
        transactionInput.maxLength = 30;
        transactionInput.autocomplete = "off";
        transactionInput.pattern = "[A-Za-z0-9]{6,30}";
        transactionInput.setAttribute(
            "aria-describedby",
            "paymentProofHelp"
        );

        const proofLabel = document.createElement("label");
        proofLabel.htmlFor = "paymentProofFile";
        proofLabel.textContent = "Payment screenshot or receipt (optional)";

        const proofInput = document.createElement("input");
        proofInput.id = "paymentProofFile";
        proofInput.name = "paymentProof";
        proofInput.type = "file";
        proofInput.accept = ".jpg,.jpeg,.png,.pdf";
        proofInput.setAttribute("aria-describedby", "paymentProofHelp");

        const help = document.createElement("p");
        help.id = "paymentProofHelp";
        help.className = "customer-payment-proof-help";
        help.textContent =
            "Enter a 6-30 character transaction ID or attach a JPG, PNG, or PDF up to 5 MB. At least one is required.";

        const feedback = document.createElement("p");
        feedback.className = "customer-payment-proof-feedback";
        feedback.setAttribute("role", "status");
        feedback.setAttribute("aria-live", "polite");

        const submitButton = document.createElement("button");
        submitButton.type = "submit";
        submitButton.textContent = "Submit payment proof";

        form.append(
            transactionLabel,
            transactionInput,
            proofLabel,
            proofInput,
            help,
            submitButton,
            feedback
        );

        form.addEventListener("submit", async function (event) {
            event.preventDefault();

            const transactionId = transactionInput.value.trim();
            const proofFile = proofInput.files && proofInput.files[0];

            if (!transactionId && !proofFile) {
                feedback.textContent =
                    "Enter a transaction ID or select a payment proof file.";
                return;
            }

            if (
                transactionId &&
                !/^[A-Za-z0-9]{6,30}$/.test(transactionId)
            ) {
                feedback.textContent =
                    "Transaction ID must be 6 to 30 letters or numbers.";
                return;
            }

            if (proofFile) {
                const fileExtension =
                    proofFile.name.toLowerCase().split(".").pop();
                if (
                    proofFile.size > 5 * 1024 * 1024 ||
                    !["jpg", "jpeg", "png", "pdf"].includes(fileExtension)
                ) {
                    feedback.textContent =
                        "Choose a JPG, PNG, or PDF file no larger than 5 MB.";
                    return;
                }
            }

            const formData = new FormData();
            if (proofFile) {
                formData.append("paymentProof", proofFile);
            }

            const query = new URLSearchParams();
            if (transactionId) {
                query.set("upiTransactionId", transactionId);
            }

            submitButton.disabled = true;
            submitButton.textContent = "Submitting...";
            feedback.textContent = "Submitting payment proof...";

            try {
                const response = await fetch(
                    "http://localhost:8080/api/orders/" +
                    encodeURIComponent(order.id) +
                    "/payment-proof" +
                    (query.toString() ? "?" + query.toString() : ""),
                    {
                        method: "POST",
                        headers: {
                            Authorization: "Bearer " + token
                        },
                        body: formData
                    }
                );

                const responseText = await response.text();
                if (response.status === 401) {
                    localStorage.removeItem("tyremartToken");
                    localStorage.removeItem("tyremartUser");
                    localStorage.removeItem("isLoggedIn");
                    throw new Error("Your session expired. Please log in again.");
                }

                if (!response.ok) {
                    throw new Error(
                        responseText ||
                        "Unable to submit payment proof (HTTP " +
                        response.status + ")."
                    );
                }

                await loadOrderDetails();
            } catch (error) {
                feedback.textContent =
                    error.message || "Unable to submit payment proof.";
                submitButton.disabled = false;
                submitButton.textContent = "Submit payment proof";
                if (error.message === "Your session expired. Please log in again.") {
                    window.location.href = "login.html";
                }
            }
        });

        section.append(status, form);
        return section;
    }

    async function loadOrderDetails() {
        try {
            const ordersResponse = await fetch(
                "http://localhost:8080/api/orders",
                {
                    method: "GET",
                    cache: "no-store",
                    headers
                }
            );

            if (ordersResponse.status === 401) {
                throw new Error("SESSION_EXPIRED");
            }

            if (!ordersResponse.ok) {
                throw new Error("Unable to load order details.");
            }

            const orders = await ordersResponse.json();
            if (!Array.isArray(orders)) {
                throw new Error("Invalid orders response.");
            }

            const order = orders.find(
                customerOrder =>
                    String(customerOrder.id) === String(orderId)
            );

            if (!order) {
                renderState(
                    orderDetailsContainer,
                    "This order could not be found in your account."
                );
                renderState(orderItemsContainer, "No order items to display.");
                return;
            }

            const summary = document.createElement("div");
            summary.className = "customer-order-summary";

            const summaryHeader = document.createElement("div");
            summaryHeader.className = "customer-order-summary-header";

            const orderIdentity = document.createElement("div");
            const orderLabel = document.createElement("p");
            orderLabel.className = "order-label";
            orderLabel.textContent = "ORDER REFERENCE";

            const orderTitle = document.createElement("h2");
            orderTitle.textContent =
                formatCustomerOrderReference(order);
            orderIdentity.append(orderLabel, orderTitle);

            const orderStatus = String(
                order.status || "PLACED"
            ).toUpperCase();
            const statusBadge = document.createElement("span");
            statusBadge.className =
                "customer-order-status customer-order-status-" +
                orderStatus.toLowerCase().replace(/[^a-z0-9-]/g, "");
            statusBadge.textContent = orderStatus;
            summaryHeader.append(orderIdentity, statusBadge);

            const summaryHeading = document.createElement("h3");
            summaryHeading.className = "order-details-section-title";
            summaryHeading.textContent = "Order summary";

            const orderFacts = document.createElement("div");
            orderFacts.className = "order-details-facts";

            const paymentStatus = String(
                order.paymentStatus || "PENDING"
            ).toUpperCase();
            const paymentMethod = String(
                order.paymentMethod || "N/A"
            ).toUpperCase();
            const paymentVerification =
                getPaymentVerificationStatus(order);

            orderFacts.append(
                createFact("Order date", formatOrderDate(order.orderDate)),
                createFact(
                    "Order status",
                    String(order.status || "PLACED").toUpperCase()
                ),
                createFact("Payment method", paymentMethod),
                createFact("Payment status", paymentStatus),
                createFact("Payment verification", paymentVerification),
                createFact(
                    "Order total",
                    formatCurrency(order.totalAmount),
                    "order-details-total"
                )
            );

            const deliveryHeading = document.createElement("h3");
            deliveryHeading.className = "order-details-section-title";
            deliveryHeading.textContent = "Delivery details";

            const deliveryFacts = document.createElement("div");
            deliveryFacts.className = "order-details-facts";
            const address = [
                order.address,
                order.city,
                order.pincode
            ].filter(value => value && String(value).trim()).join(", ");

            deliveryFacts.append(
                createFact("Recipient", displayValue(order.customerName)),
                createFact("Mobile", displayValue(order.mobile)),
                createFact("Email", displayValue(order.email)),
                createFact(
                    "Delivery address",
                    displayValue(address),
                    "order-details-fact-wide"
                )
            );

            summary.append(
                summaryHeader,
                summaryHeading,
                orderFacts
            );
            const paymentProofSection =
                renderPaymentProofSubmission(order);
            if (paymentProofSection) {
                summary.appendChild(paymentProofSection);
            }
            summary.append(deliveryHeading, deliveryFacts);
            orderDetailsContainer.replaceChildren(summary);

            const itemsResponse = await fetch(
                "http://localhost:8080/api/order-items",
                {
                    method: "GET",
                    headers
                }
            );

            if (itemsResponse.status === 401) {
                throw new Error("SESSION_EXPIRED");
            }

            if (!itemsResponse.ok) {
                throw new Error("Unable to load ordered products.");
            }

            const allItems = await itemsResponse.json();
            if (!Array.isArray(allItems)) {
                throw new Error("Invalid order items response.");
            }

            const orderItems = allItems.filter(
                item => String(item.orderId) === String(orderId)
            );

            const itemsHeading = document.createElement("div");
            itemsHeading.className = "order-items-heading";

            const itemsTitle = document.createElement("h2");
            itemsTitle.textContent = "Items in this order";

            const itemCount = document.createElement("span");
            itemCount.textContent =
                orderItems.length +
                (orderItems.length === 1 ? " item" : " items");
            itemsHeading.append(itemsTitle, itemCount);
            orderItemsContainer.replaceChildren(itemsHeading);

            if (orderItems.length === 0) {
                const emptyMessage = document.createElement("p");
                emptyMessage.className = "order-details-state";
                emptyMessage.textContent =
                    "No products were found for this order.";
                orderItemsContainer.appendChild(emptyMessage);
                return;
            }

            const products = await Promise.all(
                orderItems.map(async item => {
                    try {
                        const productResponse = await fetch(
                            "http://localhost:8080/api/products/" +
                            encodeURIComponent(item.productId)
                        );

                        if (!productResponse.ok) {
                            throw new Error(
                                "Product request failed (HTTP " +
                                productResponse.status +
                                ")."
                            );
                        }

                        return await productResponse.json();
                    } catch (error) {
                        console.error(
                            "Product details error:",
                            error
                        );
                        return null;
                    }
                })
            );

            orderItems.forEach((item, index) => {
                const product = products[index];
                const productName = product && product.name
                    ? product.name
                    : "Product #" + displayValue(item.productId);
                const quantity = Number(item.quantity);
                const unitPrice = Number(item.price);
                const subtotal = unitPrice * quantity;

                const itemCard = document.createElement("article");
                itemCard.className = "order-item-card";

                const itemMain = document.createElement("div");
                itemMain.className = "order-item-main";

                if (product && product.imageUrl) {
                    const image = createProductImage(
                        product.imageUrl,
                        productName,
                        "order-item-image"
                    );

                    if (image) {
                        itemMain.appendChild(image);
                    }
                }

                const productInfo = document.createElement("div");
                productInfo.className = "order-item-info";

                const productHeading = document.createElement("h3");
                productHeading.textContent = productName;
                productInfo.appendChild(productHeading);

                const productAttributes = [
                    ["Brand", product && product.brand],
                    ["Vehicle", product && product.vehicleType],
                    ["Size", product && product.size]
                ].filter(([, value]) => value);

                productAttributes.forEach(([label, value]) => {
                    const detail = document.createElement("p");
                    const detailLabel = document.createElement("span");
                    detailLabel.textContent = label;
                    const detailValue = document.createElement("strong");
                    detailValue.textContent = value;
                    detail.append(detailLabel, detailValue);
                    productInfo.appendChild(detail);
                });

                itemMain.appendChild(productInfo);

                const itemTotals = document.createElement("div");
                itemTotals.className = "order-item-totals";
                [
                    ["Quantity", Number.isFinite(quantity) ? String(quantity) : "Not available"],
                    ["Unit price", formatCurrency(item.price)],
                    ["Subtotal", formatCurrency(subtotal)]
                ].forEach(([label, value]) => {
                    const detail = document.createElement("p");
                    const detailLabel = document.createElement("span");
                    detailLabel.textContent = label;
                    const detailValue = document.createElement("strong");
                    detailValue.textContent = value;
                    detail.append(detailLabel, detailValue);
                    itemTotals.appendChild(detail);
                });

                itemCard.append(itemMain, itemTotals);
                orderItemsContainer.appendChild(itemCard);
            });

        } catch (error) {
            console.error("Customer order details error:", error);

            if (error.message === "SESSION_EXPIRED") {
                localStorage.removeItem("tyremartToken");
                renderState(
                    orderDetailsContainer,
                    "Your session expired. Sign in to view this order.",
                    true
                );
                renderState(
                    orderItemsContainer,
                    "Your session expired. Sign in to view the items.",
                    true
                );
                return;
            }

            renderState(
                orderDetailsContainer,
                "Unable to load order details. Please try again."
            );
            renderState(
                orderItemsContainer,
                "Unable to load ordered products. Please try again."
            );
        }
    }

    loadOrderDetails();
});
// ==========================================
// ADMIN PRODUCT MANAGEMENT
// ==========================================

document.addEventListener("DOMContentLoaded", function () {

    const adminProductsContainer =
        document.getElementById("adminProductsContainer");

    if (!adminProductsContainer) {
        return;
    }

    const token = localStorage.getItem("tyremartToken");
    const userData = localStorage.getItem("tyremartUser");

    if (!token || !userData) {
        alert("Please login as Admin.");
        window.location.href = "login.html";
        return;
    }

    let user;

    try {
        user = JSON.parse(userData);
    } catch (error) {
        alert("Invalid login information.");
        window.location.href = "login.html";
        return;
    }

    if (user.role !== "ADMIN") {
        alert("Access denied. Admin only.");
        window.location.href = "index.html";
        return;
    }

    loadAdminProducts();
});



// ==========================================
// LOAD ADMIN PRODUCTS WITH PRODUCT IMAGES
// ==========================================

async function loadAdminProducts() {

    const container = document.getElementById("adminProductsContainer");
    const token = localStorage.getItem("tyremartToken");

    if (!container) {
        console.error("Admin products container not found.");
        return;
    }

    if (!token) {
        alert("Please log in as an administrator.");
        return;
    }

    try {

        // 1. Fetch products from Spring Boot backend
        const response = await fetch(
            "http://localhost:8080/api/products",
            {
                method: "GET",
                headers: {
                    "Authorization": "Bearer " + token
                }
            }
        );

        if (!response.ok) {
            throw new Error(
                "Unable to load products. HTTP Status: " + response.status
            );
        }

        const products = await response.json();

        // 2. Clear existing products
        container.innerHTML = "";

        if (!Array.isArray(products) || products.length === 0) {
            container.innerHTML = "<p>No products available.</p>";
            return;
        }

        // 3. Display every product
        products.forEach((product, index) => {

            const card = document.createElement("article");
            card.className = "admin-product-card";

            // PRODUCT IMAGE CONTAINER
            const visual = document.createElement("div");
            visual.className = "admin-product-visual";

            // Read image URL saved with this product
            const mark = document.createElement("span");
            mark.className = "product-image-fallback";
            mark.textContent = "TM";
            mark.setAttribute("aria-hidden", "true");

            const image = createProductImage(
                product.imageUrl,
                product.name || "Product image",
                "admin-product-image",
                function () {
                    if (!visual.querySelector(".product-image-fallback")) {
                        visual.prepend(mark);
                    }
                }
            );

            if (image) {
                visual.appendChild(image);
            } else {
                visual.appendChild(mark);
            }

            // VEHICLE TYPE
            const vehicleTag = document.createElement("span");
            vehicleTag.className = "admin-product-vehicle";
            vehicleTag.textContent =
                product.vehicleType || "Vehicle not set";

            visual.appendChild(vehicleTag);

            // PRODUCT SUMMARY
            // PRODUCT SUMMARY
const summary = document.createElement("div");
summary.className = "admin-product-summary";

// SEQUENTIAL DISPLAY NUMBER
const productNumber = document.createElement("p");
productNumber.className = "admin-product-number";
productNumber.textContent = "Product No. " + (index + 1);

            const brand = document.createElement("p");
            brand.className = "admin-product-brand";
            brand.textContent = product.brand || "TyreMart";

            const name = document.createElement("h3");
            name.textContent = product.name || "Unnamed product";

            const productType = document.createElement("p");
productType.className = "admin-product-type";
productType.textContent =
    "Type: " + (product.productType || "N/A");

const productSize = document.createElement("p");
productSize.className = "admin-product-size";
productSize.textContent =
    "Size: " + (product.size || "N/A");

summary.append(productNumber, brand, name, productType, productSize);

            // PRODUCT DETAILS
            const details = document.createElement("div");
            details.className = "admin-product-facts";

            const price = Number(product.price);

            const priceText = Number.isFinite(price)
                ? new Intl.NumberFormat("en-IN", {
                    style: "currency",
                    currency: "INR",
                    maximumFractionDigits: 0
                }).format(price)
                : "Unavailable";

            const stock = Number(product.stock);

            const stockText = Number.isFinite(stock)
                ? String(stock)
                : "Unavailable";

            [
                ["PRICE", priceText],
                ["STOCK", stockText]
            ].forEach(([labelText, valueText]) => {

                const fact = document.createElement("div");
                fact.className = "admin-product-fact";

                const label = document.createElement("span");
                label.textContent = labelText;

                const value = document.createElement("strong");
                value.textContent = valueText;

                fact.append(label, value);
                details.appendChild(fact);
            });

            // ACTION BUTTONS
            const actions = document.createElement("div");
            actions.className = "admin-product-actions";

            const editButton = document.createElement("button");
            editButton.type = "button";
            editButton.className = "admin-product-edit";
            editButton.textContent = "Edit product";

            editButton.addEventListener("click", function () {
                editProduct(product.id);
            });

            const deleteButton = document.createElement("button");
            deleteButton.type = "button";
            deleteButton.className = "admin-product-delete";
            deleteButton.textContent = "Delete";

            deleteButton.addEventListener("click", function () {
                deleteProduct(product.id);
            });

            actions.append(editButton, deleteButton);

            // ADD ALL ELEMENTS TO PRODUCT CARD
            card.append(visual, summary, details, actions);

            container.appendChild(card);

        });

    } catch (error) {

        console.error("Admin Products Error:", error);

        container.innerHTML = `
            <p>Unable to load products. Please try again.</p>
        `;
    }
}


// ==========================================
// SHOW ADD PRODUCT FORM
// ==========================================

let adminProductImagePreviewUrl = null;

function bindAdminVehicleType(select, customInput, initialVehicleType = "") {
    const standardTypes = ["Car", "Truck", "Bike", "Bus"];
    const matchingType = standardTypes.find(
        type => type.toLowerCase() === initialVehicleType.toLowerCase()
    );

    if (matchingType) {
        select.value = matchingType;
    } else if (initialVehicleType) {
        select.value = "Other";
        customInput.value = initialVehicleType;
    }

    const updateCustomInput = function () {
        const isCustom = select.value === "Other";
        customInput.hidden = !isCustom;
        customInput.required = isCustom;

        if (!isCustom) {
            customInput.value = "";
        }
    };

    select.addEventListener("change", updateCustomInput);
    updateCustomInput();
}

function getAdminVehicleType(select, customInput) {
    return select.value === "Other"
        ? customInput.value.trim()
        : select.value;
}

function parseAdminPrice(value) {
    const normalizedPrice = value.trim().replace(/[₹,\s]/g, "");

    if (!/^\d+(\.\d{1,2})?$/.test(normalizedPrice)) {
        return NaN;
    }

    return Number(normalizedPrice);
}

function bindAdminProductImagePreview(input, preview) {
    input.addEventListener("change", function () {
        if (adminProductImagePreviewUrl) {
            URL.revokeObjectURL(adminProductImagePreviewUrl);
            adminProductImagePreviewUrl = null;
        }

        const file = input.files[0];

        if (!file) {
            preview.removeAttribute("src");
            preview.hidden = true;
            return;
        }

        if (!file.type.startsWith("image/")) {
            input.value = "";
            preview.removeAttribute("src");
            preview.hidden = true;
            alert("Please choose a valid image file.");
            return;
        }

        adminProductImagePreviewUrl = URL.createObjectURL(file);
        preview.src = adminProductImagePreviewUrl;
        preview.hidden = false;
    });
}

function showAddProductForm() {
    closeProductForm();

    const container = document.getElementById("productFormContainer");

    container.innerHTML = `
        <div class="admin-form">
            <h2>Add Product</h2>

            <div class="admin-product-field">
                <label for="adminProductName">Product name</label>
                <input type="text" id="adminProductName"
                    placeholder="e.g. MRF Zapper Motorcycle Tyre" required>
            </div>

            <div class="admin-product-field">
                <label for="adminProductType">Product type</label>
                <select id="adminProductType" required>
                    <option value="">Select product type</option>
                    <option value="Tyre">Tyre</option>
                    <option value="Tube">Tube</option>
                </select>
            </div>

            <div class="admin-product-field">
                <label for="adminProductBrand">Brand</label>
                <input type="text" id="adminProductBrand"
                    placeholder="e.g. Apollo" required>
            </div>

            <div class="admin-product-field">
                <label for="adminProductSize">Product size</label>
                <input type="text" id="adminProductSize"
                    placeholder="e.g. 2.75-18 or 90/90-17"
                    required>
            </div>

            <div class="admin-product-field">
                <label for="adminProductVehicle">Vehicle type</label>
                <select id="adminProductVehicle" required>
                    <option value="">Select a vehicle type</option>
                    <option value="Car">Car</option>
                    <option value="Truck">Truck</option>
                    <option value="Bike">Bike</option>
                    <option value="Bus">Bus</option>
                    <option value="Other">Other</option>
                </select>

                <input type="text" id="adminProductCustomVehicle"
                    aria-label="Custom vehicle type"
                    placeholder="Enter vehicle type" hidden>
            </div>

            <div class="admin-product-field">
                <label for="adminProductPrice">Price (₹)</label>
                <input type="text" id="adminProductPrice"
                    inputmode="decimal"
                    placeholder="Enter product price" required>
            </div>

            <div class="admin-product-field">
                <label for="adminProductStock">Stock quantity</label>
                <input type="number" id="adminProductStock"
                    min="0" step="1" placeholder="0" required>
            </div>

            <div class="admin-image-upload-field">
                <label for="adminProductImage">Product image</label>
                <input type="file" id="adminProductImage"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    required>

                <p class="admin-image-upload-note">
                    Select an image. It will be uploaded when you save the product.
                </p>

                <img id="adminProductImagePreview"
                    class="admin-product-image-preview"
                    alt="Selected product image preview"
                    hidden>
            </div>

            <button class="admin-product-form-primary"
                id="saveAdminProductButton"
                type="button"
                onclick="addAdminProduct()">
                Save Product
            </button>

            <button class="admin-product-form-secondary"
                type="button"
                onclick="closeProductForm()">
                Cancel
            </button>
        </div>
    `;

    bindAdminVehicleType(
        document.getElementById("adminProductVehicle"),
        document.getElementById("adminProductCustomVehicle")
    );

    const imageInput = document.getElementById("adminProductImage");
    const imagePreview = document.getElementById("adminProductImagePreview");

    bindAdminProductImagePreview(imageInput, imagePreview);
}

// ==========================================
// ADD PRODUCT
// ==========================================


async function addAdminProduct() {
    const token = localStorage.getItem("tyremartToken");

    // 1. Check administrator login
    if (!token) {
        alert("Please log in as an administrator.");
        return;
    }

    // 2. Get product form values
    const nameInput = document.getElementById("adminProductName");
    const brandInput = document.getElementById("adminProductBrand");
    const vehicleInput = document.getElementById("adminProductVehicle");
    const customVehicleInput = document.getElementById("adminProductCustomVehicle");
    const priceInput = document.getElementById("adminProductPrice");
    const stockInput = document.getElementById("adminProductStock");
    const imageInput = document.getElementById("adminProductImage");

    if (
        !nameInput ||
        !brandInput ||
        !vehicleInput ||
        !customVehicleInput ||
        !priceInput ||
        !stockInput ||
        !imageInput
    ) {
        alert("Product form fields were not found. Please reopen the Add Product form.");
        return;
    }

    
const product = {
    name: nameInput.value.trim(),
    productType: document.getElementById("adminProductType").value,
    brand: brandInput.value.trim(),
    size: document.getElementById("adminProductSize").value.trim(),
    vehicleType: getAdminVehicleType(vehicleInput, customVehicleInput),
    price: parseAdminPrice(priceInput.value),
    stock: Number(stockInput.value)
};


    // 3. Validate product details
    if (
        !product.name ||
        !product.brand ||
        !product.vehicleType ||
        priceInput.value.trim() === "" ||
        !Number.isFinite(product.price) ||
        product.price <= 0 ||
        stockInput.value.trim() === "" ||
        !Number.isInteger(product.stock) ||
        product.stock < 0
    ) {
        alert("Please enter valid product details.");
        return;
    }

    // 4. Validate selected image
    const imageFile = imageInput.files[0];

    if (!imageFile) {
        alert("Please select a product image.");
        return;
    }

    const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/webp",
        "image/gif"
    ];

    if (!allowedTypes.includes(imageFile.type)) {
        alert("Please select a JPEG, PNG, WEBP, or GIF image.");
        return;
    }

    if (imageFile.size > 5 * 1024 * 1024) {
        alert("The image must be 5 MB or smaller.");
        return;
    }

    const saveButton = document.getElementById("saveAdminProductButton");

    if (saveButton) {
        saveButton.disabled = true;
        saveButton.textContent = "Saving...";
    }

    try {
        // 5. Upload the image to the backend
        const formData = new FormData();
        formData.append("image", imageFile);

        const uploadResponse = await fetch(
            "http://localhost:8080/api/products/upload-image",
            {
                method: "POST",
                headers: {
                    Authorization: "Bearer " + token
                },
                body: formData
            }
        );

        if (!uploadResponse.ok) {
            const errorText = await uploadResponse.text();
            console.error("Image upload failed:", errorText);

            if (uploadResponse.status === 401 ||
                uploadResponse.status === 403) {
                alert("Access denied. Please log in with an administrator account.");
            } else {
                alert(
                    "Image upload failed (HTTP " +
                    uploadResponse.status +
                    "). Check the backend console."
                );
            }

            return;
        }

        const uploadResult = await uploadResponse.json();

        if (!uploadResult.imageUrl) {
            console.error("Image URL missing:", uploadResult);
            alert("The backend did not return an image URL.");
            return;
        }

        // 6. Add the uploaded image URL to the product
        product.imageUrl = uploadResult.imageUrl;

        // 7. Save the product in the database
        const productResponse = await fetch(
            "http://localhost:8080/api/products",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: "Bearer " + token
                },
                body: JSON.stringify(product)
            }
        );

        if (!productResponse.ok) {
            const errorText = await productResponse.text();
            console.error("Product save failed:", errorText);

            if (productResponse.status === 401 ||
                productResponse.status === 403) {
                alert("Access denied. Please log in with an administrator account.");
            } else {
                alert(
                    "The image uploaded, but the product could not be saved (HTTP " +
                    productResponse.status +
                    "). Check the backend console."
                );
            }

            return;
        }

        // 8. Confirm success and refresh the dashboard
        alert("Product and image saved successfully!");

        closeProductForm();
        await loadAdminProducts();

    } catch (error) {
        console.error("Add product error:", error);
        alert(
            "Unable to connect to the backend. Make sure Spring Boot is running on port 8080."
        );

    } finally {
        const currentButton = document.getElementById(
            "saveAdminProductButton"
        );

        if (currentButton) {
            currentButton.disabled = false;
            currentButton.textContent = "Save Product";
        }
    }
}



// ==========================================
// CLOSE FORM
// ==========================================

function closeProductForm() {

    if (adminProductImagePreviewUrl) {
        URL.revokeObjectURL(adminProductImagePreviewUrl);
        adminProductImagePreviewUrl = null;
    }

    document.getElementById("productFormContainer").replaceChildren();
}


// ==========================================
// EDIT PRODUCT
// ==========================================

async function editProduct(productId) {

    try {

        const response = await fetch(
            "http://localhost:8080/api/products/" + productId
        );

        if (!response.ok) {
            throw new Error("Product not found.");
        }

        const product = await response.json();

        closeProductForm();

        const container =
            document.getElementById("productFormContainer");

        container.innerHTML = `

            <div class="admin-form">

                <h2>Edit Product</h2>

                <div class="admin-product-field">
                    <label for="editProductType">Product type</label>
                    <select id="editProductType" required>
                        <option value="">Select product type</option>
                        <option value="Tyre">Tyre</option>
                        <option value="Tube">Tube</option>
                    </select>
                </div>

                <div class="admin-product-field">
                    <label for="editProductSize">Product size</label>
                    <input
                        type="text"
                        id="editProductSize"
                        placeholder="Example: 2.75-18"
                        required
                    >
                </div>

                <div class="admin-product-field">
                    <label for="editProductBrand">Brand</label>
                    <input type="text" id="editProductBrand">
                </div>

                <div class="admin-product-field">
                    <label for="editProductVehicle">Vehicle type</label>
                    <select id="editProductVehicle">
                        <option value="">Select a vehicle type</option>
                        <option value="Car">Car</option>
                        <option value="Truck">Truck</option>
                        <option value="Bike">Bike</option>
                        <option value="Bus">Bus</option>
                        <option value="Other">Other</option>
                    </select>

                    <input
                        type="text"
                        id="editProductCustomVehicle"
                        aria-label="Custom vehicle type"
                        placeholder="Enter vehicle type"
                        hidden
                    >
                </div>

                <div class="admin-product-field">
                    <label for="editProductName">Product name</label>
                    <input type="text" id="editProductName">
                </div>

                <div class="admin-product-field">
                    <label for="editProductPrice">Price (₹)</label>
                    <input
                        type="text"
                        id="editProductPrice"
                        inputmode="decimal"
                        placeholder="Enter tyre price"
                    >
                </div>

                <div class="admin-product-field">
                    <label for="editProductStock">Stock quantity</label>
                    <input type="number" id="editProductStock" min="0">
                </div>

                <div class="admin-image-upload-field">
                    <label for="editProductImage">Replace product image</label>
                    <input
                        type="file"
                        id="editProductImage"
                        accept="image/jpeg,image/png,image/webp,image/gif"
                    >
                    <p class="admin-image-upload-note">
                        Choose an image to replace the current one.
                        It will upload when you save.
                    </p>
                    <img
                        id="editProductImagePreview"
                        class="admin-product-image-preview"
                        alt="Selected replacement image preview"
                        hidden
                    >
                </div>

                <button
                    class="admin-product-form-primary"
                    id="updateAdminProductButton"
                    type="button"
                    onclick="updateAdminProduct(${Number(product.id)})"
                >
                    Update Product
                </button>

                <button
                    class="admin-product-form-secondary"
                    type="button"
                    onclick="closeProductForm()"
                >
                    Cancel
                </button>

            </div>
        `;

        // Fill existing product details
        document.getElementById("editProductName").value =
            product.name || "";

        document.getElementById("editProductType").value =
            product.productType || "";

        document.getElementById("editProductSize").value =
            product.size || "";

        document.getElementById("editProductBrand").value =
            product.brand || "";

        bindAdminVehicleType(
            document.getElementById("editProductVehicle"),
            document.getElementById("editProductCustomVehicle"),
            product.vehicleType || ""
        );

        document.getElementById("editProductPrice").value =
            product.price ?? "";

        document.getElementById("editProductStock").value =
            product.stock ?? "";

        document.getElementById("editProductImage").dataset.currentImageUrl =
            product.imageUrl || "";

        bindAdminProductImagePreview(
            document.getElementById("editProductImage"),
            document.getElementById("editProductImagePreview")
        );

    } catch (error) {

        console.error("Edit product error:", error);

        alert("Unable to load product. Please check the browser console.");
    }
}

// ==========================================
// UPDATE PRODUCT
// ==========================================

async function updateAdminProduct(productId) {

    const token = localStorage.getItem("tyremartToken");

    if (!token) {
        alert("Please log in as an administrator.");
        return;
    }

    const imageInput = document.getElementById("editProductImage");
    const imageFile = imageInput.files[0];

    // Product details
    const product = {
        productType: document.getElementById("editProductType").value,
        size: document.getElementById("editProductSize").value.trim(),

        name: document.getElementById("editProductName").value.trim(),

        brand: document.getElementById("editProductBrand").value.trim(),

        vehicleType: getAdminVehicleType(
            document.getElementById("editProductVehicle"),
            document.getElementById("editProductCustomVehicle")
        ),

        price: parseAdminPrice(
            document.getElementById("editProductPrice").value
        ),

        stock: Number(
            document.getElementById("editProductStock").value
        ),

        imageUrl: imageInput.dataset.currentImageUrl || null
    };

    // Validation
    if (!["Tyre", "Tube"].includes(product.productType)) {
        alert("Please select a valid product type.");
        return;
    }

    if (!product.size) {
        alert("Please enter the product size.");
        return;
    }

    if (!product.name || !product.brand) {
        alert("Please enter product name and brand.");
        return;
    }

    if (!product.vehicleType) {
        alert("Please select or enter a vehicle type.");
        return;
    }

    if (!Number.isFinite(product.price) || product.price <= 0) {
        alert("Please enter a valid product price.");
        return;
    }

    if (!Number.isInteger(product.stock) || product.stock < 0) {
        alert("Please enter a valid stock quantity.");
        return;
    }

    // Image validation
    const allowedImageTypes = [
        "image/jpeg",
        "image/png",
        "image/webp",
        "image/gif"
    ];

    if (imageFile && !allowedImageTypes.includes(imageFile.type)) {
        alert("Please select a JPEG, PNG, WEBP, or GIF image.");
        return;
    }

    if (imageFile && imageFile.size > 5 * 1024 * 1024) {
        alert("The image must be 5 MB or smaller.");
        return;
    }

    const saveButton = document.getElementById(
        "updateAdminProductButton"
    );

    if (saveButton) {
        saveButton.disabled = true;
        saveButton.textContent = "Saving...";
    }

    try {

        // Upload replacement image if selected
        if (imageFile) {

            const formData = new FormData();
            formData.append("image", imageFile);

            const uploadResponse = await fetch(
                "http://localhost:8080/api/products/upload-image",
                {
                    method: "POST",
                    headers: {
                        Authorization: "Bearer " + token
                    },
                    body: formData
                }
            );

            if (!uploadResponse.ok) {
                throw new Error(
                    "Image upload failed (HTTP " +
                    uploadResponse.status + ")"
                );
            }

            const uploadResult = await uploadResponse.json();

            if (!uploadResult.imageUrl) {
                throw new Error("Image URL was not returned by the server.");
            }

            product.imageUrl = uploadResult.imageUrl;
        }

        // Update product in database
        const response = await fetch(
            "http://localhost:8080/api/products/" + productId,
            {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": "Bearer " + token
                },
                body: JSON.stringify(product)
            }
        );

        if (!response.ok) {

            const errorText = await response.text();

            console.error("Product update failed:", errorText);

            if (response.status === 401 || response.status === 403) {
                throw new Error("Access denied. Admin login required.");
            }

            throw new Error(
                "Unable to update product (HTTP " +
                response.status + ")."
            );
        }

        alert(
            imageFile
                ? "Product and image updated successfully!"
                : "Product updated successfully!"
        );

        closeProductForm();

        await loadAdminProducts();

    } catch (error) {

        console.error("Update product error:", error);

        alert(error.message);

    } finally {

        const currentButton = document.getElementById(
            "updateAdminProductButton"
        );

        if (currentButton) {
            currentButton.disabled = false;
            currentButton.textContent = "Update Product";
        }
    }
}


// ==========================================
// DELETE PRODUCT
// ==========================================

async function deleteProduct(productId) {

    const confirmDelete =
        confirm("Are you sure you want to delete this product?");

    if (!confirmDelete) {
        return;
    }

    const token =
        localStorage.getItem("tyremartToken");

    try {

        const response = await fetch(
            "http://localhost:8080/api/products/" + productId,
            {
                method: "DELETE",

                headers: {
                    "Authorization": "Bearer " + token
                }
            }
        );

        if (!response.ok) {

            if (response.status === 403) {
                alert("Access denied. Admin login required.");
                return;
            }

            alert("Unable to delete product.");
            return;
        }

        alert("Product deleted successfully!");

        loadAdminProducts();

    } catch (error) {

        console.error(error);

        alert("Something went wrong.");
    }
}

// ===============================
// ADMIN DASHBOARD PAYMENT REVIEW
// ===============================

document.addEventListener("DOMContentLoaded", function () {
    const container = document.getElementById(
        "adminPaymentReviewContainer"
    );
    if (!container) return;

    const token = localStorage.getItem("tyremartToken");
    const userData = localStorage.getItem("tyremartUser");
    if (!token || !userData) {
        container.textContent = "Please log in as an administrator.";
        return;
    }

    try {
        const user = JSON.parse(userData);
        if (!user || user.role !== "ADMIN") {
            container.textContent =
                "Administrator access is required to review payments.";
            return;
        }
    } catch (error) {
        console.error("Invalid admin session:", error);
        container.textContent =
            "Unable to validate the administrator session.";
        return;
    }

    function createElement(tag, className, text) {
        const element = document.createElement(tag);
        if (className) element.className = className;
        if (text !== undefined) element.textContent = text;
        return element;
    }

    let loadedOrders = [];

    function renderPaymentReviews() {
        container.replaceChildren();

        if (loadedOrders.length === 0) {
            container.appendChild(
                createElement(
                    "p",
                    "admin-payment-review-state",
                    "No orders yet."
                )
            );
            return;
        }

        const sortedOrders = [...loadedOrders].sort(
            (a, b) => Number(b.id) - Number(a.id)
        );

        sortedOrders.forEach(order => {
            const card = createElement(
                "article",
                "admin-order-card"
            );
            const header = createElement(
                "div",
                "admin-order-card-header"
            );
            const orderIdentity = document.createElement("div");
            orderIdentity.append(
                createElement("p", "admin-order-label", "ORDER"),
                createElement("h3", null, `#${order.id}`)
            );
            const orderStatus = String(
                order.status || "PLACED"
            ).toLowerCase();
            const statusBadge = createElement(
                "span",
                "admin-order-status",
                String(order.status || "PLACED").toUpperCase()
            );
            statusBadge.classList.add(
                "admin-order-status-" + orderStatus
            );
            header.append(orderIdentity, statusBadge);

            const details = createElement(
                "div",
                "admin-order-details"
            );
            const orderDate = order.orderDate
                ? new Date(order.orderDate)
                : null;
            const orderDateText =
                orderDate && !Number.isNaN(orderDate.getTime())
                    ? new Intl.DateTimeFormat("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric"
                    }).format(orderDate)
                    : "Date unavailable";
            const totalAmount = Number(order.totalAmount);
            const totalText =
                order.totalAmount != null && Number.isFinite(totalAmount)
                    ? new Intl.NumberFormat("en-IN", {
                        style: "currency",
                        currency: "INR",
                        maximumFractionDigits: 2
                    }).format(totalAmount)
                    : "Total unavailable";
            const paymentStatus = String(
                order.paymentStatus || "PENDING"
            ).toUpperCase();
            const proofStatus = String(
                order.paymentProofStatus ||
                (String(order.paymentMethod || "").toUpperCase() === "UPI"
                    ? "NOT_SUBMITTED"
                    : "NOT_REQUIRED")
            ).toUpperCase();
            const proofSubmitted = proofStatus === "SUBMITTED";

            [
                ["Customer", order.customerName || "Unavailable"],
                ["Order Status", String(order.status || "PLACED").toUpperCase()],
                ["Order Date", orderDateText],
                ["Order Total", totalText],
                ["Payment Method", order.paymentMethod || "N/A"],
                [
                    "Transaction ID",
                    getPaymentTransactionId(order) || "Not provided"
                ],
                ["Payment Status", paymentStatus],
                ["Payment Verification", getPaymentVerificationStatus(order)]
            ].forEach(([label, value]) => {
                const row = createElement("p");
                row.append(
                    createElement("span", null, label),
                    createElement("strong", null, String(value))
                );
                details.appendChild(row);
            });

            const feedback = createElement(
                "p",
                "admin-payment-feedback"
            );
            feedback.setAttribute("role", "status");
            feedback.setAttribute("aria-live", "polite");
            const proofRow = createElement("p");
            proofRow.appendChild(
                createElement("span", null, "Payment Proof")
            );
            if (hasPaymentProofFile(order)) {
                const proofButton = createElement(
                    "button",
                    "admin-payment-proof",
                    "View Screenshot"
                );
                proofButton.type = "button";
                proofButton.addEventListener("click", function () {
                    openAdminPaymentProof(order.id, feedback);
                });
                proofRow.appendChild(proofButton);
            } else {
                proofRow.appendChild(
                    createElement(
                        "strong",
                        null,
                        proofSubmitted
                            ? "Transaction ID submitted; no file attached"
                            : String(order.paymentMethod || "").toUpperCase() ===
                                "UPI"
                                ? "Not provided"
                                : "Not required"
                    )
                );
            }
            details.appendChild(proofRow);

            card.append(header, details, feedback);
            const viewButton = createElement(
                "button",
                "admin-order-view",
                "View order"
            );
            viewButton.type = "button";
            viewButton.addEventListener("click", function () {
                window.location.href =
                    "admin-order-details.html?id=" +
                    encodeURIComponent(order.id);
            });
            card.appendChild(viewButton);
            container.appendChild(card);
        });
    }

    async function loadPaymentReviews() {
        try {
            const response = await fetch(
                "http://localhost:8080/api/orders",
                {
                    method: "GET",
                    cache: "no-store",
                    headers: {
                        Authorization: "Bearer " + token
                    }
                }
            );

            if (response.status === 401) {
                localStorage.removeItem("tyremartToken");
                localStorage.removeItem("tyremartUser");
                localStorage.removeItem("isLoggedIn");
                window.location.href = "login.html";
                return;
            }

            if (!response.ok) {
                throw new Error(
                    "Unable to load payment reviews (HTTP " +
                    response.status + ")."
                );
            }

            const orders = await response.json();
            if (!Array.isArray(orders)) {
                throw new Error("The backend returned invalid order data.");
            }

            loadedOrders = orders;
            renderPaymentReviews();
        } catch (error) {
            console.error("Admin payment review error:", error);
            container.replaceChildren(
                createElement(
                    "p",
                    "admin-payment-review-state admin-payment-review-error",
                    error.message || "Unable to load payment reviews."
                )
            );
        }
    }

    loadPaymentReviews();
});

// ===============================
// ADMIN ORDERS
// ===============================

document.addEventListener("DOMContentLoaded", function () {
    const adminOrdersContainer =
        document.getElementById("adminOrdersContainer");

    // Run only on pages containing the admin orders container.
    if (!adminOrdersContainer) return;

    const orderDateFilter =
        document.getElementById("adminOrderDateFilter");
    const showAllOrdersButton =
        document.getElementById("adminShowAllOrdersButton");
    const filterSummary =
        document.getElementById("adminOrderFilterSummary");

    const API_URL = "http://localhost:8080/api/orders";

    const token = localStorage.getItem("tyremartToken");
    const userData = localStorage.getItem("tyremartUser");

    let sessionRedirecting = false;
    let loadedOrders = [];
    let activeOrderDate = null;
    let hasInitializedDateFilter = false;

    // ===============================
    // SESSION MANAGEMENT
    // ===============================

    function redirectToLogin(message) {
        if (sessionRedirecting) return;

        sessionRedirecting = true;

        // Remove only the invalid session data.
        localStorage.removeItem("tyremartToken");
        localStorage.removeItem("tyremartUser");

        alert(message);

        window.location.href = "login.html";
    }

    if (!token || !userData) {
        adminOrdersContainer.replaceChildren();

        const message = document.createElement("p");
        message.textContent = "Please log in as an administrator.";

        const link = document.createElement("a");
        link.href = "login.html";
        link.textContent = "Login";

        adminOrdersContainer.append(message, link);
        return;
    }

    let user;

    try {
        user = JSON.parse(userData);
    } catch (error) {
        console.error("Invalid user data:", error);

        redirectToLogin(
            "Your login session is invalid. Please log in again."
        );
        return;
    }

    if (!user || user.role !== "ADMIN") {
        adminOrdersContainer.textContent =
            "Access denied. Administrator access is required.";
        return;
    }

    // ===============================
    // HELPER FUNCTIONS
    // ===============================

    function createElement(tag, className, text) {
        const element = document.createElement(tag);

        if (className) {
            element.className = className;
        }

        if (text !== undefined) {
            element.textContent = text;
        }

        return element;
    }

    async function handleUnauthorized(response) {
        if (response.status !== 401) {
            return false;
        }

        redirectToLogin(
            "Your session has expired or your login token is invalid. Please log in again."
        );

        return true;
    }

    // ===============================
    // RENDER ORDER CARD
    // ===============================

    function renderOrder(order) {
        const card = createElement("article", "admin-order-card");

        const header = createElement(
            "div",
            "admin-order-card-header"
        );

        const info = document.createElement("div");

        info.append(
    createElement("p", "admin-order-label", "ORDER"),
    createElement(
        "h3",
        null,
        order.orderReference || `ORDER #${order.id}`
    ),
    createElement(
        "p",
        "admin-order-database-id",
        `Database ID: #${order.id}`
    )
);

        const currentStatus = String(
            order.status || "PLACED"
        ).toLowerCase();

        const statusBadge = createElement(
            "span",
            "admin-order-status",
            order.status || "PLACED"
        );

        statusBadge.classList.add(
            `admin-order-status-${currentStatus}`
        );

        header.append(info, statusBadge);

        const details = createElement(
            "div",
            "admin-order-details"
        );

        const date = order.orderDate
            ? new Date(order.orderDate)
            : null;

        const dateText =
            date && !Number.isNaN(date.getTime())
                ? new Intl.DateTimeFormat("en-IN", {
                    day: "numeric",
                    month: "short",
                    year: "numeric"
                }).format(date)
                : "Date unavailable";

        const amount = Number(order.totalAmount);

        const amountText =
            order.totalAmount != null &&
            Number.isFinite(amount)
                ? new Intl.NumberFormat("en-IN", {
                    style: "currency",
                    currency: "INR",
                    maximumFractionDigits: 2
                }).format(amount)
                : "Total unavailable";

        const customerName = order.customerName ||
            order.name ||
            order.email ||
            (order.userId != null
                ? `Customer #${order.userId}`
                : "Unavailable");
        const paymentStatus = String(
            order.paymentStatus || "PENDING"
        ).toUpperCase();
        const proofStatus = String(
            order.paymentProofStatus || "NOT_SUBMITTED"
        ).toUpperCase();
        const paymentVerification =
            getPaymentVerificationStatus(order);
        const detailRows = [
            ["CUSTOMER", String(customerName)],
            ["ORDER DATE", dateText],
            ["ORDER TOTAL", amountText],
            ["PAYMENT METHOD", String(order.paymentMethod || "N/A").toUpperCase()],
            ["TRANSACTION ID", String(getPaymentTransactionId(order) || "Not provided")],
            ["PAYMENT STATUS", paymentStatus],
            ["PAYMENT VERIFICATION", paymentVerification]
        ];

        detailRows.forEach(([labelText, valueText]) => {
            const row = document.createElement("p");

            row.append(
                createElement("span", null, labelText),
                createElement("strong", null, valueText)
            );

            details.appendChild(row);
        });

        const paymentFeedback = createElement(
            "p",
            "admin-payment-feedback"
        );
        paymentFeedback.setAttribute("role", "status");
        paymentFeedback.setAttribute("aria-live", "polite");

        const proofRow = document.createElement("p");
        const proofLabel = createElement("span", null, "PAYMENT PROOF");
        let proofValue = createElement(
            "strong",
            null,
            hasPaymentProofFile(order)
                ? "Screenshot uploaded"
                : proofStatus === "SUBMITTED"
                    ? "Transaction ID submitted"
                    : "Not provided"
        );
        if (hasPaymentProofFile(order)) {
            proofValue = createElement(
                "button",
                "admin-payment-proof",
                "View Screenshot"
            );
            proofValue.type = "button";
            proofValue.addEventListener("click", function () {
                openAdminPaymentProof(order.id, paymentFeedback);
            });
        }

        proofRow.append(proofLabel, proofValue);
        details.appendChild(proofRow);

        const viewButton = createElement(
            "button",
            "admin-order-view",
            "View order"
        );

        viewButton.type = "button";

        viewButton.addEventListener("click", function () {
            if (typeof viewAdminOrder === "function") {
                viewAdminOrder(order.id);
            } else {
                window.location.href =
                    `admin-order-details.html?id=${encodeURIComponent(order.id)}`;
            }
        });

        card.append(header, details, paymentFeedback);

        card.appendChild(viewButton);

        return card;
    }

    function getOrderDateKey(value) {
        if (typeof value === "string") {
            const dateOnlyMatch =
                /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);

            if (dateOnlyMatch) {
                const year = Number(dateOnlyMatch[1]);
                const month = Number(dateOnlyMatch[2]);
                const day = Number(dateOnlyMatch[3]);
                const date = new Date(year, month - 1, day);

                return date.getFullYear() === year &&
                    date.getMonth() === month - 1 &&
                    date.getDate() === day
                    ? value
                    : "";
            }
        }

        const date = value ? new Date(value) : null;

        if (!date || Number.isNaN(date.getTime())) {
            return "";
        }

        return [
            date.getFullYear(),
            String(date.getMonth() + 1).padStart(2, "0"),
            String(date.getDate()).padStart(2, "0")
        ].join("-");
    }

    function sortOrdersByDate(orders) {
        return [...orders].sort((a, b) => {
            const dateA = getOrderDateKey(a.orderDate);
            const dateB = getOrderDateKey(b.orderDate);

            if (dateA && dateB && dateA !== dateB) {
                return dateB.localeCompare(dateA);
            }

            if (dateA && !dateB) return -1;
            if (dateB && !dateA) return 1;

            const idDifference = Number(b.id) - Number(a.id);
            return Number.isFinite(idDifference)
                ? idDifference
                : String(b.id).localeCompare(String(a.id));
        });
    }

    function renderOrders() {
        const sortedOrders = sortOrdersByDate(loadedOrders);
        const visibleOrders = activeOrderDate
            ? sortedOrders.filter(
                order => getOrderDateKey(order.orderDate) === activeOrderDate
            )
            : sortedOrders;

        if (filterSummary) {
            if (activeOrderDate) {
                const selectedDate = new Date(activeOrderDate + "T12:00:00");
                const formattedDate =
                    new Intl.DateTimeFormat("en-IN", {
                        day: "numeric",
                        month: "long",
                        year: "numeric"
                    }).format(selectedDate);

                filterSummary.textContent =
                    `Showing ${visibleOrders.length} ${
                        visibleOrders.length === 1 ? "order" : "orders"
                    } for ${formattedDate}.`;
            } else {
                filterSummary.textContent =
                    `Showing all ${visibleOrders.length} ${
                        visibleOrders.length === 1 ? "order" : "orders"
                    }.`;
            }
        }

        adminOrdersContainer.replaceChildren();

        if (visibleOrders.length === 0) {
            const emptyState = createElement("div", "admin-orders-empty");

            emptyState.append(
                createElement(
                    "h3",
                    null,
                    activeOrderDate ? "No orders on this date" : "No orders yet"
                ),
                createElement(
                    "p",
                    null,
                    activeOrderDate
                        ? "Choose another date or show all orders."
                        : "Customer orders will appear here once a purchase is placed."
                )
            );

            adminOrdersContainer.appendChild(emptyState);
            return;
        }

        visibleOrders.forEach(order => {
            adminOrdersContainer.appendChild(renderOrder(order));
        });
    }

    if (orderDateFilter) {
        orderDateFilter.addEventListener("change", function () {
            activeOrderDate = orderDateFilter.value || null;
            renderOrders();
        });
    }

    if (showAllOrdersButton) {
        showAllOrdersButton.addEventListener("click", function () {
            activeOrderDate = null;

            if (orderDateFilter) {
                orderDateFilter.value = "";
            }

            renderOrders();
        });
    }

    // ===============================
    // LOAD ADMIN ORDERS
    // ===============================

    async function loadOrders() {
        if (sessionRedirecting) return;

        adminOrdersContainer.textContent = "Loading orders...";

        try {
            const response = await fetch(API_URL, {
                method: "GET",
                cache: "no-store",
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            if (await handleUnauthorized(response)) {
                return;
            }

            if (response.status === 403) {
                throw new Error(
                    "Access denied. Administrator permission is required."
                );
            }

            if (!response.ok) {
                throw new Error(
                    `Unable to load orders (HTTP ${response.status}).`
                );
            }

            const orders = await response.json();

            if (!Array.isArray(orders)) {
                throw new Error(
                    "The backend returned an invalid orders response."
                );
            }

            loadedOrders = orders;

            if (!hasInitializedDateFilter) {
                const latestOrderDate = sortOrdersByDate(orders)
                    .map(order => getOrderDateKey(order.orderDate))
                    .find(Boolean);

                activeOrderDate = latestOrderDate || null;

                if (orderDateFilter) {
                    orderDateFilter.value = activeOrderDate || "";
                }

                hasInitializedDateFilter = true;
            }

            renderOrders();

        } catch (error) {
            console.error("Admin orders error:", error);

            if (filterSummary) {
                filterSummary.textContent = "Unable to load order dates.";
            }

            if (!sessionRedirecting) {
                adminOrdersContainer.replaceChildren(
                    createElement(
                        "p",
                        "admin-orders-state admin-orders-error",
                        error.message || "Unable to load customer orders."
                    )
                );
            }
        }
    }

    // Load orders when the admin orders page opens.
    loadOrders();
});





// ===============================
// ADMIN ORDER DETAILS
// ===============================

document.addEventListener("DOMContentLoaded", function () {

    const orderDetailsContainer =
        document.getElementById("adminOrderDetails");

    const orderItemsContainer =
        document.getElementById("adminOrderItems");
    const customerDetailsContainer =
        document.getElementById("adminCustomerDetails");
    const statusContainer =
        document.getElementById("adminStatusContainer");
    const paymentContainer =
        document.getElementById("adminPaymentContainer");
    if (!orderDetailsContainer || !orderItemsContainer) {
        return;
    }

    const token = localStorage.getItem("tyremartToken");

    const userData = localStorage.getItem("tyremartUser");

    const urlParams =
        new URLSearchParams(window.location.search);

    const orderId = urlParams.get("id");


    if (!token || !userData) {

        orderDetailsContainer.innerHTML = `
            <p>Please login as admin.</p>
            <a href="login.html">Login</a>
        `;

        return;
    }


    if (!orderId) {

        orderDetailsContainer.innerHTML = `
            <p>Order ID is missing.</p>
        `;

        return;
    }


    let user;

    try {

        user = JSON.parse(userData);

    } catch (error) {

        orderDetailsContainer.innerHTML =
            "<p>Invalid user session.</p>";

        return;
    }


    if (user.role !== "ADMIN") {

        orderDetailsContainer.innerHTML = `
            <p>Access denied. Admin access is required.</p>
        `;

        return;
    }


    // Get order

    fetch(
        "http://localhost:8080/api/orders/" + orderId,
        {
            method: "GET",

            headers: {
                "Authorization": "Bearer " + token
            }
        }
    )

        .then(response => {

            if (response.status === 401) {
                throw new Error("SESSION_EXPIRED");
            }

            if (response.status === 403) {
                throw new Error("ACCESS_DENIED");
            }

            if (!response.ok) {
                throw new Error("ORDER_NOT_FOUND");
            }

            return response.json();

        })

        .then(order => {
            // ===============================
// CUSTOMER DELIVERY DETAILS
// ===============================

if (customerDetailsContainer) {

    customerDetailsContainer.replaceChildren();

    const heading = document.createElement("h2");
    heading.textContent = "Customer Delivery Details";

    customerDetailsContainer.appendChild(heading);

    const details = [
        ["Customer Name", order.customerName],
        ["Mobile Number", order.mobile],
        ["Email Address", order.email],
        ["Delivery Address", order.address],
        ["City", order.city],
        ["PIN Code", order.pincode]
    ];

    const detailsGrid = document.createElement("div");
    detailsGrid.className = "admin-customer-details-grid";

    details.forEach(([label, value]) => {

        const card = document.createElement("div");
        card.className = "admin-customer-detail-item";

        const labelElement = document.createElement("span");
        labelElement.textContent = label;

        const valueElement = document.createElement("strong");
        valueElement.textContent =
            value && String(value).trim()
                ? String(value)
                : "Not available";

        card.append(labelElement, valueElement);

        detailsGrid.appendChild(card);

    });

    customerDetailsContainer.appendChild(detailsGrid);
}

            const date = order.orderDate ? new Date(order.orderDate) : null;
            const formattedDate =
                date && !Number.isNaN(date.getTime())
                    ? new Intl.DateTimeFormat("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric"
                    }).format(date)
                    : "Date unavailable";
            const totalAmount = Number(order.totalAmount);
            const formattedTotal = Number.isFinite(totalAmount)
                ? new Intl.NumberFormat("en-IN", {
                    style: "currency",
                    currency: "INR",
                    maximumFractionDigits: 0
                }).format(totalAmount)
                : "Total unavailable";

            orderDetailsContainer.innerHTML = `

        <div class="admin-order-summary-card">

            <div class="admin-order-summary-heading">
                <div>
                    <p class="admin-order-label">ORDER</p>
                    <h2>${order.orderReference || `ORDER #${order.id}`}</h2>
<p>Database ID: #${order.id}</p>
                </div>
                <span class="admin-order-status">${order.status || "Processing"}</span>
            </div>

            <div class="admin-order-summary-fields">
                <p>
                    <span>CUSTOMER ID</span>
                    <strong>${order.userId ?? "Unavailable"}</strong>
                </p>

                <p>
                    <span>ORDER DATE</span>
                    <strong>${formattedDate}</strong>
                </p>

                <p>
                    <span>ORDER TOTAL</span>
                    <strong>${formattedTotal}</strong>
                </p>
            </div>

        </div>

    `;


            if (statusContainer) {
                statusContainer.replaceChildren();

                const statusBox = document.createElement("div");
                statusBox.className = "admin-status-box";

                const heading = document.createElement("h3");
                heading.textContent = "Update Order Status";

                const description = document.createElement("p");
                description.textContent =
                    "Select a new fulfillment status to enable saving.";

                const label = document.createElement("label");
                label.htmlFor = "orderStatus";
                label.textContent = "Order status";

                const select = document.createElement("select");
                select.id = "orderStatus";

                const placeholder = document.createElement("option");
                placeholder.value = "";
                placeholder.textContent = "Select a new order status";
                placeholder.disabled = true;
                placeholder.selected = true;
                select.appendChild(placeholder);

                const allowedStatuses = [
                    "PLACED",
                    "CONFIRMED",
                    "SHIPPED",
                    "DELIVERED",
                    "CANCELLED"
                ];
                const currentStatus = String(
                    order.status || "PLACED"
                ).toUpperCase();
                const upiPaymentNotVerified =
                    String(order.paymentMethod || "").toUpperCase() ===
                        "UPI" &&
                    String(order.paymentStatus || "").toUpperCase() !==
                        "PAID";

                allowedStatuses.forEach(status => {
                    const option = document.createElement("option");
                    option.value = status;
                    option.textContent = status;
                    select.appendChild(option);
                });

                if (!allowedStatuses.includes(currentStatus)) {
                    const currentOption = document.createElement("option");
                    currentOption.value = currentStatus;
                    currentOption.textContent = currentStatus;
                    select.appendChild(currentOption);
                }

                select.value = "";

                const button = document.createElement("button");
                button.type = "button";
                button.textContent = "Save Order Status";
                button.disabled = true;
                const statusFeedback = document.createElement("p");
                statusFeedback.className = "admin-payment-feedback";
                statusFeedback.setAttribute("role", "status");
                statusFeedback.setAttribute("aria-live", "polite");
                select.addEventListener("change", function () {
                    const blockedConfirmation =
                        select.value === "CONFIRMED" &&
                        upiPaymentNotVerified;
                    button.disabled =
                        !select.value ||
                        select.value === currentStatus ||
                        blockedConfirmation;
                    statusFeedback.textContent = blockedConfirmation
                        ? "Submit and approve the UPI payment proof in Payment Management first. Approval confirms the order automatically."
                        : "";
                });

                button.addEventListener("click", function () {
                    const selectedStatus = select.value;

                    if (!selectedStatus) {
                        alert("Please select a new order status.");
                        return;
                    }

                    if (selectedStatus === currentStatus) {
                        alert("Please select a different order status.");
                        return;
                    }

                    window.updateAdminOrderStatus(
                        order.id,
                        selectedStatus,
                        button
                    );
                });

                statusBox.append(
                    heading,
                    description,
                    label,
                    select,
                    statusFeedback,
                    button
                );
                statusContainer.appendChild(statusBox);
            }

            // ===============================
// PAYMENT MANAGEMENT
// ===============================

if (paymentContainer) {

    paymentContainer.replaceChildren();

    const paymentBox = document.createElement("div");
    paymentBox.className = "admin-status-box";

    const heading = document.createElement("h3");
    heading.textContent = "Payment Management";

    const paymentMethod = String(
        order.paymentMethod || "N/A"
    ).toUpperCase();
    const proofStatus = String(
        order.paymentProofStatus || "NOT_SUBMITTED"
    ).toUpperCase();

    const paymentStatus = String(
        order.paymentStatus || "PENDING"
    ).toUpperCase();

    const methodText = document.createElement("p");
    methodText.textContent =
        "Payment Method: " + paymentMethod;

    const statusText = document.createElement("p");
    statusText.textContent =
        "Payment Status: " + paymentStatus;
    statusText.setAttribute("aria-live", "polite");

    const paymentVerification =
        getPaymentVerificationStatus(order);
    const verificationText = document.createElement("p");
    verificationText.textContent =
        "Payment Verification: " + paymentVerification;
    verificationText.setAttribute("aria-live", "polite");

    const transactionText = document.createElement("p");
    transactionText.textContent =
        "Transaction ID: " +
        String(getPaymentTransactionId(order) || "Not provided");

    const feedbackText = document.createElement("p");
    feedbackText.className = "admin-payment-feedback";
    feedbackText.setAttribute("role", "status");
    feedbackText.setAttribute("aria-live", "polite");

    const proofText = document.createElement("p");
    proofText.appendChild(
        document.createTextNode("Payment Proof: ")
    );
    if (hasPaymentProofFile(order)) {
        const proofButton = document.createElement("button");
        proofButton.type = "button";
        proofButton.className = "admin-payment-proof";
        proofButton.textContent = "View Screenshot";
        proofButton.addEventListener("click", function () {
            openAdminPaymentProof(order.id, feedbackText);
        });
        proofText.appendChild(proofButton);
    } else {
        proofText.appendChild(
            document.createTextNode(
                proofStatus === "SUBMITTED"
                    ? "Transaction ID submitted; no file attached"
                    : "Not provided"
            )
        );
    }

    const paymentActions = createAdminPaymentActions(
        order,
        feedbackText,
        function () {
            window.location.reload();
        }
    );

    paymentBox.append(
        heading,
        methodText,
        transactionText,
        proofText,
        statusText,
        verificationText,
        paymentActions,
        feedbackText
    );

    paymentContainer.appendChild(paymentBox);
} 
        })
        
        .catch(error => {

            console.error("Admin Order Error:", error);

            const errorContainers = [
                orderDetailsContainer,
                statusContainer,
                paymentContainer,
                customerDetailsContainer
            ];

            errorContainers.forEach(container => {
                if (!container) return;

                const message = document.createElement("p");
                message.className =
                    "admin-order-details-state admin-order-details-error";
                message.textContent = "Unable to load order details.";
                container.replaceChildren(message);
            });

        });


    // Get order items

    fetch(
        "http://localhost:8080/api/order-items",
        {
            method: "GET",

            headers: {
                "Authorization": "Bearer " + token
            }
        }
    )

        .then(response => {

            if (!response.ok) {
                throw new Error("Unable to load order items");
            }

            return response.json();

        })

        .then(async items => {

            if (!Array.isArray(items)) {
                throw new Error("Invalid order items response");
            }

            const orderItems =
                items.filter(
                    item =>
                        Number(item.orderId) === Number(orderId)
                );

            orderItemsContainer.replaceChildren();
            const heading = document.createElement("h2");
            heading.textContent = "Ordered products";
            orderItemsContainer.appendChild(heading);


            if (orderItems.length === 0) {
                const emptyMessage = document.createElement("p");
                emptyMessage.className = "admin-order-items-empty";
                emptyMessage.textContent = "No products found for this order.";
                orderItemsContainer.appendChild(emptyMessage);
                return;
            }


            for (const item of orderItems) {

                let product = null;


                try {

                    const productResponse =
                        await fetch(
                            "http://localhost:8080/api/products/"
                            + item.productId
                        );


                    if (productResponse.ok) {

                        product =
                            await productResponse.json();

                    }

                } catch (error) {

                    console.error(
                        "Product error:",
                        error
                    );

                }


                const productName =
                    product
                        ? product.name
                        : "Product #" + item.productId;

                const brand =
                    product
                        ? product.brand
                        : "N/A";

                const vehicleType =
                    product
                        ? product.vehicleType
                        : "N/A";


                const subtotal =
                    Number(item.price)
                    * Number(item.quantity);


                const itemCard = document.createElement("article");
                itemCard.className = "admin-order-item-card";

                const productHeading = document.createElement("h3");
                productHeading.textContent = productName;
                itemCard.appendChild(productHeading);

                const itemDetails = [
                    ["Brand", brand],
                    ["Vehicle", vehicleType],
                    ["Quantity", String(item.quantity)],
                    ["Price", new Intl.NumberFormat("en-IN", {
                        style: "currency",
                        currency: "INR",
                        maximumFractionDigits: 0
                    }).format(Number(item.price))],
                    ["Subtotal", new Intl.NumberFormat("en-IN", {
                        style: "currency",
                        currency: "INR",
                        maximumFractionDigits: 0
                    }).format(subtotal)]
                ];

                itemDetails.forEach(([label, value]) => {
                    const detail = document.createElement("p");
                    const detailLabel = document.createElement("span");
                    detailLabel.textContent = label;
                    const detailValue = document.createElement("strong");
                    detailValue.textContent = value;
                    detail.append(detailLabel, detailValue);
                    itemCard.appendChild(detail);
                });


                orderItemsContainer.appendChild(
                    itemCard
                );

            }

        })

        .catch(error => {

            console.error(
                "Admin Order Items Error:",
                error
            );

            const itemsError = document.createElement("p");
            itemsError.className = "admin-order-items-empty admin-order-details-error";
            itemsError.textContent = "Unable to load ordered products.";
            orderItemsContainer.replaceChildren(itemsError);

        });

});
// ===============================
// UPDATE ADMIN ORDER STATUS
// ===============================

async function updateAdminOrderStatus(orderId, status, button) {

    const token =
        localStorage.getItem("tyremartToken");

    if (!token) {
        alert("Please login as admin.");
        return;
    }

    try {
        button.disabled = true;
        button.textContent = "Updating...";

        const response = await fetch(
            "http://localhost:8080/api/orders/"
            + encodeURIComponent(orderId)
            + "/status?status="
            + encodeURIComponent(status),
            {
                method: "PUT",
                headers: {
                    "Authorization": "Bearer " + token
                }
            }
        );

        if (response.status === 401) {
            localStorage.removeItem("tyremartToken");
            localStorage.removeItem("tyremartUser");
            localStorage.removeItem("isLoggedIn");
            alert("Your session has expired or your login token is invalid. Please log in again.");
            window.location.href = "login.html";
            return;
        }

        const responseText = await response.text();

        if (response.status === 403) {
            alert("Access denied. Administrator permission is required to update order status.");
            return;
        }

        if (!response.ok) {
            console.error("Order status update failed:", responseText);
            alert(
                responseText ||
                `Failed to update order status (HTTP ${response.status}).`
            );
            return;
        }

        alert("Order status updated successfully!");

        window.location.reload();

    } catch (error) {
        console.error(
            "Update Status Error:",
            error
        );

        alert("Unable to update order status. Check that the backend is running and try again.");
    } finally {
        if (button && button.isConnected) {
            button.disabled = false;
            button.textContent = "Save Order Status";
        }
    }
}
    // =====================================
// UPDATE ADMIN PAYMENT STATUS
// =====================================

window.updateAdminPaymentStatus = async function (
    orderId,
    paymentStatus,
    button,
    onSuccess,
    feedbackText,
    buttonLabel
) {

    let updateSucceeded = false;

    const token =
        localStorage.getItem("tyremartToken");

    if (!token) {

        if (feedbackText) {
            feedbackText.textContent = "Please log in as an administrator.";
        }

        alert("Please login as admin.");
        window.location.href = "login.html";
        return;

    }

    try {

        button.disabled = true;
        button.textContent = "Updating...";
        if (feedbackText) {
            feedbackText.textContent = "Saving payment status...";
        }

        const response = await fetch(
            "http://localhost:8080/api/orders/" +
            encodeURIComponent(orderId) +
            "/payment-status?paymentStatus=" +
            encodeURIComponent(paymentStatus),
            {
                method: "PUT",

                headers: {
                    "Authorization": "Bearer " + token
                }
            }
        );

        if (response.status === 401) {

            localStorage.removeItem("tyremartToken");
            localStorage.removeItem("tyremartUser");
            localStorage.removeItem("isLoggedIn");

            if (feedbackText) {
                feedbackText.textContent =
                    "Your session expired. Please log in again.";
            }

            alert("Your session has expired. Please login again.");

            window.location.href = "login.html";
            return;

        }

        const responseText = await response.text();

        if (response.status === 403) {

            throw new Error(
                "Access denied. Administrator permission is required."
            );

        }

        if (!response.ok) {

            throw new Error(
                responseText ||
                "Failed to update payment status."
            );

        }

        const verificationResponse = await fetch(
            "http://localhost:8080/api/orders/" +
            encodeURIComponent(orderId),
            {
                method: "GET",
                cache: "no-store",
                headers: {
                    "Authorization": "Bearer " + token
                }
            }
        );

        if (!verificationResponse.ok) {
            throw new Error(
                "Payment update was sent, but the saved status could not be verified."
            );
        }

        const updatedOrder = await verificationResponse.json();
        const savedPaymentStatus = String(
            updatedOrder.paymentStatus || ""
        ).toUpperCase();

        if (savedPaymentStatus !== paymentStatus) {
            throw new Error(
                "The server still reports payment status " +
                (savedPaymentStatus || "unavailable") +
                " after the update."
            );
        }

        if (onSuccess) {
            onSuccess(updatedOrder);
        }
        updateSucceeded = true;

    } catch (error) {

        console.error(
            "Payment Update Error:",
            error
        );

        if (feedbackText) {
            feedbackText.textContent =
                error.message ||
                "Unable to update payment status. Check the backend.";
        }

    } finally {

        if (button && button.isConnected) {

            button.disabled = updateSucceeded;
            button.textContent = buttonLabel || "Save Payment Status";

        }

    }

};

// =====================================
// ADMIN: VIEW CUSTOMERS
// =====================================

document.addEventListener("DOMContentLoaded", function () {

    const loadButton = document.getElementById("loadCustomersButton");
    const customersContainer = document.getElementById("customersContainer");

    // Run only on the Manage Customers page
    if (!loadButton || !customersContainer) {
        return;
    }

    loadButton.addEventListener("click", loadCustomers);

    async function loadCustomers() {

        const token = localStorage.getItem("tyremartToken");
        const userData = localStorage.getItem("tyremartUser");

        if (!token || !userData) {
            customersContainer.innerHTML = `
                <p>Please log in as an administrator.</p>
                <a href="login.html">Go to Login</a>
            `;
            return;
        }

        let user;

        try {
            user = JSON.parse(userData);
        } catch (error) {
            customersContainer.innerHTML = "<p>Invalid login session. Please log in again.</p>";
            return;
        }

        if (user.role !== "ADMIN") {
            customersContainer.innerHTML = "<p>Access denied. Admin only.</p>";
            return;
        }

        customersContainer.innerHTML = "<p>Loading customers...</p>";

        try {
            const response = await fetch("http://localhost:8080/api/users", {
                method: "GET",
                headers: {
                    "Authorization": "Bearer " + token
                }
            });

            if (response.status === 401) {
                customersContainer.innerHTML = "<p>Your session has expired. Please log in again.</p>";
                return;
            }

            if (response.status === 403) {
                customersContainer.innerHTML = "<p>Access denied. Admin permission is required.</p>";
                return;
            }

            if (!response.ok) {
                throw new Error("Could not load customers.");
            }

            const users = await response.json();

            // Show customer accounts only, not administrator accounts
            const customers = users.filter(
                account => String(account.role).toUpperCase() === "CUSTOMER"
            );

            if (customers.length === 0) {
                customersContainer.innerHTML = "<p>No customer accounts found.</p>";
                return;
            }

            customersContainer.innerHTML = `
                <h2>Registered Customers (${customers.length})</h2>
                <div class="customer-list"></div>
            `;

            const list = customersContainer.querySelector(".customer-list");

            customers.forEach(customer => {

                const card = document.createElement("div");
                card.className = "admin-card";

                const name = document.createElement("h3");
                name.textContent = customer.name;

                const email = document.createElement("p");
                email.textContent = "Email: " + customer.email;

                const phone = document.createElement("p");
                phone.textContent = "Phone: " + customer.phone;

                const id = document.createElement("p");
                id.textContent = "Customer ID: " + customer.id;

                const deleteButton = document.createElement("button");
                deleteButton.textContent = "Delete Customer";
                deleteButton.className = "delete-customer-btn";

                deleteButton.addEventListener("click", function () {
                    deleteCustomer(customer.id, customer.name);
                });

                card.append(name, email, phone, id, deleteButton);
                list.appendChild(card);
            });

        } catch (error) {
            console.error("Load customers error:", error);

            customersContainer.innerHTML = `
                <p>Unable to load customers. Check that Spring Boot is running.</p>
            `;
        }
    }
});
// =====================================
// ADMIN: DELETE ONE CUSTOMER
// =====================================

async function deleteCustomer(customerId, customerName) {

    const token = localStorage.getItem("tyremartToken");
    const userData = localStorage.getItem("tyremartUser");

    if (!token || !userData) {
        alert("Please log in as admin.");
        return;
    }

    let user;

    try {
        user = JSON.parse(userData);
    } catch (error) {
        alert("Invalid login session. Please log in again.");
        return;
    }

    if (user.role !== "ADMIN") {
        alert("Access denied. Admin only.");
        return;
    }

    const confirmed = confirm(
        `Are you sure you want to delete customer "${customerName}" (ID: ${customerId})?`
    );

    if (!confirmed) {
        return;
    }

    try {
        const response = await fetch(
            `http://localhost:8080/api/admin/customers/${customerId}`,
            {
                method: "DELETE",
                headers: {
                    "Authorization": "Bearer " + token
                }
            }
        );

        const result = await response.json();

        if (!response.ok) {
            alert(result.message || "Unable to delete customer.");
            return;
        }

        alert(result.message);

        // Refresh the customer list.
        document.getElementById("loadCustomersButton")?.click();

    } catch (error) {
        console.error("Delete customer error:", error);

        alert(
            "Unable to delete the customer. " +
            "Check whether the Spring Boot backend is running."
        );
    }
}
function shopByCategory(category) {
    const vehicleAliases = {
        commercial: "truck"
    };
    const vehicleType =
        vehicleAliases[category.toLowerCase()] || category;

    window.location.href =
        "products.html?vehicleType=" + encodeURIComponent(vehicleType);
}
loadProductDetails();

updateNavbar();
// ==========================================
// CUSTOMER ORDER AUTO-SYNCHRONIZATION
// ==========================================

document.addEventListener("DOMContentLoaded", function () {

    const ordersContainer =
        document.getElementById("ordersContainer");

    const orderDetailsContainer =
        document.getElementById("orderDetails");

    // Run only on customer order pages.
    if (!ordersContainer && !orderDetailsContainer) {
        return;
    }

    const token = localStorage.getItem("tyremartToken");

    if (!token) {
        return;
    }

    const urlParams =
        new URLSearchParams(window.location.search);

    const currentOrderId = urlParams.get("id");

    let previousSnapshot = null;
    let isChecking = false;
    let isReloading = false;

    function createOrderSnapshot(orders) {

        if (!Array.isArray(orders)) {
            return "";
        }

        // On Order Details, monitor only the selected order.
        let relevantOrders = orders;

        if (orderDetailsContainer && currentOrderId) {
            relevantOrders = orders.filter(
                order =>
                    String(order.id) === String(currentOrderId)
            );
        }

        // Monitor order and payment-related information.
        return JSON.stringify(
            relevantOrders
                .sort((a, b) => Number(a.id) - Number(b.id))
                .map(order => ({
                    id: order.id,
                    status: order.status,
                    paymentStatus: order.paymentStatus,
                    paymentMethod: order.paymentMethod,
                    paymentProofStatus: order.paymentProofStatus,
                    paymentAdminRemarks: order.paymentAdminRemarks,
                    upiTransactionId: order.upiTransactionId
                }))
        );
    }

    async function checkForOrderUpdates() {

        if (
            isChecking ||
            isReloading ||
            document.visibilityState !== "visible"
        ) {
            return;
        }

        isChecking = true;

        try {

            const response = await fetch(
                "http://localhost:8080/api/orders",
                {
                    method: "GET",
                    cache: "no-store",
                    headers: {
                        Authorization: "Bearer " + token
                    }
                }
            );

            if (!response.ok) {
                return;
            }

            const orders = await response.json();

            if (!Array.isArray(orders)) {
                return;
            }

            const currentSnapshot =
                createOrderSnapshot(orders);

            // First request establishes the comparison baseline.
            if (previousSnapshot === null) {
                previousSnapshot = currentSnapshot;
                return;
            }

            // Reload only when order/payment information changes.
            if (currentSnapshot !== previousSnapshot) {

                isReloading = true;

                console.log(
                    "Order or payment update detected. Refreshing customer page."
                );

                window.location.reload();
            }

        } catch (error) {

            console.error(
                "Customer order synchronization error:",
                error
            );

        } finally {

            isChecking = false;
        }
    }

    // Check for admin changes every 5 seconds.
    const syncTimer = setInterval(
        checkForOrderUpdates,
        5000
    );
    // Check immediately when the page loads.
checkForOrderUpdates();
    // Check immediately when the customer returns to this tab.
    document.addEventListener(
        "visibilitychange",
        function () {

            if (document.visibilityState === "visible") {
                checkForOrderUpdates();
            }
        }
    );

    // Stop checking when leaving the page.
    window.addEventListener("pagehide", function () {
        clearInterval(syncTimer);
    });

});
