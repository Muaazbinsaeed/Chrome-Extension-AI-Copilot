// Simple background script for side panel extension
console.log('Simple side panel extension loaded');

// Handle extension installation
chrome.runtime.onInstalled.addListener((details) => {
    console.log('Extension installed:', details.reason);
});

// Handle extension icon click
chrome.action.onClicked.addListener(async (tab) => {
    console.log('Extension icon clicked for tab:', tab.id);
    
    try {
        // Check if side panel API is available
        if (typeof chrome.sidePanel === 'undefined') {
            console.error('Side panel API not available. Need Chrome 114+');
            return;
        }
        
        // Open side panel
        await chrome.sidePanel.open({ tabId: tab.id });
        console.log('Side panel opened successfully');
        
    } catch (error) {
        console.error('Error opening side panel:', error);
    }
});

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