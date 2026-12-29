const toggle = document.querySelector('[data-menu-toggle]');
const nav = document.querySelector('[data-nav]');
const header = document.querySelector('[data-header]');
const cartDialog = document.querySelector('[data-cart-dialog]');
const cartItems = document.querySelector('[data-cart-items]');
const cartTotal = document.querySelector('[data-cart-total]');
const cartCount = document.querySelector('[data-cart-count]');
const cartFeedback = document.querySelector('[data-cart-feedback]');

const products = {
  latte: { name: 'Latte de la casa', price: 4.2 },
  v60: { name: 'V60 del día', price: 4.8 },
  'cold-brew': { name: 'Cold brew cítrico', price: 4.5 },
  espresso: { name: 'Espresso', price: 2.5 },
  americano: { name: 'Americano', price: 3.2 },
  cappuccino: { name: 'Cappuccino', price: 3.8 },
  croissant: { name: 'Croissant de mantequilla', price: 3.5 },
  'carrot-cake': { name: 'Torta de zanahoria', price: 4 },
  brownie: { name: 'Brownie de chocolate', price: 3.5 },
  toast: { name: 'Tostada de la casa', price: 5 }
};

const recommendations = {
  suave: { product: 'latte', description: 'Espresso suave con notas de chocolate y panela.' },
  frutal: { product: 'v60', description: 'Filtrado delicado para descubrir notas frutales y florales.' },
  intenso: { product: 'espresso', description: 'Un espresso corto, con cuerpo y un final de cacao.' }
};

const currency = new Intl.NumberFormat('es-VE', { style: 'currency', currency: 'USD' });
let order = readOrder();

function closeNavigation() {
  if (!toggle || !nav) return;
  toggle.setAttribute('aria-expanded', 'false');
  toggle.querySelector('.sr-only').textContent = 'Abrir menú';
  nav.classList.remove('is-open');
  document.body.classList.remove('nav-open');
}

if (toggle && nav) {
  toggle.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') === 'true';
    toggle.setAttribute('aria-expanded', String(!open));
    toggle.querySelector('.sr-only').textContent = open ? 'Abrir menú' : 'Cerrar menú';
    nav.classList.toggle('is-open', !open);
    document.body.classList.toggle('nav-open', !open);
  });
  nav.querySelectorAll('a').forEach((link) => link.addEventListener('click', closeNavigation));
}

const onScroll = () => {
  if (header) header.classList.toggle('is-scrolled', window.scrollY > 20);
};
onScroll();
window.addEventListener('scroll', onScroll, { passive: true });

function readOrder() {
  try {
    const stored = JSON.parse(localStorage.getItem('cafe-origen-order') || '{}');
    return Object.fromEntries(
      Object.entries(stored).filter(([id, quantity]) =>
        Object.hasOwn(products, id) && Number.isInteger(quantity) && quantity > 0 && quantity < 100
      )
    );
  } catch (error) {
    console.warn('No se pudo recuperar el pedido guardado.', error);
    return {};
  }
}

function saveOrder() {
  try {
    localStorage.setItem('cafe-origen-order', JSON.stringify(order));
  } catch (error) {
    console.error('No se pudo guardar el pedido en este navegador.', error);
    cartFeedback.textContent = 'El navegador no pudo guardar tu pedido. Puedes copiarlo antes de cerrar esta página.';
  }
}

function renderOrder() {
  const entries = Object.entries(order);
  const itemCount = entries.reduce((sum, [, quantity]) => sum + quantity, 0);
  const total = entries.reduce((sum, [id, quantity]) => sum + products[id].price * quantity, 0);

  cartCount.textContent = String(itemCount);
  document.querySelector('[data-open-cart]').setAttribute(
    'aria-label',
    `Abrir pedido, ${itemCount} ${itemCount === 1 ? 'producto' : 'productos'}`
  );
  cartItems.innerHTML = entries.length
    ? entries.map(([id, quantity]) => `
        <div class="cart-item">
          <span class="cart-item-name">${products[id].name}</span>
          <span class="cart-item-price">${currency.format(products[id].price * quantity)}</span>
          <div class="cart-item-controls" aria-label="Cantidad de ${products[id].name}">
            <button type="button" data-change-quantity="-1" data-product="${id}" aria-label="Quitar uno de ${products[id].name}">−</button>
            <span>${quantity}</span>
            <button type="button" data-change-quantity="1" data-product="${id}" aria-label="Añadir uno de ${products[id].name}">+</button>
          </div>
        </div>`).join('')
    : '<p class="cart-empty">Todavía no has añadido nada. Explora la carta y arma tu pedido.</p>';
  cartTotal.textContent = `Total · ${currency.format(total)}`;
}

