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
    
    // Send message to background script to save text
    chrome.runtime.sendMessage({ 
        action: 'saveInsertText', 
        text: text 
    }, (response) => {
        if (chrome.runtime.lastError) {
            console.error('Error sending message to background:', chrome.runtime.lastError);
            showMessage('Error: Could not communicate with background script!');
        } else if (response && response.success) {
            console.log('Text saved successfully:', text);
            showMessage('Text saved successfully! (Using memory storage)');
            
            // Notify all content scripts about the text update
            notifyContentScripts(text);
        } else {
            console.error('Error saving text:', response);
            const errorMsg = response && response.error ? response.error : 'Unknown error';
            showMessage(`Error saving text: ${errorMsg}`);
        }
    });
}

// Show status message
function showStatusMessage(message, isError = false) {
    const statusDiv = document.getElementById('status-message');
    if (statusDiv) {
        statusDiv.textContent = message;
        statusDiv.style.display = 'block';
        statusDiv.style.backgroundColor = isError ? '#ffebee' : '#e8f5e8';
        statusDiv.style.color = isError ? '#c62828' : '#2e7d32';
        statusDiv.style.border = isError ? '1px solid #ffcdd2' : '1px solid #c8e6c9';
        
        // Hide after 3 seconds
        setTimeout(() => {
            statusDiv.style.display = 'none';
        }, 3000);
    }
}

// Notify all content scripts about text update
function notifyContentScripts(text) {
    console.log('Notifying content scripts with text:', text);
    showStatusMessage('Broadcasting text to all tabs...', false);
    
    // Send message to background script to broadcast to all tabs
    chrome.runtime.sendMessage({ 
        action: 'broadcastTextUpdate', 
        text: text 
    }, (response) => {
        if (chrome.runtime.lastError) {
            console.error('Error sending message to background:', chrome.runtime.lastError);
            showStatusMessage('Error: Could not broadcast text update', true);
        } else {
            console.log('Text update broadcasted successfully');
            showStatusMessage('Text updated and sent to all tabs!', false);
        }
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
    
    // Send message to background script to get text
    chrome.runtime.sendMessage({ 
        action: 'getInsertText' 
    }, (response) => {
        if (chrome.runtime.lastError) {
            console.error('Error getting text from background:', chrome.runtime.lastError);
            return;
        }
        
        console.log('Loaded text from background:', response);
        const textarea = document.getElementById('custom-text');
        if (textarea) {
            if (response && response.text) {
                textarea.value = response.text;
                console.log('Text loaded into textarea:', response.text);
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