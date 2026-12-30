const sampleProducts = [
  { id: 1, name: 'Air Max Pulse trainers', shop: 'Kariakoo Finds', category: 'Fashion', price: 185000, old: 220000, rating: '4.9', reviews: 28, badge: 'POPULAR', image: 'photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=700&q=80' },
  { id: 2, name: 'Everyday stainless watch', shop: 'Mlimani Style', category: 'Fashion', price: 96000, rating: '4.8', reviews: 16, badge: 'LOCAL PICK', image: 'photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=700&q=80' },
  { id: 3, name: 'Stoneware coffee set', shop: 'Nyumbani Home', category: 'Home & living', price: 68000, old: 82000, rating: '5.0', reviews: 12, badge: '−17%', image: 'photo-1488667499475-42a530fab02b?auto=format&fit=crop&w=700&q=80' },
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
  'Home & living': 'photo-1488667499475-42a530fab02b?auto=format&fit=crop&w=700&q=80',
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
      .map(item => ({ ...item, image: item.image || CATEGORY_IMAGES[item.category], badge: 'DEMO LISTING', rating: '—', reviews: 0 }));
  } catch {
    return [];
  }
}

let sellerListings = readSellerListings();
const products = [...sampleProducts, ...sellerListings];
let sharedListings = [];

const backendConfig = window.NADIE_SUPABASE_CONFIG || {};
let supabaseClient = null;
let currentUser = null;
let isFounder = false;
let cloudOrders = [];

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
const imageUrl = id => /^(https?:\/\/|data:image\/)/i.test(String(id || '')) ? String(id) : `https://images.unsplash.com/${id}`;
const PRODUCT_IMAGE_BUCKET = 'product-images';
const MAX_PRODUCT_IMAGE_BYTES = 5 * 1024 * 1024;
let selectedProductImage = null;
let selectedProductImageDataUrl = null;

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.readAsDataURL(file);
  });
}
const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);

function render() {
  const filtered = products.filter(p =>
    (selectedCategory === 'All' || p.category === selectedCategory) &&
    `${p.name} ${p.shop} ${p.category}`.toLowerCase().includes(query.toLowerCase())
  );
  grid.innerHTML = filtered.map(p => {
    const previewOnly = Boolean(supabaseClient && !p.sellerId);
    return `<article class="product-card"><div class="product-image"><img src="${imageUrl(p.image)}" alt="${escapeHtml(p.name)}" loading="lazy"><span class="product-badge">${escapeHtml(previewOnly ? 'SAMPLE PREVIEW' : p.badge)}</span><button class="heart-button ${favorites.has(String(p.id)) ? 'liked' : ''}" data-fav="${escapeHtml(p.id)}" aria-label="${favorites.has(String(p.id)) ? 'Remove from' : 'Add to'} favourites">${favorites.has(String(p.id)) ? '♥' : '♡'}</button></div><div class="product-info"><div class="seller-name">${escapeHtml(p.shop)}<span class="verified">✓</span></div><h3 class="product-name">${escapeHtml(p.name)}</h3><div class="product-rating"><b>${p.rating === '—' ? '' : `★ ${escapeHtml(p.rating)}`}</b> ${p.reviews ? `&nbsp;(${p.reviews} reviews)` : '<span>New seller listing</span>'}</div><div class="price-row"><div><span class="price">${money(p.price)}</span>${p.old ? `<span class="old-price">${money(p.old)}</span>` : ''}</div><button class="add-button" data-add="${escapeHtml(p.id)}" aria-label="Add ${escapeHtml(p.name)} to cart">+</button></div></div></article>`;
  }).join('');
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
  const mobileCount = document.querySelector('#mobileCartCount');
  if (mobileCount) mobileCount.textContent = cartQuantity();
}

let toastTimer;
function toast(message) {
  const target = document.querySelector('#toast');
  target.textContent = message;
  target.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => target.classList.remove('show'), 2300);
}

