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
    const text = textarea.value;
    
    chrome.storage.local.set({ insertText: text }, () => {
        console.log('Text saved:', text);
        showMessage('Text saved successfully!');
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
    chrome.storage.local.get(['insertText'], (result) => {
        const textarea = document.getElementById('custom-text');
        if (textarea && result.insertText) {
            textarea.value = result.insertText;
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