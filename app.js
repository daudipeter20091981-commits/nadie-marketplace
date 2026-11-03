const products = [
  {id:1,name:'Air Max Pulse trainers',shop:'Kariakoo Finds',category:'Fashion',price:185000,old:220000,rating:'4.9',reviews:28,badge:'POPULAR',image:'photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=700&q=80'},
  {id:2,name:'Everyday stainless watch',shop:'Mlimani Style',category:'Fashion',price:96000,rating:'4.8',reviews:16,badge:'LOCAL PICK',image:'photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=700&q=80'},
  {id:3,name:'Stoneware coffee set',shop:'Nyumbani Home',category:'Home & living',price:68000,old:82000,rating:'5.0',reviews:12,badge:'−17%',image:'photo-1514228742587-6b1558f5c6d4?auto=format&fit=crop&w=700&q=80'},
  {id:4,name:'Wireless headphones',shop:'Tech Corner TZ',category:'Electronics',price:125000,rating:'4.7',reviews:34,badge:'BESTSELLER',image:'photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=700&q=80'},
  {id:5,name:'Handwoven market tote',shop:'Maua Crafts',category:'Fashion',price:42000,rating:'4.9',reviews:19,badge:'HANDMADE',image:'photo-1590874103328-eac38a683ce7?auto=format&fit=crop&w=700&q=80'},
  {id:6,name:'Ceramic table lamp',shop:'Nyumbani Home',category:'Home & living',price:89000,rating:'4.8',reviews:9,badge:'NEW',image:'photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=700&q=80'},
  {id:7,name:'Daily skincare set',shop:'Glow House Dar',category:'Beauty',price:74000,old:89000,rating:'4.9',reviews:22,badge:'−17%',image:'photo-1608248543803-ba4f8c70ae0b?auto=format&fit=crop&w=700&q=80'},
  {id:8,name:'The thoughtful living journal',shop:'Paper & Pages',category:'Books & hobbies',price:32000,rating:'4.6',reviews:7,badge:'LOCAL PICK',image:'photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=700&q=80'}
];
let selectedCategory='All';let query='';let cart={};let favorites=new Set();
const grid=document.querySelector('#productGrid'),empty=document.querySelector('#emptyState'),count=document.querySelector('#cartCount');
const money=n=>'TZS '+Number(n).toLocaleString('en-US');
const imageUrl=id=>`https://images.unsplash.com/${id}`;
function render(){
 const filtered=products.filter(p=>(selectedCategory==='All'||p.category===selectedCategory)&&`${p.name} ${p.shop} ${p.category}`.toLowerCase().includes(query.toLowerCase()));
 grid.innerHTML=filtered.map(p=>`<article class="product-card"><div class="product-image"><img src="${imageUrl(p.image)}" alt="${p.name}" loading="lazy"><span class="product-badge">${p.badge}</span><button class="heart-button ${favorites.has(p.id)?'liked':''}" data-fav="${p.id}" aria-label="${favorites.has(p.id)?'Remove from':'Add to'} favourites">${favorites.has(p.id)?'♥':'♡'}</button></div><div class="product-info"><div class="seller-name">${p.shop}<span class="verified">✓</span></div><h3 class="product-name">${p.name}</h3><div class="product-rating"><b>★ ${p.rating}</b> &nbsp;(${p.reviews} reviews)</div><div class="price-row"><div><span class="price">${money(p.price)}</span>${p.old?`<span class="old-price">${money(p.old)}</span>`:''}</div><button class="add-button" data-add="${p.id}" aria-label="Add ${p.name} to cart">+</button></div></div></article>`).join('');
 empty.hidden=filtered.length>0;grid.hidden=filtered.length===0;
 document.querySelectorAll('[data-category]').forEach(b=>b.classList.toggle('selected',b.dataset.category===selectedCategory));
}
function cartQuantity(){return Object.values(cart).reduce((a,b)=>a+b,0)}
function updateCart(){count.textContent=cartQuantity();count.setAttribute('aria-label',`${cartQuantity()} items in cart`)}
let toastTimer;function toast(message){const t=document.querySelector('#toast');t.textContent=message;t.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('show'),2300)}
document.querySelectorAll('[data-category]').forEach(b=>b.addEventListener('click',()=>{selectedCategory=b.dataset.category;document.querySelectorAll('.nav-category').forEach(x=>x.classList.toggle('active',x.dataset.category===selectedCategory));render()}));
document.querySelector('#search').addEventListener('input',e=>{query=e.target.value;render()});
grid.addEventListener('click',e=>{const add=e.target.closest('[data-add]');const fav=e.target.closest('[data-fav]');if(add){const id=Number(add.dataset.add);cart[id]=(cart[id]||0)+1;updateCart();toast('Added to your NADIE cart')}if(fav){const id=Number(fav.dataset.fav);favorites.has(id)?favorites.delete(id):favorites.add(id);render()}});
document.querySelector('#clearFilters').addEventListener('click',()=>{selectedCategory='All';query='';document.querySelector('#search').value='';render()});
document.querySelector('#loadMore').addEventListener('click',()=>toast('You’re viewing all available products'));
document.querySelector('#sortBtn').addEventListener('click',()=>toast('Featured products are shown first'));
document.querySelector('#locationBtn').addEventListener('click',()=>document.querySelector('#deliveryModal').showModal());
document.querySelector('#saveArea').addEventListener('click',e=>{e.preventDefault();const area=document.querySelector('#areaSelect').value;if(area==='Choose an area'){toast('Choose an area to continue');return}document.querySelector('.location-button strong').textContent=area+', Dar';document.querySelector('#deliveryModal').close();toast('Delivery area updated')});
document.querySelector('#cartBtn').addEventListener('click',()=>{renderCart();document.querySelector('#cartModal').showModal()});
function renderCart(){const target=document.querySelector('#cartItems');const entries=Object.entries(cart).filter(([,q])=>q>0);if(!entries.length){target.innerHTML='<div class="cart-empty">Your cart is empty. Add something you love.</div>';document.querySelector('#cartSubtotal').textContent=money(0);return}target.innerHTML=entries.map(([id,qty])=>{const p=products.find(x=>x.id===Number(id));return `<div class="cart-item"><img src="${imageUrl(p.image)}" alt=""><div class="cart-item-main"><strong>${p.name}</strong><small>${money(p.price)} each</small></div><div class="qty-controls"><button data-qty="${id}" data-delta="-1" aria-label="Remove one">−</button><span>${qty}</span><button data-qty="${id}" data-delta="1" aria-label="Add one">+</button></div></div>`}).join('');const subtotal=entries.reduce((sum,[id,qty])=>sum+products.find(p=>p.id===Number(id)).price*qty,0);document.querySelector('#cartSubtotal').textContent=money(subtotal)}
document.querySelector('#cartItems').addEventListener('click',e=>{const b=e.target.closest('[data-qty]');if(!b)return;const id=b.dataset.qty;cart[id]=Math.max(0,(cart[id]||0)+Number(b.dataset.delta));if(!cart[id])delete cart[id];updateCart();renderCart()});
document.querySelector('#checkoutBtn').addEventListener('click',e=>{e.preventDefault();if(!cartQuantity()){toast('Add a product before checkout');return}const method=document.querySelector('input[name="delivery"]:checked').value;document.querySelector('#cartModal').close();toast(method==='seller'?'Seller delivery selected. Checkout setup is next.':'NADIE courier selected. Checkout setup is next.')});
document.querySelector('#sellerBtn').addEventListener('click',()=>toast('Seller registration is coming next'));
document.addEventListener('keydown',e=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();document.querySelector('#search').focus()}});
render();
