/* ─────────────────────────────────────────────
   Maison LS — Script
───────────────────────────────────────────── */

'use strict';

// ── Menu data ──────────────────────────────────
const MENU = [
  { id: 1, name: 'Croissant au Beurre',    desc: 'Flaky, buttery, 72-hour dough.',           price: 3.50,  unit: 'per piece' },
  { id: 2, name: 'Pain au Chocolat',        desc: 'Dark chocolate, crisp golden shell.',      price: 3.80,  unit: 'per piece' },
  { id: 3, name: 'Tarte au Citron',         desc: 'Silky lemon curd, meringue crown.',        price: 5.50,  unit: 'per slice' },
  { id: 4, name: 'Financiers',              desc: 'Brown butter, almond, fleur de sel.',      price: 8.00,  unit: 'box of 6' },
  { id: 5, name: 'Sablés Floraux',          desc: 'Hand-pressed floral shortbread.',          price: 14.00, unit: 'box of 12' },
  { id: 6, name: 'Brioche Tressée',         desc: 'Cloud-soft, orange blossom scented.',      price: 12.00, unit: 'whole loaf' },
  { id: 7, name: 'Entremet Pêche & Rose',   desc: 'Peach mousse, rose jelly, dacquoise.',     price: 24.00, unit: '6 servings' },
  { id: 8, name: 'Cake Marbré',             desc: 'Vanilla & chocolate swirl, very moist.',   price: 18.00, unit: 'whole cake' },
];

// ── State ──────────────────────────────────────
const cart = {}; // { id: quantity }

// ── DOM refs ───────────────────────────────────
const menuGrid       = document.getElementById('menuGrid');
const cartBtn        = document.getElementById('cartBtn');
const cartCount      = document.getElementById('cartCount');
const cartDrawer     = document.getElementById('cartDrawer');
const cartOverlay    = document.getElementById('cartOverlay');
const cartClose      = document.getElementById('cartClose');
const cartBody       = document.getElementById('cartBody');
const cartFoot       = document.getElementById('cartFoot');
const cartTotal      = document.getElementById('cartTotal');
const cartCheckout   = document.getElementById('cartCheckout');
const orderFormWrap  = document.getElementById('orderFormWrap');
const orderSummary   = document.getElementById('orderSummary');
const orderForm      = document.getElementById('orderForm');
const contactForm    = document.getElementById('contactForm');
const toast          = document.getElementById('toast');
const nav            = document.getElementById('nav');
const navBurger      = document.getElementById('navBurger');
const navLinks       = document.getElementById('navLinks');

// ── Render menu ────────────────────────────────
function renderMenu() {
  menuGrid.innerHTML = MENU.map(item => `
    <div class="menu-card reveal" data-id="${item.id}">
      <div class="menu-card__name">${item.name}</div>
      <div class="menu-card__desc">${item.desc}</div>
      <div class="menu-card__unit">${item.unit}</div>
      <div class="menu-card__footer">
        <span class="menu-card__price">€${item.price.toFixed(2)}</span>
        <div class="qty-control" role="group" aria-label="Quantity for ${item.name}">
          <button class="qty-btn qty-minus" data-id="${item.id}" aria-label="Remove one ${item.name}">−</button>
          <span class="qty-num" id="qty-${item.id}">0</span>
          <button class="qty-btn qty-plus" data-id="${item.id}" aria-label="Add one ${item.name}">+</button>
        </div>
      </div>
    </div>
  `).join('');
  observeReveal();
}

// ── Quantity controls ──────────────────────────
menuGrid.addEventListener('click', e => {
  const plus  = e.target.closest('.qty-plus');
  const minus = e.target.closest('.qty-minus');
  if (!plus && !minus) return;

  const id   = parseInt((plus || minus).dataset.id, 10);
  const item = MENU.find(m => m.id === id);
  if (!item) return;

  if (plus)  { cart[id] = (cart[id] || 0) + 1; }
  if (minus) { cart[id] = Math.max(0, (cart[id] || 0) - 1); if (cart[id] === 0) delete cart[id]; }

  document.getElementById(`qty-${id}`).textContent = cart[id] || 0;
  updateCartUI();
  if (plus) showToast(`${item.name} added to basket`);
});

// ── Cart UI ────────────────────────────────────
function updateCartUI() {
  const totalQty   = Object.values(cart).reduce((s, q) => s + q, 0);
  const totalPrice = Object.entries(cart).reduce((s, [id, qty]) => {
    const item = MENU.find(m => m.id === parseInt(id, 10));
    return s + (item ? item.price * qty : 0);
  }, 0);

  // Nav count badge
  cartCount.textContent = totalQty;
  cartCount.classList.toggle('visible', totalQty > 0);

  // Drawer body
  if (totalQty === 0) {
    cartBody.innerHTML = '<p class="cart-empty">Your basket is empty.</p>';
    cartFoot.style.display = 'none';
  } else {
    cartBody.innerHTML = Object.entries(cart).map(([id, qty]) => {
      const item = MENU.find(m => m.id === parseInt(id, 10));
      if (!item) return '';
      return `
        <div class="cart-line">
          <div class="cart-line__info">
            <div class="cart-line__name">${item.name}</div>
            <div class="cart-line__meta">×${qty} &nbsp;·&nbsp; ${item.unit}</div>
          </div>
          <div class="cart-line__price">€${(item.price * qty).toFixed(2)}</div>
          <button class="cart-line__remove" data-id="${id}" aria-label="Remove ${item.name}">×</button>
        </div>`;
    }).join('');
    cartFoot.style.display = 'block';
    cartTotal.textContent = `€${totalPrice.toFixed(2)}`;
  }

  // Order form section
  if (totalQty > 0) {
    orderFormWrap.style.display = 'block';
    renderOrderSummary(totalPrice);
  } else {
    orderFormWrap.style.display = 'none';
  }
}