function addProduct(id) {
  if (!Object.hasOwn(products, id)) return;
  order[id] = Math.min((order[id] || 0) + 1, 99);
  saveOrder();
  renderOrder();
  cartFeedback.textContent = `${products[id].name} añadido a tu pedido.`;
}

document.querySelectorAll('[data-add-product]').forEach((button) => {
  button.addEventListener('click', () => addProduct(button.dataset.addProduct));
});

document.querySelector('[data-open-cart]').addEventListener('click', () => {
  closeNavigation();
  cartDialog.showModal();
});
document.querySelector('[data-close-cart]').addEventListener('click', () => cartDialog.close());
cartDialog.addEventListener('click', (event) => {
  if (event.target === cartDialog) cartDialog.close();
});

cartItems.addEventListener('click', (event) => {
  const button = event.target.closest('[data-change-quantity]');
  if (!button) return;
  const id = button.dataset.product;
  order[id] = (order[id] || 0) + Number(button.dataset.changeQuantity);
  if (order[id] <= 0) delete order[id];
  saveOrder();
  renderOrder();
});

document.querySelector('[data-clear-cart]').addEventListener('click', () => {
  order = {};
  saveOrder();
  renderOrder();
  cartFeedback.textContent = 'Tu pedido está vacío.';
});

document.querySelector('[data-copy-order]').addEventListener('click', async () => {
  const entries = Object.entries(order);
  if (!entries.length) {
    cartFeedback.textContent = 'Añade algo a tu pedido antes de copiarlo.';
    return;
  }
  const lines = entries.map(([id, quantity]) =>
    `${quantity} × ${products[id].name} — ${currency.format(products[id].price * quantity)}`
  );
  const total = entries.reduce((sum, [id, quantity]) => sum + products[id].price * quantity, 0);
  const summary = `Hola, quisiera pedir:\n${lines.join('\n')}\nTotal referencial: ${currency.format(total)}`;

  try {
    await navigator.clipboard.writeText(summary);
    cartFeedback.textContent = 'Pedido copiado. Ya puedes compartirlo con la cafetería.';
  } catch (error) {
    console.error('No se pudo copiar el pedido al portapapeles.', error);
    cartFeedback.textContent = 'No se pudo copiar automáticamente. Revisa los permisos del portapapeles e inténtalo de nuevo.';
  }
});

const finderName = document.querySelector('[data-finder-name]');
const finderDescription = document.querySelector('[data-finder-description]');
const finderAdd = document.querySelector('[data-finder-add]');
finderAdd.dataset.addProduct = recommendations.suave.product;
document.querySelectorAll('[data-profile]').forEach((button) => {
  button.addEventListener('click', () => {
    const recommendation = recommendations[button.dataset.profile];
    if (!recommendation) return;
    document.querySelectorAll('[data-profile]').forEach((choice) => {
      const selected = choice === button;
      choice.classList.toggle('is-selected', selected);
      choice.setAttribute('aria-pressed', String(selected));
    });
    const product = products[recommendation.product];
    finderName.textContent = product.name;
    finderDescription.textContent = recommendation.description;
    finderAdd.textContent = `Añadir recomendación · ${currency.format(product.price)}`;
    finderAdd.dataset.addProduct = recommendation.product;
  });
});
finderAdd.addEventListener('click', () => addProduct(finderAdd.dataset.addProduct));

renderOrder();

const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (!prefersReduced && 'IntersectionObserver' in window) {
  const targets = document.querySelectorAll(
    '.story-media, .story-body, .menu-card, .menu-list-wrap, .finder-grid > div, .gallery-item, .visit-intro, .visit-details, .quote-banner-text'
  );
  targets.forEach((element) => element.classList.add('reveal'));
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  targets.forEach((element) => observer.observe(element));
}