function updateAccountView() {
  const signedIn = Boolean(currentUser);
  document.querySelector('#authSignedOut').hidden = signedIn || !supabaseClient;
  document.querySelector('#authSignedIn').hidden = !signedIn;
  document.querySelector('#authUnavailable').hidden = Boolean(supabaseClient);
  document.querySelector('#viewLocalOrdersBtn').hidden = Boolean(supabaseClient && signedIn);
  document.querySelector('#founderBtn').hidden = !isFounder;
  document.querySelector('#accountStatus').textContent = signedIn
    ? isFounder
      ? 'Founder and admin access is recognized for this account. Marketplace ownership controls are enforced by the database.'
      : 'You are signed in. Your shared listings and orders are linked to this account.'
    : supabaseClient
      ? 'Sign in to publish shared listings and view orders across devices.'
      : 'Shared accounts need project setup. Demo listings and orders stay on this device.';
  document.querySelector('#signedInEmail').textContent = currentUser?.email || 'Signed in';
  document.querySelector('#ordersHeading').textContent = supabaseClient && signedIn ? 'Your order history' : 'Demo order history';
  document.querySelector('#orderConsentRow').hidden = !supabaseClient;
  document.querySelector('#orderConsent').required = Boolean(supabaseClient);
  document.querySelector('#paymentMethod').required = !supabaseClient;
  document.querySelector('#checkoutModal .section-kicker').textContent = supabaseClient ? 'ORDER REQUEST' : 'DEMO CHECKOUT';
  document.querySelector('#checkoutForm button[type="submit"]').innerHTML = supabaseClient
    ? 'Place order request <span>→</span>'
    : 'Place demo order <span>→</span>';
  document.querySelector('#checkoutModal h2').textContent = supabaseClient ? 'Send an order request' : 'Review your order';
  document.querySelector('#checkoutModal .demo-notice strong').textContent = supabaseClient ? 'UNPAID ORDER' : 'TEST MODE';
  document.querySelector('#checkoutModal .demo-notice span').textContent = supabaseClient
    ? 'Your order and delivery details will be shared with NADIE and its relevant seller. This app does not take payment or book a courier.'
    : 'This preview does not take payment or book a courier. Use test details only. Never enter a PIN, OTP, or payment password.';
  document.querySelector('#customerPhone + .field-hint').textContent = supabaseClient
    ? 'This number will be shared with NADIE and the relevant seller for this order.'
    : 'In demo mode, this number stays in the form and is not sent or saved.';
  document.querySelector('#deliveryAddress').placeholder = supabaseClient ? 'Enter delivery or pickup details' : 'Use a test address';
  document.querySelector('#confirmationModal .section-kicker').textContent = supabaseClient ? 'ORDER REQUEST CREATED' : 'DEMO ORDER CREATED';
  document.querySelector('#confirmationModal h2').textContent = supabaseClient ? 'Your order request is saved.' : 'Thanks, your preview order is ready.';
  document.querySelector('#confirmationModal .field-hint').textContent = supabaseClient
    ? 'This order is awaiting payment. No payment was taken and no rider was booked.'
    : 'This is a local simulation only. No payment was taken and no rider was booked.';
  updateOrderSubmitState();
}

function setConnectionStatus(message) {
  document.querySelector('#connectionStatus').textContent = message;
}

function mapSharedProduct(row) {
  return {
    id: row.id,
    sellerId: row.seller_id,
    name: row.name,
    shop: row.shop_name,
    category: row.category,
    price: Number(row.price_tzs),
    stock: Number(row.stock_quantity),
    image: row.image_key,
    badge: 'LOCAL SELLER',
    rating: '—',
    reviews: 0
  };
}

