chrome.alarms.onAlarm.addListener((alarm) => {
  chrome.storage.local.get('frozenItems', (result) => {
    let frozenItems = result.frozenItems || [];
    const itemIndex = frozenItems.findIndex(i => i.id === alarm.name);

    if (itemIndex !== -1) {
      frozenItems[itemIndex].status = 'expired';
      chrome.storage.local.set({ frozenItems });

      chrome.notifications.create({
        type: 'basic',
        iconUrl: 'icon.png',
        title: 'Freeze Ended',
        message: `Your freeze for "${frozenItems[itemIndex].title}" has ended. Review your choice.`
      });
    }
  });
});

const SAVED_THRESHOLD = 2 * 60 * 60 * 1000; // 2 hours

setInterval(() => {
  chrome.storage.local.get(['frozenItems', 'savedAmount'], (result) => {
    let frozenItems = result.frozenItems || [];
    let savedAmount = result.savedAmount || 0;

    const now = Date.now();
    const newlySavedItems = frozenItems.filter(item =>
      item.status === 'expired' &&
      !item.countedAsSaved &&
      (now - item.unfreezeAt > SAVED_THRESHOLD)
    );

    if (newlySavedItems.length > 0) {
      let amountToAdd = 0;
      newlySavedItems.forEach(item => {
        amountToAdd += item.price;
        item.countedAsSaved = true;
      });

      chrome.storage.local.set({
        frozenItems: frozenItems,
        savedAmount: savedAmount + amountToAdd
      });
    }
  });
}, 60 * 1000); // Check every minute

chrome.storage.onChanged.addListener((changes) => {
  if (changes.frozenItems) {
    const newItems = changes.frozenItems.newValue || [];
    const oldItems = changes.frozenItems.oldValue || [];

    newItems.forEach(item => {
      if (!oldItems.find(i => i.id === item.id)) {
        chrome.alarms.create(item.id, { when: item.unfreezeAt });
      }
    });
  }
});
