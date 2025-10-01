// Simple background script for side panel extension
console.log('Simple side panel extension loaded');

// Wait for storage API to be available
let storageReady = false;
const checkStorageReady = () => {
    if (typeof chrome.storage !== 'undefined' && chrome.storage.local) {
        storageReady = true;
        console.log('Storage API is ready');
    } else {
        console.log('Storage API not ready, retrying...');
        setTimeout(checkStorageReady, 100);
    }
};
checkStorageReady();

// Handle extension installation
chrome.runtime.onInstalled.addListener((details) => {
    console.log('Extension installed:', details.reason);
});

// Handle extension icon click
chrome.action.onClicked.addListener(async (tab) => {
    console.log('Extension icon clicked for tab:', tab.id);
    await openSidePanel(tab.id);
});

// Handle message from content script
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'openSidePanel') {
        console.log('Opening side panel from content script');
        openSidePanel(sender.tab.id).then(() => {
            sendResponse({ success: true });
        }).catch((error) => {
            console.error('Error opening side panel from content script:', error);
            sendResponse({ success: false, error: error.message });
        });
        return true; // Keep message channel open for async response
    }
    
    if (request.action === 'getInsertText') {
        console.log('Getting insert text from storage');
        
        // Check if storage API is available
        if (!storageReady || typeof chrome.storage === 'undefined' || !chrome.storage.local) {
            console.error('Chrome storage API not available or not ready');
            sendResponse({ text: 'Hello from the extension!' });
            return true;
        }
        
        chrome.storage.local.get(['insertText'], (result) => {
            if (chrome.runtime.lastError) {
                console.error('Error getting text from storage:', chrome.runtime.lastError);
                sendResponse({ text: 'Hello from the extension!' });
            } else {
                const text = result.insertText || 'Hello from the extension!';
                console.log('Retrieved text from storage:', text);
                sendResponse({ text: text });
            }
        });
        return true; // Keep message channel open for async response
    }
    
    if (request.action === 'saveInsertText') {
        console.log('Saving insert text:', request.text);
        
        // Check if storage API is available
        if (!storageReady || typeof chrome.storage === 'undefined' || !chrome.storage.local) {
            console.error('Chrome storage API not available or not ready');
            sendResponse({ success: false, error: 'Storage API not available' });
            return true;
        }
        
        chrome.storage.local.set({ insertText: request.text }, () => {
            if (chrome.runtime.lastError) {
                console.error('Error saving text:', chrome.runtime.lastError);
                sendResponse({ success: false, error: chrome.runtime.lastError.message });
            } else {
                console.log('Text saved successfully:', request.text);
                sendResponse({ success: true });
            }
        });
        return true; // Keep message channel open for async response
    }
    
    if (request.action === 'broadcastTextUpdate') {
        console.log('Broadcasting text update to all tabs:', request.text);
        chrome.tabs.query({}, (tabs) => {
            console.log('Found tabs for broadcast:', tabs.length);
            tabs.forEach(tab => {
                chrome.tabs.sendMessage(tab.id, { 
                    action: 'textUpdated', 
                    text: request.text 
                }, (response) => {
                    if (chrome.runtime.lastError) {
                        console.log('No content script in tab:', tab.id, chrome.runtime.lastError.message);
                    } else {
                        console.log('Text update sent to tab:', tab.id);
                    }
                });
            });
        });
        sendResponse({ success: true });
        return true;
    }
});

// Function to open side panel
async function openSidePanel(tabId) {
    try {
        // Check if side panel API is available
        if (typeof chrome.sidePanel === 'undefined') {
            console.error('Side panel API not available. Need Chrome 114+');
            return;
        }
        
        // Open side panel
        await chrome.sidePanel.open({ tabId: tabId });
        console.log('Side panel opened successfully for tab:', tabId);
        
    } catch (error) {
        console.error('Error opening side panel:', error);
    }
}

// Set up side panel behavior on startup
chrome.runtime.onStartup.addListener(async () => {
    console.log('Extension started');
    
    if (typeof chrome.sidePanel !== 'undefined') {
        try {
            await chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
            console.log('Side panel behavior set successfully');
        } catch (error) {
            console.error('Error setting side panel behavior:', error);
        }
    }
});

console.log('Background script setup complete');