async function loadSharedProducts() {
  if (!supabaseClient) return;
  const { data, error } = await supabaseClient
    .from('marketplace_products')
    .select('id,seller_id,name,shop_name,category,price_tzs,stock_quantity,image_key,status')
    .eq('status', 'active')
    .order('created_at', { ascending: false });
  if (error) {
    setConnectionStatus('Cloud setup is incomplete · showing sample and device-only listings');
    return;
  }
  sharedListings = (data || []).map(mapSharedProduct);
  sellerListings = sharedListings.filter(item => item.sellerId === currentUser?.id);
  products.splice(0, products.length, ...sampleProducts, ...sharedListings);
  setConnectionStatus(currentUser
    ? 'Shared marketplace connected · signed in'
    : 'Shared products connected · sign in to sell or view orders');
  render();
}

async function loadCloudOrders() {
  if (!supabaseClient || !currentUser) {
    cloudOrders = [];
    return;
  }
  const { data: rows, error } = await supabaseClient
    .from('marketplace_orders')
    .select('id,reference,created_at,delivery_area,delivery_method,total_tzs,status,payment_status')
    .order('created_at', { ascending: false })
    .limit(20);
  if (error) {
    cloudOrders = [];
    toast('Could not load shared orders. Check the database setup.');
    return;
  }
  const ids = (rows || []).map(order => order.id);
  let itemsByOrder = {};
  if (ids.length) {
    const { data: itemRows, error: itemError } = await supabaseClient
      .from('marketplace_order_items')
      .select('order_id,product_name,quantity')
      .in('order_id', ids);
    if (itemError) {
      toast('Could not load order items. Check the database policies.');
      return;
    }
    itemsByOrder = (itemRows || []).reduce((result, item) => {
      (result[item.order_id] ||= []).push({ name: item.product_name, quantity: item.quantity });
      return result;
    }, {});
  }
  cloudOrders = (rows || []).map(order => ({
    reference: order.reference,
    createdAt: order.created_at,
    items: itemsByOrder[order.id] || [],
    area: order.delivery_area,
    delivery: order.delivery_method,
    total: Number(order.total_tzs),
    status: order.payment_status === 'paid' ? order.status.toUpperCase() : 'AWAITING PAYMENT · NOT PAID'
  }));
}

async function refreshFounderStatus() {
  isFounder = false;
  if (!supabaseClient || !currentUser) return;
  const { data, error } = await supabaseClient.rpc('marketplace_is_founder');
  isFounder = !error && data === true;
}

async function initializeSupabase() {
  if (backendConfig.url && backendConfig.anonKey) {
    if (!window.supabase?.createClient) {
      await new Promise(resolve => {
        const sdk = document.createElement('script');
        sdk.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';
        sdk.onload = resolve;
        sdk.onerror = resolve;
        document.head.append(sdk);
      });
    }
    if (window.supabase?.createClient) {
      supabaseClient = window.supabase.createClient(backendConfig.url, backendConfig.anonKey);
    }
  }
  updateAccountView();
  if (!supabaseClient) {
    setConnectionStatus('Prototype mode · listings and demo orders stay in this browser');
    return;
  }
  setConnectionStatus('Connecting to the shared marketplace…');
  const { data, error } = await supabaseClient.auth.getSession();
  if (error) {
    setConnectionStatus('Could not connect to accounts · check Supabase settings');
  }
  currentUser = data?.session?.user || null;
  await refreshFounderStatus();
  updateAccountView();
  supabaseClient.auth.onAuthStateChange((_event, session) => {
    currentUser = session?.user || null;
    window.setTimeout(async () => {
      await refreshFounderStatus();
      updateAccountView();
      await loadSharedProducts();
      await loadCloudOrders();
    }, 0);
  });
  await loadSharedProducts();
  await loadCloudOrders();
}

document.querySelector('#authForm').addEventListener('submit', async event => {
  event.preventDefault();
  if (!supabaseClient) {
    toast('Shared account setup is not ready yet');
    return;
  }
  const email = document.querySelector('#authEmail').value.trim();
  const { error } = await supabaseClient.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: `${window.location.origin}${window.location.pathname}` }
  });
  document.querySelector('#accountStatus').textContent = error
    ? 'Sign-in link could not be sent. Check the email and Supabase Auth settings.'
    : 'Check your email for the one-time sign-in link.';
});

