const sampleProducts = [
  { id: 1, name: 'Air Max Pulse trainers', shop: 'Kariakoo Finds', category: 'Fashion', price: 185000, old: 220000, rating: '4.9', reviews: 28, badge: 'POPULAR', image: 'photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=700&q=80' },
  { id: 2, name: 'Everyday stainless watch', shop: 'Mlimani Style', category: 'Fashion', price: 96000, rating: '4.8', reviews: 16, badge: 'LOCAL PICK', image: 'photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=700&q=80' },
  { id: 3, name: 'Stoneware coffee set', shop: 'Nyumbani Home', category: 'Home & living', price: 68000, old: 82000, rating: '5.0', reviews: 12, badge: '−17%', image: 'photo-1514228742587-6b1558f5c6d4?auto=format&fit=crop&w=700&q=80' },
  { id: 4, name: 'Wireless headphones', shop: 'Tech Corner TZ', category: 'Electronics', price: 125000, rating: '4.7', reviews: 34, badge: 'BESTSELLER', image: 'photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=700&q=80' },
  { id: 5, name: 'Handwoven market tote', shop: 'Maua Crafts', category: 'Fashion', price: 42000, rating: '4.9', reviews: 19, badge: 'HANDMADE', image: 'photo-1590874103328-eac38a683ce7?auto=format&fit=crop&w=700&q=80' },
  { id: 6, name: 'Ceramic table lamp', shop: 'Nyumbani Home', category: 'Home & living', price: 89000, rating: '4.8', reviews: 9, badge: 'NEW', image: 'photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=700&q=80' },
  { id: 7, name: 'Daily skincare set', shop: 'Glow House Dar', category: 'Beauty', price: 74000, old: 89000, rating: '4.9', reviews: 22, badge: '−17%', image: 'photo-1608248543803-ba4f8c70ae0b?auto=format&fit=crop&w=700&q=80' },
  { id: 8, name: 'The thoughtful living journal', shop: 'Paper & Pages', category: 'Books & hobbies', price: 32000, rating: '4.6', reviews: 7, badge: 'LOCAL PICK', image: 'photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=700&q=80' }
];

const SELLER_LISTING_STORAGE_KEY = 'nadie-demo-listings-v1';
const VALID_CATEGORIES = new Set(['Electronics', 'Home & living', 'Fashion', 'Beauty', 'Books & hobbies']);
const CATEGORY_IMAGES = {
  Electronics: 'photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=700&q=80',
  'Home & living': 'photo-1514228742587-6b1558f5c6d4?auto=format&fit=crop&w=700&q=80',
  Fashion: 'photo-1590874103328-eac38a683ce7?auto=format&fit=crop&w=700&q=80',
  Beauty: 'photo-1608248543803-ba4f8c70ae0b?auto=format&fit=crop&w=700&q=80',
  'Books & hobbies': 'photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=700&q=80'
};

function readSellerListings() {
  try {
    const saved = JSON.parse(localStorage.getItem(SELLER_LISTING_STORAGE_KEY) || '[]');
    if (!Array.isArray(saved)) return [];
    return saved.filter(item => item && typeof item.id === 'string' && item.id.startsWith('seller-') &&
      typeof item.name === 'string' && item.name.trim().length > 0 && item.name.length <= 70 &&
      typeof item.shop === 'string' && item.shop.trim().length > 0 && item.shop.length <= 50 &&
      VALID_CATEGORIES.has(item.category) && Number.isInteger(item.price) && item.price >= 1000 && item.price <= 100000000)
      .map(item => ({ ...item, image: CATEGORY_IMAGES[item.category], badge: 'DEMO LISTING', rating: '—', reviews: 0 }));
  } catch {
    return [];
  }
}

let sellerListings = readSellerListings();
const products = [...sampleProducts, ...sellerListings];

const DELIVERY_ESTIMATES = { Ilala: 3000, Kinondoni: 4000, Ubungo: 5000, Temeke: 5000, Kawe: 5000, Mikocheni: 4000, Masaki: 6000, 'Other area': 6000 };
const ORDER_STORAGE_KEY = 'nadie-demo-orders-v1';
let selectedCategory = 'All';
let query = '';
let cart = {};
let favorites = new Set();
let sessionOrders = [];

const grid = document.querySelector('#productGrid');
const empty = document.querySelector('#emptyState');
const count = document.querySelector('#cartCount');
const money = n => 'TZS ' + Number(n).toLocaleString('en-US');
const imageUrl = id => `https://images.unsplash.com/${id}`;
const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);

