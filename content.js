document.body.classList.add('spend-guard-loaded');
const CART_BUTTON_SELECTOR = '#add-to-cart-button';
const BUY_NOW_BUTTON_SELECTOR = '#buy-now-button';

const createModal = () => {
  const modal = document.createElement('div');
  modal.id = 'spend-guard-modal';
  modal.innerHTML = `
    <div class="modal-content">
      <h2>Freeze 24h?</h2>
      <button id="freeze-btn">Freeze</button>
      <button id="proceed-btn">Proceed anyway</button>
      <div id="alternatives"></div>
    </div>
  `;
  document.body.appendChild(modal);
  return modal;
};

const showModal = (modal) => {
  modal.style.display = 'block';
};

const hideModal = (modal) => {
  if (modal) {
    modal.style.display = 'none';
    modal.remove();
  }
};

const disableButton = (selector, text) => {
  const button = document.querySelector(selector);
  if (button) {
    button.disabled = true;
    button.style.cursor = 'not-allowed';
    button.title = text;
  }
};

const showBadge = () => {
  const badge = document.createElement('div');
  badge.id = 'spend-guard-badge';
  badge.textContent = 'Spend Guard Active';
  document.body.appendChild(badge);
};

const handleButtonClick = (e) => {
  e.preventDefault();
  e.stopPropagation();

  const modal = createModal();
  showModal(modal);

  document.getElementById('freeze-btn').onclick = () => {
    const item = {
      id: window.location.href,
      title: document.getElementById('productTitle').innerText,
      price: parseFloat(document.querySelector('.a-price-whole').innerText.replace(/,/g, '')),
      image: document.getElementById('landingImage').src,
      url: window.location.href,
      frozenAt: Date.now(),
      freezeMs: 24 * 60 * 60 * 1000,
      unfreezeAt: Date.now() + 24 * 60 * 60 * 1000,
      status: 'active'
    };

    chrome.storage.local.get('frozenItems', (result) => {
      const frozenItems = result.frozenItems || [];
      frozenItems.push(item);
      chrome.storage.local.set({ frozenItems });
    });

    disableButton(CART_BUTTON_SELECTOR, 'Purchase frozen by Spend Guard');
    disableButton(BUY_NOW_BUTTON_SELECTOR, 'Purchase frozen by Spend Guard');
    showBadge();

    const modalContent = document.querySelector('.modal-content');
    modalContent.innerHTML = '<h2>Frozen!</h2><p>Here are some cheaper alternatives:</p><div id="alternatives">Fetching...</div><button id="close-modal-btn">Close</button>';
    document.getElementById('close-modal-btn').onclick = () => hideModal(modal);

    fetch('https://fakestoreapi.com/products?limit=3')
      .then(res => res.json())
      .then(alternatives => {
        const alternativesEl = document.getElementById('alternatives');
        alternativesEl.innerHTML = '';
        alternatives.forEach(alt => {
          alternativesEl.innerHTML += `
            <div>
              <p>${alt.title} - $${alt.price}</p>
              <a href="https://fakestoreapi.com/products/${alt.id}" target="_blank">View</a>
            </div>
          `;
        });
      });
  };

  document.getElementById('proceed-btn').onclick = () => {
    const originalButton = e.target;
    originalButton.removeEventListener('click', handleButtonClick, true);
    hideModal(modal);
    originalButton.click();
    originalButton.addEventListener('click', handleButtonClick, true);
  };
};

document.querySelector(CART_BUTTON_SELECTOR)?.addEventListener('click', handleButtonClick, true);
document.querySelector(BUY_NOW_BUTTON_SELECTOR)?.addEventListener('click', handleButtonClick, true);