document.querySelector('#signOutBtn').addEventListener('click', async () => {
  if (!supabaseClient) return;
  const { error } = await supabaseClient.auth.signOut();
  if (error) toast('Could not sign out. Try again.');
  else {
    currentUser = null;
    isFounder = false;
    cloudOrders = [];
    sellerListings = [];
    products.splice(0, products.length, ...sampleProducts, ...sharedListings);
    updateAccountView();
    render();
    document.querySelector('#accountModal').close();
  }
});

document.querySelector('#viewOrdersBtn').addEventListener('click', async () => {
  await loadCloudOrders();
  renderOrders();
  document.querySelector('#accountModal').close();
  document.querySelector('#ordersModal').showModal();
});

document.querySelector('#viewLocalOrdersBtn').addEventListener('click', () => {
  renderOrders();
  document.querySelector('#accountModal').close();
  document.querySelector('#ordersModal').showModal();
});

async function loadFounderControls() {
  if (!supabaseClient || !currentUser || !isFounder) {
    toast('Founder access is required');
    return;
  }
  const [{ data: sellers, error: sellerError }, { data: listings, error: listingError }] = await Promise.all([
    supabaseClient.from('marketplace_seller_profiles').select('user_id,shop_name,status').order('created_at', { ascending: false }),
    supabaseClient.from('marketplace_products').select('id,seller_id,shop_name,name,status').neq('status', 'removed').order('created_at', { ascending: false })
  ]);
  if (sellerError || listingError) {
    toast('Could not load founder controls. Check the RLS migration.');
    return;
  }
  document.querySelector('#founderSellers').innerHTML = (sellers || []).length
    ? sellers.map(seller => `<div class="seller-listing"><span><strong>${escapeHtml(seller.shop_name)}</strong><small>${escapeHtml(seller.user_id)}</small></span><button class="text-button" data-seller-id="${escapeHtml(seller.user_id)}" data-next-status="${seller.status === 'active' ? 'suspended' : 'active'}">${seller.status === 'active' ? 'Suspend' : 'Activate'}</button></div>`).join('')
    : '<div class="cart-empty">No seller accounts yet.</div>';
  document.querySelector('#founderProducts').innerHTML = (listings || []).length
    ? listings.map(item => `<div class="seller-listing"><span><strong>${escapeHtml(item.name)}</strong><small>${escapeHtml(item.shop_name)} · ${escapeHtml(item.status)}</small></span><button class="text-button" data-product-id="${escapeHtml(item.id)}" data-next-status="${item.status === 'active' ? 'hidden' : 'active'}">${item.status === 'active' ? 'Hide' : 'Show'}</button></div>`).join('')
    : '<div class="cart-empty">No listings yet.</div>';
}

document.querySelector('#founderBtn').addEventListener('click', async () => {
  document.querySelector('#founderModal').showModal();
  await loadFounderControls();
});
document.querySelector('#refreshFounderControls').addEventListener('click', loadFounderControls);
document.querySelector('#founderSellers').addEventListener('click', async event => {
  const button = event.target.closest('[data-seller-id]');
  if (!button) return;
  const { error } = await supabaseClient.rpc('marketplace_set_seller_status', {
    p_user_id: button.dataset.sellerId,
    p_status: button.dataset.nextStatus
  });
  if (error) {
    toast('Could not update seller status');
    return;
  }
  await loadFounderControls();
  await loadSharedProducts();
  toast('Seller status updated');
});
document.querySelector('#founderProducts').addEventListener('click', async event => {
  const button = event.target.closest('[data-product-id]');
  if (!button) return;
  const { error } = await supabaseClient.from('marketplace_products')
    .update({ status: button.dataset.nextStatus }).eq('id', button.dataset.productId);
  if (error) {
    toast('Could not update listing');
    return;
  }
  await loadFounderControls();
  await loadSharedProducts();
  toast('Listing status updated');
});