function render() {
  const filtered = products.filter(p =>
    (selectedCategory === 'All' || p.category === selectedCategory) &&
    `${p.name} ${p.shop} ${p.category}`.toLowerCase().includes(query.toLowerCase())
  );
  grid.innerHTML = filtered.map(p => `<article class="product-card"><div class="product-image"><img src="${imageUrl(p.image)}" alt="${escapeHtml(p.name)}" loading="lazy"><span class="product-badge">${escapeHtml(p.badge)}</span><button class="heart-button ${favorites.has(String(p.id)) ? 'liked' : ''}" data-fav="${escapeHtml(p.id)}" aria-label="${favorites.has(String(p.id)) ? 'Remove from' : 'Add to'} favourites">${favorites.has(String(p.id)) ? '♥' : '♡'}</button></div><div class="product-info"><div class="seller-name">${escapeHtml(p.shop)}<span class="verified">✓</span></div><h3 class="product-name">${escapeHtml(p.name)}</h3><div class="product-rating"><b>${p.rating === '—' ? '' : `★ ${escapeHtml(p.rating)}`}</b> ${p.reviews ? `&nbsp;(${p.reviews} reviews)` : '<span>New sample listing</span>'}</div><div class="price-row"><div><span class="price">${money(p.price)}</span>${p.old ? `<span class="old-price">${money(p.old)}</span>` : ''}</div><button class="add-button" data-add="${escapeHtml(p.id)}" aria-label="Add ${escapeHtml(p.name)} to cart">+</button></div></div></article>`).join('');
  empty.hidden = filtered.length > 0;
  grid.hidden = filtered.length === 0;
  document.querySelectorAll('[data-category]').forEach(b => b.classList.toggle('selected', b.dataset.category === selectedCategory));
}

function cartQuantity() {
  return Object.values(cart).reduce((a, b) => a + b, 0);
}

function cartEntries() {
  return Object.entries(cart).filter(([, quantity]) => quantity > 0).map(([id, quantity]) => ({
    product: products.find(p => String(p.id) === id),
    quantity
  })).filter(entry => entry.product);
}

function subtotal() {
  return cartEntries().reduce((sum, entry) => sum + entry.product.price * entry.quantity, 0);
}

function updateCart() {
  count.textContent = cartQuantity();
  count.setAttribute('aria-label', `${cartQuantity()} items in cart`);
}

let toastTimer;
function toast(message) {
  const target = document.querySelector('#toast');
  target.textContent = message;
  target.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => target.classList.remove('show'), 2300);
}

document.querySelectorAll('[data-category]').forEach(button => button.addEventListener('click', () => {
  selectedCategory = button.dataset.category;
  document.querySelectorAll('.nav-category').forEach(item => item.classList.toggle('active', item.dataset.category === selectedCategory));
  render();
}));

document.querySelector('#search').addEventListener('input', event => {
  query = event.target.value;
  render();
});

grid.addEventListener('click', event => {
  const add = event.target.closest('[data-add]');
  const fav = event.target.closest('[data-fav]');
  if (add) {
    const id = add.dataset.add;
    cart[id] = (cart[id] || 0) + 1;
    updateCart();
    toast('Added to your NADIE cart');
  }
  if (fav) {
    const id = fav.dataset.fav;
    favorites.has(id) ? favorites.delete(id) : favorites.add(id);
    render();
  }
});

document.querySelector('#clearFilters').addEventListener('click', () => {
  selectedCategory = 'All';
  query = '';
  document.querySelector('#search').value = '';
  render();
});

document.querySelector('#loadMore').addEventListener('click', () => toast('You’re viewing all available products'));
document.querySelector('#sortBtn').addEventListener('click', () => toast('Featured products are shown first'));
document.querySelector('#locationBtn').addEventListener('click', () => document.querySelector('#deliveryModal').showModal());

document.querySelector('#saveArea').addEventListener('click', event => {
  event.preventDefault();
  const area = document.querySelector('#areaSelect').value;
  if (area === 'Choose an area') {
    toast('Choose an area to continue');
    return;
  }
  document.querySelector('.location-button strong').textContent = area + ', Dar';
  document.querySelector('#deliveryModal').close();
  toast('Delivery area updated');
});

document.querySelector('#cartBtn').addEventListener('click', () => {
  renderCart();
  document.querySelector('#cartModal').showModal();
});

