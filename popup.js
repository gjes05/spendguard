document.addEventListener('DOMContentLoaded', () => {
  const frozenItemsContainer = document.getElementById('frozen-items');
  const savedAmountEl = document.getElementById('saved-amount');

  const updatePopup = () => {
    chrome.storage.local.get(['frozenItems', 'savedAmount'], (result) => {
      const frozenItems = result.frozenItems || [];
      const savedAmount = result.savedAmount || 0;

      frozenItemsContainer.innerHTML = '';
      savedAmountEl.textContent = savedAmount.toFixed(2);

      frozenItems.sort((a, b) => b.frozenAt - a.frozenAt).forEach(item => {
        const itemEl = document.createElement('div');
        itemEl.className = 'item';

        const countdown = Math.max(0, item.unfreezeAt - Date.now());
        const hours = Math.floor(countdown / 3600000);
        const minutes = Math.floor((countdown % 3600000) / 60000);

        itemEl.innerHTML = `
          <img src="${item.image}" width="50">
          <div>
            <p>${item.title}</p>
            <p>$${item.price}</p>
            <p>Countdown: ${hours}h ${minutes}m</p>
            <button class="view" data-url="${item.url}">View</button>
            <button class="ask" data-title="${item.title}" data-url="${item.url}">Ask friends</button>
            <button class="unfreeze" data-id="${item.id}">Unfreeze now</button>
          </div>
        `;

        frozenItemsContainer.appendChild(itemEl);
      });
    });
  };

  document.addEventListener('click', (e) => {
    if (e.target.classList.contains('view')) {
      chrome.tabs.create({ url: e.target.dataset.url });
    }

    if (e.target.classList.contains('ask')) {
      const title = encodeURIComponent(e.target.dataset.title);
      const url = encodeURIComponent(e.target.dataset.url);
      window.open(`mailto:?subject=Should%20I%20buy%20this%3F&body=Hey%2C%20what%20do%20you%20think%20of%20this%3A%0A%0A${title}%0A${url}`);
    }

    if (e.target.classList.contains('unfreeze')) {
      const itemId = e.target.dataset.id;
      chrome.storage.local.get('frozenItems', (result) => {
        let frozenItems = result.frozenItems || [];
        frozenItems = frozenItems.filter(item => item.id !== itemId);
        chrome.storage.local.set({ frozenItems }, () => {
          chrome.alarms.clear(itemId);
          updatePopup();
        });
      });
    }
  });

  setInterval(updatePopup, 1000);
  updatePopup();
});