document.querySelector('#accountBtn').addEventListener('click', () => {
  updateAccountView();
  document.querySelector('#accountModal').showModal();
});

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
    const product = products.find(item => String(item.id) === id);
    if (product?.sellerId && Number(product.stock) <= 0) {
      toast('This seller is out of stock');
      return;
    }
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

function updateOrderSubmitState() {
  const form = document.querySelector('#checkoutForm');
  const consent = document.querySelector('#orderConsent');
  form.querySelector('button[type="submit"]').disabled =
    !form.checkValidity() || !cartQuantity() || (supabaseClient && !consent.checked);
}

document.querySelector('#checkoutBtn').addEventListener('click', event => {
  event.preventDefault();
  if (!cartQuantity()) {
    toast('Add a product before checkout');
    return;
  }
  if (supabaseClient && !currentUser) {
    document.querySelector('#cartModal').close();
    document.querySelector('#accountModal').showModal();
    toast('Sign in before creating a shared order');
    return;
  }
  document.querySelector('#cartModal').close();
  document.querySelector('#checkoutForm').reset();
  document.querySelector('#deliveryArea').value = document.querySelector('#areaSelect').value === 'Choose an area' ? '' : document.querySelector('#areaSelect').value;
  updateCheckoutSummary();
  updateOrderSubmitState();
  document.querySelector('#checkoutModal').showModal();
});

document.querySelectorAll('input[name="delivery"]').forEach(input => input.addEventListener('change', updateCheckoutSummary));
document.querySelector('#deliveryArea').addEventListener('change', updateCheckoutSummary);
document.querySelector('#checkoutForm').addEventListener('input', updateOrderSubmitState);
document.querySelector('#checkoutForm').addEventListener('change', updateOrderSubmitState);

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
  const orders = [...cloudOrders, ...readOrders()].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  target.innerHTML = orders.length ? orders.map(order => `<article class="order-card"><div><strong>${escapeHtml(order.reference)}</strong><span>${escapeHtml(new Date(order.createdAt).toLocaleString())}</span></div><p>${(Array.isArray(order.items) ? order.items : []).map(item => `${escapeHtml(item.name)} × ${Number(item.quantity) || 0}`).join(', ')}</p><div class="order-meta"><span>${order.delivery === 'courier' ? `NADIE courier · ${escapeHtml(order.area)}` : 'Seller delivery'}</span><strong>${money(order.total)}${order.delivery === 'seller' ? ' + delivery' : ''}</strong></div><small>${cloudOrders.includes(order) ? '' : 'DEMO · '}${escapeHtml(order.status)}</small></article>`).join('') : '<div class="cart-empty">No orders yet. Completed orders will appear here.</div>';
}