function renderCart() {
  const target = document.querySelector('#cartItems');
  const entries = cartEntries();
  if (!entries.length) {
    target.innerHTML = '<div class="cart-empty">Your cart is empty. Add something you love.</div>';
    document.querySelector('#cartSubtotal').textContent = money(0);
    return;
  }
  target.innerHTML = entries.map(({ product, quantity }) => `<div class="cart-item"><img src="${imageUrl(product.image)}" alt=""><div class="cart-item-main"><strong>${escapeHtml(product.name)}</strong><small>${money(product.price)} each</small></div><div class="qty-controls"><button data-qty="${escapeHtml(product.id)}" data-delta="-1" aria-label="Remove one">−</button><span>${quantity}</span><button data-qty="${escapeHtml(product.id)}" data-delta="1" aria-label="Add one">+</button></div></div>`).join('');
  document.querySelector('#cartSubtotal').textContent = money(subtotal());
}

document.querySelector('#cartItems').addEventListener('click', event => {
  const button = event.target.closest('[data-qty]');
  if (!button) return;
  const id = button.dataset.qty;
  cart[id] = Math.max(0, (cart[id] || 0) + Number(button.dataset.delta));
  if (!cart[id]) delete cart[id];
  updateCart();
  renderCart();
});

function selectedDelivery() {
  return document.querySelector('input[name="delivery"]:checked').value;
}

function updateCheckoutSummary() {
  const items = cartEntries();
  const itemsTarget = document.querySelector('#checkoutItems');
  itemsTarget.innerHTML = items.map(({ product, quantity }) => `<div class="summary-item"><span>${escapeHtml(product.name)} × ${quantity}</span><strong>${money(product.price * quantity)}</strong></div>`).join('');
  const itemsTotal = subtotal();
  const isCourier = selectedDelivery() === 'courier';
  const area = document.querySelector('#deliveryArea').value;
  const fee = isCourier && area ? DELIVERY_ESTIMATES[area] || 6000 : 0;
  document.querySelector('#checkoutSubtotal').textContent = money(itemsTotal);
  document.querySelector('#deliveryLabel').textContent = isCourier ? 'Estimated NADIE courier' : 'Seller delivery';
  document.querySelector('#deliveryFee').textContent = isCourier ? (area ? money(fee) : 'Choose an area') : 'To be agreed';
  document.querySelector('#checkoutTotal').textContent = money(itemsTotal + fee) + (isCourier ? '' : ' + seller delivery');
}

document.querySelector('#checkoutBtn').addEventListener('click', event => {
  event.preventDefault();
  if (!cartQuantity()) {
    toast('Add a product before checkout');
    return;
  }
  document.querySelector('#cartModal').close();
  document.querySelector('#checkoutForm').reset();
  document.querySelector('#deliveryArea').value = document.querySelector('#areaSelect').value === 'Choose an area' ? '' : document.querySelector('#areaSelect').value;
  updateCheckoutSummary();
  document.querySelector('#checkoutModal').showModal();
});

document.querySelectorAll('input[name="delivery"]').forEach(input => input.addEventListener('change', updateCheckoutSummary));
document.querySelector('#deliveryArea').addEventListener('change', updateCheckoutSummary);

function readOrders() {
  try {
    const saved = JSON.parse(localStorage.getItem(ORDER_STORAGE_KEY) || '[]');
    return Array.isArray(saved) ? saved : sessionOrders;
  } catch {
    return sessionOrders;
  }
}

function saveOrder(order) {
  const orders = [order, ...readOrders()].slice(0, 20);
  sessionOrders = orders;
  try {
    localStorage.setItem(ORDER_STORAGE_KEY, JSON.stringify(orders));
  } catch {
    // The current session still has its order history if browser storage is unavailable.
  }
}

function renderOrders() {
  const target = document.querySelector('#orderHistory');
  const orders = readOrders();
  target.innerHTML = orders.length ? orders.map(order => `<article class="order-card"><div><strong>${escapeHtml(order.reference)}</strong><span>${escapeHtml(new Date(order.createdAt).toLocaleString())}</span></div><p>${(Array.isArray(order.items) ? order.items : []).map(item => `${escapeHtml(item.name)} × ${Number(item.quantity) || 0}`).join(', ')}</p><div class="order-meta"><span>${order.delivery === 'courier' ? `NADIE courier · ${escapeHtml(order.area)}` : 'Seller delivery'}</span><strong>${money(order.total)}${order.delivery === 'seller' ? ' + delivery' : ''}</strong></div><small>DEMO · ${escapeHtml(order.status)}</small></article>`).join('') : '<div class="cart-empty">No demo orders yet. Your completed test orders will appear here.</div>';
}

