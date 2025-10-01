// Simple Side Panel JavaScript
console.log('Side panel loaded');

// Show message when button is clicked
function showMessage() {
    const messageDiv = document.getElementById('message');
    if (messageDiv) {
        messageDiv.style.display = 'block';
        setTimeout(() => {
            messageDiv.style.display = 'none';
        }, 3000);
    }
}

// Update time display
function updateTime() {
    const timeElement = document.getElementById('current-time');
    if (timeElement) {
        const now = new Date();
        timeElement.textContent = now.toLocaleString();
    }
}

// Save text to storage
function saveText() {
    const textarea = document.getElementById('custom-text');
    if (!textarea) {
        console.error('Textarea not found!');
        return;
    }
    
    const text = textarea.value;
    console.log('Saving text:', text);
    
    chrome.storage.local.set({ insertText: text }, () => {
        if (chrome.runtime.lastError) {
            console.error('Error saving text:', chrome.runtime.lastError);
            showMessage('Error saving text!');
        } else {
            console.log('Text saved successfully:', text);
            showMessage('Text saved successfully!');
            
            // Notify all content scripts about the text update
            notifyContentScripts(text);
        }
    });
}

// Notify all content scripts about text update
function notifyContentScripts(text) {
    chrome.tabs.query({}, (tabs) => {
        tabs.forEach(tab => {
            chrome.tabs.sendMessage(tab.id, { 
                action: 'textUpdated', 
                text: text 
            }, (response) => {
                if (chrome.runtime.lastError) {
                    // Ignore errors for tabs without content script
                    console.log('No content script in tab:', tab.id);
                }
            });
        });
    });
}

// Clear text
function clearText() {
    const textarea = document.getElementById('custom-text');
    textarea.value = '';
    saveText(); // Save empty text
}

// Load saved text
function loadSavedText() {
    console.log('Loading saved text...');
    chrome.storage.local.get(['insertText'], (result) => {
        if (chrome.runtime.lastError) {
            console.error('Error loading text:', chrome.runtime.lastError);
            return;
        }
        
        console.log('Loaded text from storage:', result);
        const textarea = document.getElementById('custom-text');
        if (textarea) {
            if (result.insertText) {
                textarea.value = result.insertText;
                console.log('Text loaded into textarea:', result.insertText);
            } else {
                console.log('No saved text found, using default');
            }
        } else {
            console.error('Textarea not found for loading text');
        }
    });
}

// Initialize the side panel
function init() {
    // Set up button listeners
    const testButton = document.getElementById('test-button');
    const timeButton = document.getElementById('time-button');
    const saveButton = document.getElementById('save-text');
    const clearButton = document.getElementById('clear-text');
    
    if (testButton) {
        testButton.addEventListener('click', showMessage);
    }
    
    if (timeButton) {
        timeButton.addEventListener('click', updateTime);
    }
    
    if (saveButton) {
        saveButton.addEventListener('click', saveText);
    }
    
    if (clearButton) {
        clearButton.addEventListener('click', clearText);
    }
    
    // Load saved text
    loadSavedText();
    
    // Start time updates
    updateTime();
    setInterval(updateTime, 1000);
    
    console.log('Side panel initialized');
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}