document.querySelector('#checkoutForm').addEventListener('submit', async event => {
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
  const checkoutEntries = cartEntries();
  if (supabaseClient) {
    if (!currentUser) {
      document.querySelector('#checkoutModal').close();
      document.querySelector('#accountModal').showModal();
      toast('Sign in before creating a shared order');
      return;
    }
    if (!document.querySelector('#orderConsent').checked) {
      toast('Please agree to share delivery details for this order');
      return;
    }
    if (checkoutEntries.some(({ product }) => !product.sellerId)) {
      toast('Sample products are previews. Add a shared seller listing to place an order.');
      return;
    }
    const { data, error } = await supabaseClient.rpc('place_marketplace_order', {
      p_customer_name: document.querySelector('#customerName').value.trim(),
      p_customer_phone: document.querySelector('#customerPhone').value.trim(),
      p_delivery_area: area,
      p_delivery_address: document.querySelector('#deliveryAddress').value.trim(),
      p_delivery_method: delivery,
      p_items: checkoutEntries.map(({ product, quantity }) => ({ product_id: product.id, quantity }))
    });
    if (error) {
      toast(error.message || 'Could not create order. Check the shared marketplace setup.');
      return;
    }
    const sharedOrder = {
      reference: data.reference,
      createdAt: data.created_at,
      items: checkoutEntries.map(({ product, quantity }) => ({ name: product.name, quantity, unitPrice: product.price })),
      area,
      delivery,
      total: Number(data.total_tzs),
      status: 'AWAITING PAYMENT · NOT PAID'
    };
    cloudOrders = [sharedOrder, ...cloudOrders];
    cart = {};
    updateCart();
    document.querySelector('#checkoutModal').close();
    document.querySelector('#confirmationDetails').textContent = `Order request saved as unpaid. Estimated total ${money(sharedOrder.total)}. ${delivery === 'courier' ? `Courier fee estimate: ${money(Number(data.delivery_fee_tzs))} for ${area}.` : 'Seller delivery cost will be confirmed separately.'} No payment was taken.`;
    document.querySelector('#confirmationReference').textContent = sharedOrder.reference;
    document.querySelector('#confirmationModal').showModal();
    await loadCloudOrders();
    return;
  }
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
  const html = sellerListings.length ? sellerListings.map(item => `<div class="studio-listing" data-listing-row="${escapeHtml(item.id)}"><div class="studio-listing-thumb"><img src="${imageUrl(item.image)}" alt=""></div><div class="studio-listing-name"><strong>${escapeHtml(item.name)}</strong><small>${escapeHtml(item.shop)} · ${money(item.price)}</small></div><span class="studio-listing-status">${Number(item.stock) === 0 ? 'Out of stock' : 'Active'}</span><span class="studio-listing-stock">${Number(item.stock) || 0} in stock</span><button class="text-button" data-remove-listing="${escapeHtml(item.id)}" type="button">Remove</button></div>`).join('') : '<div class="cart-empty">No listings yet. Add your first product to get started.</div>';
  const recent = document.querySelector('#sellerListings');
  const all = document.querySelector('#sellerListingsAll');
  if (recent) recent.innerHTML = html;
  if (all) all.innerHTML = html;
  document.querySelector('#studioListingCount').textContent = sellerListings.length;
  document.querySelector('#studioProductMetric').textContent = sellerListings.length;
  document.querySelector('#studioLowStockMetric').textContent = sellerListings.filter(item => Number(item.stock) <= 3).length;
  document.querySelector('#studioOrderMetric').textContent = readOrders().length;
}

function openStudioTab(tabName) {
  document.querySelectorAll('[data-studio-tab]').forEach(button => {
    if (button.classList.contains('studio-nav-item')) button.classList.toggle('active', button.dataset.studioTab === tabName);
  });
  document.querySelectorAll('[data-studio-panel]').forEach(panel => panel.classList.toggle('active', panel.dataset.studioPanel === tabName));
  if (tabName === 'publish') document.querySelector('#studioTitle').textContent = 'Add a product';
  else if (tabName === 'listings') document.querySelector('#studioTitle').textContent = 'Your listings';
  else if (tabName === 'orders') document.querySelector('#studioTitle').textContent = 'Orders';
  else if (tabName === 'insights') document.querySelector('#studioTitle').textContent = 'Store insights';
  else document.querySelector('#studioTitle').textContent = 'Good morning';
}

document.querySelectorAll('[data-studio-tab]').forEach(button => {
  button.addEventListener('click', () => openStudioTab(button.dataset.studioTab));
});

function updateListingPreview() {
  const name = document.querySelector('#listingName').value.trim();
  const category = document.querySelector('#listingCategory').value;
  const price = Number(document.querySelector('#listingPrice').value);
  const stock = Number(document.querySelector('#listingStock').value);
  document.querySelector('#listingPreviewName').textContent = name || 'Your product name';
  document.querySelector('#listingPreviewCategory').textContent = category || 'Category';
  document.querySelector('#listingPreviewPrice').textContent = price ? money(price) : 'TZS 0';
  document.querySelector('#listingPreviewStock').textContent = `${Number.isFinite(stock) ? stock : 0} in stock`;
  document.querySelector('#listingPreviewImage').textContent = category === 'Electronics' ? '▰' : category === 'Fashion' ? '♙' : '⌂';
}

['listingName', 'listingCategory', 'listingPrice', 'listingStock'].forEach(id => {
  document.querySelector(`#${id}`).addEventListener('input', updateListingPreview);
  document.querySelector(`#${id}`).addEventListener('change', updateListingPreview);
});

document.querySelector('#sellerBtn').addEventListener('click', () => {
  if (supabaseClient && !currentUser) {
    document.querySelector('#accountModal').showModal();
    toast('Sign in to create a shared seller listing');
    return;
  }
  const sellerNotice = document.querySelector('#sellerNotice');
  sellerNotice.querySelector('strong').textContent = supabaseClient ? 'SHARED MARKETPLACE' : 'LOCAL PREVIEW';
  sellerNotice.querySelector('span').textContent = supabaseClient
    ? 'Listings will be shared publicly and linked to your signed-in seller account.'
    : 'Listings are saved only in this browser. No shared account or seller database is connected yet.';
  renderSellerListings();
  openStudioTab('overview');
  document.querySelector('#sellerModal').showModal();
});

const listingImageInput = document.querySelector('#listingImage');
const listingPreviewImage = document.querySelector('#listingPreviewImage');
if (listingImageInput) {
  listingImageInput.addEventListener('change', async () => {
    const file = listingImageInput.files?.[0] || null;
    selectedProductImage = null;
    selectedProductImageDataUrl = null;
    if (!file) {
      listingPreviewImage.textContent = '⌂';
      listingPreviewImage.style.backgroundImage = '';
      return;
    }
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      listingImageInput.value = '';
      toast('Choose a JPG, PNG or WebP image');
      return;
    }
    if (file.size > MAX_PRODUCT_IMAGE_BYTES) {
      listingImageInput.value = '';
      toast('Choose an image smaller than 5 MB');
      return;
    }
    try {
      selectedProductImage = file;
      selectedProductImageDataUrl = await readFileAsDataUrl(file);
      listingPreviewImage.textContent = '';
      listingPreviewImage.style.backgroundImage = `url("${selectedProductImageDataUrl}")`;
      listingPreviewImage.style.backgroundSize = 'cover';
      listingPreviewImage.style.backgroundPosition = 'center';
    } catch (error) {
      toast(error.message || 'Could not preview that image');
    }
  });
}