document.querySelector('#checkoutForm').addEventListener('submit', event => {
  event.preventDefault();
  const form = event.currentTarget;
  if (!form.reportValidity()) return;
  if (!cartQuantity()) {
    document.querySelector('#checkoutModal').close();
    toast('Your cart is empty');
    return;
  }
  const delivery = selectedDelivery();
  const area = document.querySelector('#deliveryArea').value;
  const courierFee = delivery === 'courier' ? (DELIVERY_ESTIMATES[area] || 6000) : 0;
  const order = {
    reference: `ND-${Date.now().toString(36).toUpperCase()}`,
    createdAt: new Date().toISOString(),
    items: cartEntries().map(({ product, quantity }) => ({ name: product.name, quantity, unitPrice: product.price })),
    area,
    delivery,
    deliveryEstimate: courierFee,
    total: subtotal() + courierFee,
    paymentMethod: document.querySelector('#paymentMethod').value,
    status: 'SIMULATED · NOT PAID'
  };
  saveOrder(order);
  cart = {};
  updateCart();
  document.querySelector('#checkoutModal').close();
  document.querySelector('#confirmationDetails').textContent = `Estimated total ${money(order.total)}. ${delivery === 'courier' ? `Courier fee estimate: ${money(courierFee)} for ${area}.` : 'Seller delivery cost will be confirmed separately.'} Payment method: ${order.paymentMethod}.`;
  document.querySelector('#confirmationReference').textContent = order.reference;
  document.querySelector('#confirmationModal').showModal();
});

document.querySelector('#finishOrder').addEventListener('click', () => {
  renderOrders();
  document.querySelector('#ordersModal').showModal();
});

document.querySelector('#accountBtn').addEventListener('click', () => {
  renderOrders();
  document.querySelector('#ordersModal').showModal();
});

document.querySelectorAll('[data-close]').forEach(button => button.addEventListener('click', () => {
  document.querySelector(`#${button.dataset.close}`).close();
}));

function saveSellerListings() {
  try {
    localStorage.setItem(SELLER_LISTING_STORAGE_KEY, JSON.stringify(sellerListings));
  } catch {
    toast('Browser storage is unavailable; this listing will not persist');
  }
}

function renderSellerListings() {
  const target = document.querySelector('#sellerListings');
  target.innerHTML = sellerListings.length ? sellerListings.map(item => `<div class="seller-listing"><span><strong>${escapeHtml(item.name)}</strong><small>${escapeHtml(item.shop)} · ${money(item.price)}</small></span><button class="text-button" data-remove-listing="${escapeHtml(item.id)}" type="button">Remove</button></div>`).join('') : '<div class="cart-empty">No sample listings yet. Add one above to see it in the marketplace.</div>';
}

document.querySelector('#sellerBtn').addEventListener('click', () => {
  renderSellerListings();
  document.querySelector('#sellerModal').showModal();
});

document.querySelector('#sellerForm').addEventListener('submit', event => {
  event.preventDefault();
  const shop = document.querySelector('#sellerShop').value.trim();
  const name = document.querySelector('#listingName').value.trim();
  const category = document.querySelector('#listingCategory').value;
  const price = Number(document.querySelector('#listingPrice').value);
  if (!shop || !name || !VALID_CATEGORIES.has(category) || !Number.isInteger(price) || price < 1000 || price > 100000000) {
    toast('Check the shop, product and price details');
    return;
  }
  const listing = {
    id: `seller-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    name,
    shop,
    category,
    price,
    image: CATEGORY_IMAGES[category],
    badge: 'DEMO LISTING',
    rating: '—',
    reviews: 0
  };
  sellerListings = [listing, ...sellerListings];
  products.push(listing);
  saveSellerListings();
  render();
  renderSellerListings();
  event.currentTarget.reset();
  toast('Sample listing added to the marketplace');
});

document.querySelector('#sellerListings').addEventListener('click', event => {
  const button = event.target.closest('[data-remove-listing]');
  if (!button) return;
  const id = button.dataset.removeListing;
  sellerListings = sellerListings.filter(item => item.id !== id);
  const productIndex = products.findIndex(item => item.id === id);
  if (productIndex !== -1) products.splice(productIndex, 1);
  delete cart[id];
  favorites.delete(id);
  saveSellerListings();
  updateCart();
  render();
  renderSellerListings();
});
document.addEventListener('keydown', event => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    document.querySelector('#search').focus();
  }
});

render();