// Remove from drawer
cartBody.addEventListener('click', e => {
  const btn = e.target.closest('.cart-line__remove');
  if (!btn) return;
  const id = parseInt(btn.dataset.id, 10);
  delete cart[id];
  // Reset qty display in menu
  const qtyEl = document.getElementById(`qty-${id}`);
  if (qtyEl) qtyEl.textContent = '0';
  updateCartUI();
});

// ── Order summary ──────────────────────────────
function renderOrderSummary(totalPrice) {
  const lines = Object.entries(cart).map(([id, qty]) => {
    const item = MENU.find(m => m.id === parseInt(id, 10));
    if (!item) return '';
    return `
      <div class="order-summary-item">
        <span>${item.name} ×${qty}</span>
        <strong>€${(item.price * qty).toFixed(2)}</strong>
      </div>`;
  }).join('');
  orderSummary.innerHTML = `
    ${lines}
    <div class="order-summary-total">
      <span>Total</span>
      <strong>€${totalPrice.toFixed(2)}</strong>
    </div>`;
}

// ── Cart drawer toggle ─────────────────────────
function openCart() {
  cartDrawer.classList.add('open');
  cartOverlay.classList.add('open');
  document.body.style.overflow = 'hidden';
}
function closeCart() {
  cartDrawer.classList.remove('open');
  cartOverlay.classList.remove('open');
  document.body.style.overflow = '';
}
cartBtn.addEventListener('click', openCart);
cartClose.addEventListener('click', closeCart);
cartOverlay.addEventListener('click', closeCart);
cartCheckout.addEventListener('click', () => {
  closeCart();
  document.getElementById('order').scrollIntoView({ behavior: 'smooth' });
});

// ── Order form submit ──────────────────────────
orderForm.addEventListener('submit', e => {
  e.preventDefault();
  if (Object.keys(cart).length === 0) {
    showToast('Please select at least one item.');
    return;
  }
  // In a real implementation, this would POST to a server.
  showToast('Order sent! We will confirm within 24 hours.');
  orderForm.reset();
  Object.keys(cart).forEach(id => {
    delete cart[id];
    const qtyEl = document.getElementById(`qty-${id}`);
    if (qtyEl) qtyEl.textContent = '0';
  });
  updateCartUI();
  orderFormWrap.style.display = 'none';
});

// ── Contact form submit ────────────────────────
contactForm.addEventListener('submit', e => {
  e.preventDefault();
  showToast('Message sent! We\'ll get back to you soon.');
  contactForm.reset();
});

// ── Toast ──────────────────────────────────────
let toastTimer;
function showToast(msg) {
  clearTimeout(toastTimer);
  toast.textContent = msg;
  toast.classList.add('show');
  toastTimer = setTimeout(() => toast.classList.remove('show'), 3000);
}

// ── Nav scroll behaviour ───────────────────────
window.addEventListener('scroll', () => {
  nav.classList.toggle('scrolled', window.scrollY > 40);
}, { passive: true });

// ── Mobile nav toggle ──────────────────────────
navBurger.addEventListener('click', () => {
  const open = navLinks.classList.toggle('open');
  navBurger.classList.toggle('active', open);
  navBurger.setAttribute('aria-expanded', open);
});
// Close mobile nav on link click
navLinks.addEventListener('click', e => {
  if (e.target.tagName === 'A') {
    navLinks.classList.remove('open');
    navBurger.classList.remove('active');
  }
});

// ── Scroll reveal ──────────────────────────────
function observeReveal() {
  const els = document.querySelectorAll('.reveal:not(.visible)');
  if (!('IntersectionObserver' in window)) {
    els.forEach(el => el.classList.add('visible'));
    return;
  }
  const io = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  els.forEach(el => io.observe(el));
}

// Add reveal class to main sections
document.querySelectorAll(
  '.creation-card, .section-head, .about__text, .about__visual, .contact-info, .contact-form, .quote-section blockquote'
).forEach(el => el.classList.add('reveal'));

// ── Set min pickup date (tomorrow) ────────────
const pickdate = document.getElementById('pickdate');
if (pickdate) {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 2);
  pickdate.min = tomorrow.toISOString().split('T')[0];
}

// ── Init ───────────────────────────────────────
renderMenu();
observeReveal();