document.querySelector('#sellerForm').addEventListener('submit', async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const shop = document.querySelector('#sellerShop').value.trim();
  const name = document.querySelector('#listingName').value.trim();
  const category = document.querySelector('#listingCategory').value;
  const price = Number(document.querySelector('#listingPrice').value);
  const stock = Number(document.querySelector('#listingStock').value);
  if (!shop || shop.length > 60 || !name || name.length > 70 || !VALID_CATEGORIES.has(category) || !Number.isInteger(price) || price < 1000 || price > 100000000 || !Number.isInteger(stock) || stock < 0 || stock > 100000) {
    toast('Check the shop, product and price details');
    return;
  }
  if (supabaseClient) {
    if (!currentUser) {
      document.querySelector('#sellerModal').close();
      document.querySelector('#accountModal').showModal();
      toast('Sign in to create a shared seller listing');
      return;
    }
    const { error: profileError } = await supabaseClient.rpc('save_marketplace_seller_profile', { p_shop_name: shop });
    if (profileError) {
      toast('Could not save the seller profile. Check the Supabase migration.');
      return;
    }
    let imageKey = CATEGORY_IMAGES[category];
    if (selectedProductImage) {
      const extension = selectedProductImage.type === 'image/png' ? 'png' : selectedProductImage.type === 'image/webp' ? 'webp' : 'jpg';
      const objectPath = `${currentUser.id}/${Date.now()}-${crypto.randomUUID()}.${extension}`;
      const { error: uploadError } = await supabaseClient.storage.from(PRODUCT_IMAGE_BUCKET).upload(objectPath, selectedProductImage, {
        cacheControl: '3600', upsert: false, contentType: selectedProductImage.type
      });
      if (uploadError) {
        toast('Photo upload failed. Check the product-images bucket and its storage policies.');
        return;
      }
      const { data: publicImage } = supabaseClient.storage.from(PRODUCT_IMAGE_BUCKET).getPublicUrl(objectPath);
      imageKey = publicImage.publicUrl;
    }
    const { data, error } = await supabaseClient.from('marketplace_products').insert({
      seller_id: currentUser.id,
      shop_name: shop,
      name,
      category,
      price_tzs: price,
      image_key: imageKey,
      stock_quantity: stock
    }).select('id,seller_id,name,shop_name,category,price_tzs,stock_quantity,image_key,status').single();
    if (error) {
      toast('Could not publish listing. Check seller permissions and database setup.');
      return;
    }
    const listing = mapSharedProduct(data);
    sharedListings = [listing, ...sharedListings];
    sellerListings = [listing, ...sellerListings];
    products.splice(0, products.length, ...sampleProducts, ...sharedListings);
    render();
    renderSellerListings();
    form.reset();
    selectedProductImage = null; selectedProductImageDataUrl = null;
    if (listingPreviewImage) { listingPreviewImage.textContent = '⌂'; listingPreviewImage.style.backgroundImage = ''; }
    setConnectionStatus('Shared marketplace connected · listing published');
    toast('Listing shared with the marketplace');
    return;
  }
  if (selectedProductImage && selectedProductImage.size > 1200 * 1024) {
    toast('For local preview, choose an image under 1.2 MB. Shared uploads support up to 5 MB.');
    return;
  }
  const listing = {
    id: `seller-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    name,
    shop,
    category,
    price,
    stock,
    image: selectedProductImageDataUrl || CATEGORY_IMAGES[category],
    badge: 'DEMO LISTING',
    rating: '—',
    reviews: 0
  };
  sellerListings = [listing, ...sellerListings];
  products.push(listing);
  saveSellerListings();
  render();
  renderSellerListings();
  form.reset();
  selectedProductImage = null; selectedProductImageDataUrl = null;
  if (listingPreviewImage) { listingPreviewImage.textContent = '⌂'; listingPreviewImage.style.backgroundImage = ''; }
  toast('Sample listing added to the marketplace');
});

document.querySelector('#sellerListings').addEventListener('click', async event => {
  const button = event.target.closest('[data-remove-listing]');
  if (!button) return;
  const id = button.dataset.removeListing;
  if (supabaseClient) {
    const { error } = await supabaseClient.from('marketplace_products').update({ status: 'removed' }).eq('id', id);
    if (error) {
      toast('Could not remove listing. Check seller permissions.');
      return;
    }
    sharedListings = sharedListings.filter(item => String(item.id) !== String(id));
    sellerListings = sellerListings.filter(item => String(item.id) !== String(id));
    products.splice(0, products.length, ...sampleProducts, ...sharedListings);
    updateCart();
    render();
    renderSellerListings();
    toast('Shared listing removed');
    return;
  }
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

document.querySelector('#mobileCartBtn')?.addEventListener('click', () => {
  document.querySelector('#cartBtn')?.click();
});
document.querySelector('#mobileAccountBtn')?.addEventListener('click', () => {
  document.querySelector('#accountBtn')?.click();
});
document.querySelector('[data-mobile-target="top"]')?.addEventListener('click', () => {
  window.scrollTo({ top: 0, behavior: 'smooth' });
});
document.querySelector('[data-mobile-category="All"]')?.addEventListener('click', () => {
  selectedCategory = 'All';
  render();
  document.querySelector('#products')?.scrollIntoView({ behavior: 'smooth' });
});

render();
initializeSupabase();