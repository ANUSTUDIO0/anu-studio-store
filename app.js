const app = document.getElementById('app');
const footer = document.getElementById('footer');
const money = (n) => `Rs. ${Number(n || 0).toLocaleString('en-PK')}`;
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let products = [];
let site = {};
let social = {};
let cart = JSON.parse(localStorage.getItem('anu_cart') || '[]');
let slideTimer = null;

function toast(msg) { const t = document.getElementById('toast'); t.textContent = msg; t.className = 'toast show'; setTimeout(() => t.className = 'toast', 2600); }
function saveCart() { localStorage.setItem('anu_cart', JSON.stringify(cart)); document.getElementById('cartCount').textContent = cart.reduce((a, i) => a + i.quantity, 0); }
async function api(path, options = {}) { const res = await fetch(path, { headers: { 'content-type': 'application/json', ...(options.headers || {}) }, ...options }); const data = await res.json().catch(() => ({})); if (!res.ok) throw new Error(data.error || 'Request failed'); return data; }
function productImages(p) { const list = String(p.image_url || '').split(',').map((x) => x.trim()).filter(Boolean); return list.length ? list : ['/assets/hero-luxury.jpg']; }
function productImage(p) { return productImages(p)[0]; }
function paymentLabel(method) { if (method === 'js_zindigi') return 'JS Bank Zindigi App (Advance Payment)'; if (method === 'cod') return 'Cash on Delivery'; return 'Not recorded'; }
function paymentFromNote(note) { const text = String(note || ''); if (/JS Bank Zindigi/i.test(text)) return 'js_zindigi'; if (/Cash on Delivery/i.test(text)) return 'cod'; return ''; }
function customerNote(note) { return String(note || '').replace(/^Payment method:.*(?:\n|$)/i, '').replace(/^(Customer note|Transaction receipt\/reference):\s*/i, '').trim(); }
function paymentInstruction(method) { return method === 'js_zindigi' ? 'Advance payment via JS Bank Zindigi app. Account Title: WALEEDSYED. IBAN: PK63 JSBL 9999 9033 9373 7306. Your transaction receipt/reference is saved with this order.' : 'Pay cash when your order arrives.'; }
function productCard(p) { return `<article class="card"><img src="${esc(productImage(p))}" alt="${esc(p.image_alt || p.name)}"><h3>${esc(p.name)}</h3><p class="muted">${esc(p.category)}</p><p class="price">${money(p.price_pkr)} ${p.compare_at_pkr ? `<s class="muted">${money(p.compare_at_pkr)}</s>` : ''}</p><a class="btn" href="#/product/${encodeURIComponent(p.id)}">View Product</a></article>`; }
function renderFooter() { footer.innerHTML = `<p>ANU STUDIO — Your Style. Your Story.</p><p>${social.instagram_url ? `<a href="${esc(social.instagram_url)}">Instagram</a>` : ''} ${social.facebook_url ? `<a href="${esc(social.facebook_url)}">Facebook</a>` : ''} ${social.whatsapp_url ? `<a href="${esc(social.whatsapp_url)}">WhatsApp</a>` : ''} ${social.email ? `<a href="mailto:${esc(social.email)}">Email</a>` : ''}</p>`; }
function home() {
  const hero = site.hero || {};
  const slides = hero.slides?.length ? hero.slides : [{ image_url: '/assets/hero-couple.jpg', alt: 'ANU STUDIO couple' }, { image_url: '/assets/hero-luxury.jpg', alt: 'ANU STUDIO luxury' }, { image_url: '/assets/hero-couple.jpg', alt: 'ANU STUDIO fashion' }];
  app.innerHTML = `<section class="hero">${slides.map((s, i) => `<div class="slide ${i === 0 ? 'active' : ''}"><img src="${esc(s.image_url || '/assets/hero-couple.jpg')}" alt="${esc(s.alt || 'ANU STUDIO')}"></div>`).join('')}<div class="hero-copy"><h1>${esc(hero.title || 'ANU STUDIO')}</h1><p>${esc(hero.tagline || 'Your Style. Your Story.')}</p><p>${esc(hero.line || 'Fashion • Bags • Jewelry • Lifestyle')}</p><a class="btn" href="#/shop">SHOP COLLECTION</a></div><div class="dots">${slides.map((_, i) => `<button data-slide="${i}" class="${i === 0 ? 'active' : ''}" aria-label="Slide ${i + 1}"></button>`).join('')}</div></section>
  <section class="section"><h2>New Arrivals</h2><div class="grid">${products.filter((p) => p.is_new).map(productCard).join('') || products.slice(0, 4).map(productCard).join('')}</div></section>
  <section class="section"><h2>Best Sellers</h2><div class="grid">${products.filter((p) => p.is_best_seller).map(productCard).join('')}</div></section>`;
  let idx = 0; const slideEls = [...document.querySelectorAll('.slide')]; const dots = [...document.querySelectorAll('[data-slide]')];
  const show = (n) => { idx = n; slideEls.forEach((el, i) => el.classList.toggle('active', i === idx)); dots.forEach((el, i) => el.classList.toggle('active', i === idx)); };
  dots.forEach((d) => d.addEventListener('click', () => show(Number(d.dataset.slide))));
  clearInterval(slideTimer); slideTimer = setInterval(() => show((idx + 1) % slideEls.length), 5000);
}
function shop(category = '') {
  const list = category ? products.filter((p) => p.category === category) : products;
  app.innerHTML = `<h1>Shop ${category ? esc(category) : ''}</h1><div class="filters">${['', 'handbags', 'jewelry', 'hoodies', 'totes'].map((c) => `<a class="chip ${c === category ? 'active' : ''}" href="#/shop${c ? '/' + c : ''}">${c || 'All'}</a>`).join('')}</div><div class="grid">${list.map(productCard).join('') || '<p>No products yet.</p>'}</div>`;
}
function productPage(id) {
  const p = products.find((x) => x.id === id); if (!p) { app.innerHTML = '<p>Product not found.</p>'; return; }
  app.innerHTML = `<div class="two"><div><img id="mainProductImg" class="product-img" src="${esc(productImage(p))}" alt="${esc(p.image_alt || p.name)}"><div class="thumbs">${productImages(p).map((src, i) => `<button type="button" class="thumb ${i === 0 ? 'active' : ''}" data-thumb="${esc(src)}"><img src="${esc(src)}" alt=""></button>`).join('')}</div></div><section><h1>${esc(p.name)}</h1><p>${esc(p.description)}</p><p class="price">${money(p.price_pkr)}</p><ul>${(p.details || []).map((d) => `<li>${esc(d)}</li>`).join('')}</ul><label>Colour</label><select id="color">${(p.colors || ['']).map((c) => `<option>${esc(c)}</option>`).join('')}</select><label>Size</label><select id="size">${(p.sizes?.length ? p.sizes : ['']).map((s) => `<option>${esc(s)}</option>`).join('')}</select><label>Quantity</label><input id="qty" type="number" min="1" value="1"><button class="btn" id="add">Add to Bag</button></section></div>`;
  document.querySelectorAll('[data-thumb]').forEach((b) => b.onclick = () => { document.getElementById('mainProductImg').src = b.dataset.thumb; document.querySelectorAll('[data-thumb]').forEach((x) => x.classList.toggle('active', x === b)); });
  document.getElementById('add').onclick = () => { const qty = Math.max(1, Number(document.getElementById('qty').value || 1)); cart.push({ product_id: p.id, name: p.name, color: document.getElementById('color').value, size: document.getElementById('size').value, quantity: qty, unit_price_pkr: p.price_pkr }); saveCart(); toast('Added to bag'); };
}
function cartPage() {
  const subtotal = cart.reduce((a, i) => a + i.unit_price_pkr * i.quantity, 0);
  app.innerHTML = `<h1>Checkout</h1>${cart.length ? `<div class="two"><section>${cart.map((i) => `<div class="card"><b>${esc(i.name)}</b><p>${esc(i.color)} ${esc(i.size)} × ${i.quantity}</p><p class="price">${money(i.unit_price_pkr * i.quantity)}</p></div>`).join('')}</section><form id="checkout"><label>Name</label><input name="name" required><label>Phone</label><input name="phone" required><label>City</label><input name="city" required><label>Address</label><textarea name="address" required></textarea><label>Payment Method</label><select name="payment_method" required><option value="cod">Cash on Delivery</option><option value="js_zindigi">JS Bank Zindigi App — Advance Payment</option></select><div id="zindigiDetails" class="card"><p><b>JS Bank Zindigi Advance Payment</b></p><label>Account Title</label><input value="WALEEDSYED" readonly><label>IBAN</label><input id="zindigiIban" value="PK63 JSBL 9999 9033 9373 7306" readonly><button class="btn secondary" type="button" id="copyIban">Copy IBAN</button><p class="muted">Pay the exact total, then paste the transaction receipt/reference in the note below.</p></div><p class="muted">Cash on Delivery: pay when your order arrives.</p><label id="noteLabel">Note</label><textarea name="note" placeholder="Optional note"></textarea><label>Voucher</label><input name="voucher" placeholder="No active voucher yet"><p>Subtotal: ${money(subtotal)}</p><p>Standard delivery: ${money(250)}</p><p class="price">Total before voucher: ${money(subtotal + 250)}</p><button class="btn">Place Order</button></form></div>` : '<p>Your bag is empty.</p>'}`;
  const form = document.getElementById('checkout'); if (!form) return;
  const paymentSelect = form.payment_method;
  const syncPayment = () => { const isZindigi = paymentSelect.value === 'js_zindigi'; document.getElementById('zindigiDetails').style.display = isZindigi ? '' : 'none'; form.note.required = isZindigi; document.getElementById('noteLabel').textContent = isZindigi ? 'Transaction receipt/reference (required)' : 'Note'; form.note.placeholder = isZindigi ? 'Paste transaction receipt/reference here' : 'Optional note'; };
  paymentSelect.onchange = syncPayment;
  document.getElementById('copyIban').onclick = async () => { const iban = 'PK63JSBL9999903393737306'; try { await navigator.clipboard.writeText(iban); toast('IBAN copied'); } catch { const input = document.getElementById('zindigiIban'); input.select(); document.execCommand('copy'); toast('IBAN copied'); } };
  syncPayment();
  form.onsubmit = async (e) => { e.preventDefault(); const f = new FormData(form); if (f.get('payment_method') === 'js_zindigi' && !String(f.get('note') || '').trim()) { toast('Paste transaction receipt/reference for Zindigi advance payment'); form.note.focus(); return; } try { const data = await api('/api/orders', { method: 'POST', body: JSON.stringify({ customer: { name: f.get('name'), phone: f.get('phone'), city: f.get('city'), address: f.get('address'), note: f.get('note') }, payment_method: f.get('payment_method'), voucher: f.get('voucher'), items: cart }) }); localStorage.setItem('anu_last_order', JSON.stringify({ order_id: data.order_id, phone: f.get('phone') })); cart = []; saveCart(); app.innerHTML = `<h1>Order placed</h1><p>Order ID: <b>${esc(data.order_id)}</b></p><p>Total: ${money(data.total_pkr)}</p><p>Payment: <b>${esc(data.payment_label || paymentLabel(f.get('payment_method')))}</b></p><p>${esc(paymentInstruction(data.payment_method || f.get('payment_method')))}</p><a class="btn" href="#/orders">Track My Order</a>`; } catch (err) { toast(err.message); } };
}
function ordersPage() {
  const last = JSON.parse(localStorage.getItem('anu_last_order') || '{}');
  app.innerHTML = `<h1>My Orders</h1><form id="track"><label>Order ID</label><input name="order_id" value="${esc(last.order_id || '')}" required><label>Phone</label><input name="phone" value="${esc(last.phone || '')}" required><button class="btn">Track</button></form><div id="result"></div>`;
  document.getElementById('track').onsubmit = async (e) => { e.preventDefault(); const f = new FormData(e.target); try { const data = await api(`/api/orders?order_id=${encodeURIComponent(f.get('order_id'))}&phone=${encodeURIComponent(f.get('phone'))}`); document.getElementById('result').innerHTML = `<div class="card"><h3>${esc(data.order.id)}</h3><p>Status: <b>${esc(data.order.status)}</b></p><p>Total: ${money(data.order.total_pkr)}</p><p>Payment: <b>${esc(data.order.payment_label || paymentLabel(paymentFromNote(data.order.note)))}</b></p>${data.items.map((i) => `<p>${esc(i.product_name)} × ${i.quantity}</p>`).join('')}${['New','Confirmed'].includes(data.order.status) ? '<button class="btn secondary" id="cancel">Cancel Order</button>' : ''}</div>`; const cancel = document.getElementById('cancel'); if (cancel) cancel.onclick = async () => { await api('/api/orders', { method: 'POST', body: JSON.stringify({ action: 'cancel', order_id: f.get('order_id'), phone: f.get('phone') }) }); toast('Order cancelled'); ordersPage(); }; } catch (err) { toast(err.message); } };
}
let cachedSupabaseClient = null;
async function supabaseClient() { if (cachedSupabaseClient) return cachedSupabaseClient; let c = window.ANU_CONFIG || {}; if ((!c.SUPABASE_URL || !c.SUPABASE_ANON_KEY)) { try { c = await api('/api/public-config'); window.ANU_CONFIG = c; } catch { return null; } } if (!c.SUPABASE_URL || !c.SUPABASE_ANON_KEY || !window.supabase) return null; cachedSupabaseClient = window.supabase.createClient(c.SUPABASE_URL, c.SUPABASE_ANON_KEY); return cachedSupabaseClient; }
async function adminPage() {
  const sb = await supabaseClient();
  if (!sb) { app.innerHTML = '<h1>Admin</h1><p>Set SUPABASE_URL and SUPABASE_ANON_KEY in public/config.js after Supabase setup.</p>'; return; }
  const { data: sessionData } = await sb.auth.getSession();
  if (!sessionData.session) {
    app.innerHTML = `<h1>Owner Admin</h1><form id="login"><label>Email</label><input name="email" type="email" required><label>Password</label><input name="password" type="password" required><button class="btn">Sign In</button></form>`;
    document.getElementById('login').onsubmit = async (e) => { e.preventDefault(); const f = new FormData(e.target); const { error } = await sb.auth.signInWithPassword({ email: f.get('email'), password: f.get('password') }); if (error) toast(error.message); else adminPage(); };
    return;
  }
  const token = sessionData.session.access_token;
  const headers = { authorization: `Bearer ${token}` };
  const [pdata, odata] = await Promise.all([api('/api/admin-products', { headers }), api('/api/admin-orders', { headers })]);
  app.innerHTML = `<h1>Admin Dashboard</h1><button class="btn secondary" id="logout">Sign Out</button><h2>Products</h2><div class="grid">${pdata.products.map((p) => `<div class="card"><b>${esc(p.name)}</b><p>${money(p.price_pkr)} · Qty ${p.quantity ?? 'untracked'} · ${p.active ? 'Active' : 'Inactive'}</p><p><button class="btn secondary" data-edit-product="${esc(p.id)}">Edit</button> <button class="btn" data-delete-product="${esc(p.id)}">Delete</button></p></div>`).join('')}</div><h2>Add / Edit Product</h2><form id="productForm"><label>ID</label><input name="id" required><label>Name</label><input name="name" required><label>Category</label><select name="category"><option>handbags</option><option>jewelry</option><option>hoodies</option><option>totes</option></select><label>Price PKR</label><input name="price_pkr" type="number" required><label>Product Picture 1</label><input type="file" name="file1" accept="image/*"><input name="image1" placeholder="Picture 1 link (auto after upload)"><label>Product Picture 2</label><input type="file" name="file2" accept="image/*"><input name="image2" placeholder="Picture 2 link (auto after upload)"><label>Product Picture 3 (optional)</label><input type="file" name="file3" accept="image/*"><input name="image3" placeholder="Picture 3 link (auto after upload)"><label>Quantity (blank = untracked)</label><input name="quantity" type="number"><label>Description</label><textarea name="description"></textarea><button class="btn">Save Product</button></form><h2>Orders</h2>${odata.orders.map((o) => `<div class="card"><b>${esc(o.id)}</b><p>${esc(o.customer_name)} · ${esc(o.phone)} · ${money(o.total_pkr)}</p><p>Payment: <b>${esc(o.payment_label || paymentLabel(paymentFromNote(o.note)))}</b></p><p>${esc(o.city)} · ${esc(o.address)}</p>${customerNote(o.note) ? `<p>${paymentFromNote(o.note) === 'js_zindigi' ? 'Receipt/Reference' : 'Note'}: ${esc(customerNote(o.note))}</p>` : ''}<select data-order="${esc(o.id)}">${['New','Confirmed','Shipped','Delivered','Cancelled'].map((s) => `<option ${s === o.status ? 'selected' : ''}>${s}</option>`).join('')}</select></div>`).join('') || '<p>No orders.</p>'}`;
  document.getElementById('logout').onclick = async () => { await sb.auth.signOut(); adminPage(); };
  document.getElementById('productForm').onsubmit = async (e) => { e.preventDefault(); const form = e.target; const f = Object.fromEntries(new FormData(form));
    for (const n of [1, 2, 3]) { const file = form['file' + n].files[0]; if (file) { const dataBase64 = await new Promise((resolve) => { const r = new FileReader(); r.onload = () => resolve(String(r.result).split(',')[1]); r.readAsDataURL(file); }); const up = await api('/api/admin-upload', { method: 'POST', headers, body: JSON.stringify({ dataBase64, contentType: file.type }) }); f['image' + n] = up.url; } }
    f.image_url = [f.image1, f.image2, f.image3].map((x) => String(x || '').trim()).filter(Boolean).join(','); delete f.image1; delete f.image2; delete f.image3; delete f.file1; delete f.file2; delete f.file3; await api('/api/admin-products', { method: 'POST', headers, body: JSON.stringify(f) }); toast('Product saved'); adminPage(); };
  document.querySelectorAll('[data-edit-product]').forEach((btn) => btn.onclick = () => { const p = pdata.products.find((x) => x.id === btn.dataset.editProduct); if (!p) return; const f = document.getElementById('productForm'); f.id.value = p.id; f.name.value = p.name; f.category.value = p.category; f.price_pkr.value = p.price_pkr; const imgs = String(p.image_url || '').split(',').map((x) => x.trim()); f.image1.value = imgs[0] || ''; f.image2.value = imgs[1] || ''; f.image3.value = imgs[2] || ''; f.quantity.value = p.quantity ?? ''; f.description.value = p.description || ''; f.scrollIntoView({ behavior: 'smooth' }); });
  document.querySelectorAll('[data-delete-product]').forEach((btn) => btn.onclick = async () => { const p = pdata.products.find((x) => x.id === btn.dataset.deleteProduct); if (!confirm(`Delete ${p?.name || 'this product'}?`)) return; try { await api(`/api/admin-products?id=${encodeURIComponent(btn.dataset.deleteProduct)}`, { method: 'DELETE', headers }); toast('Product deleted'); adminPage(); } catch (err) { toast(err.message); } });
  document.querySelectorAll('[data-order]').forEach((sel) => sel.onchange = async () => { await api('/api/admin-orders', { method: 'POST', headers, body: JSON.stringify({ order_id: sel.dataset.order, status: sel.value }) }); toast('Order updated'); });
}
async function route() {
  clearInterval(slideTimer);
  const hash = location.hash || '#/';
  if (hash.startsWith('#/product/')) return productPage(decodeURIComponent(hash.split('/')[2]));
  if (hash.startsWith('#/shop/')) return shop(hash.split('/')[2]);
  if (hash === '#/shop') return shop('');
  if (hash === '#/cart' || hash === '#/checkout') return cartPage();
  if (hash === '#/orders') return ordersPage();
  if (hash === '#/admin') return adminPage();
  return home();
}
document.getElementById('cartBtn').onclick = () => { location.hash = '#/cart'; };
const menuBtn = document.getElementById('menuBtn'); const categoryMenu = document.getElementById('categoryMenu');
menuBtn.onclick = (e) => { e.stopPropagation(); const open = categoryMenu.classList.toggle('open'); menuBtn.setAttribute('aria-expanded', open); };
categoryMenu.querySelectorAll('a').forEach((a) => a.onclick = () => { categoryMenu.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); });
document.addEventListener('click', (e) => { if (!categoryMenu.contains(e.target)) { categoryMenu.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); } });
window.addEventListener('hashchange', route);
(async () => { saveCart(); try { const [p, c] = await Promise.all([api('/api/products'), api('/api/content')]); products = p.products || []; site = c.site || {}; social = c.social || {}; } catch { products = []; } renderFooter(); route(); })();
