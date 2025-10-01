// Content script for detecting textboxes and adding side panel buttons
console.log('Content script loaded');

// Function to add buttons to textbox
function addButtonToTextbox(textbox) {
    // Check if buttons already exist
    if (textbox.parentNode.querySelector('.side-panel-button')) {
        return;
    }

    // Create button container
    const buttonContainer = document.createElement('div');
    buttonContainer.className = 'textbox-buttons';
    buttonContainer.style.cssText = `
        position: absolute;
        right: 5px;
        top: 50%;
        transform: translateY(-50%);
        display: flex;
        gap: 4px;
        z-index: 1000;
    `;

    // Create "Open Side Panel" button
    const openButton = document.createElement('button');
    openButton.className = 'side-panel-button';
    openButton.innerHTML = '📋 Open';
    openButton.style.cssText = `
        background: #2196F3;
        color: white;
        border: none;
        padding: 4px 8px;
        border-radius: 4px;
        font-size: 11px;
        cursor: pointer;
        box-shadow: 0 2px 4px rgba(0,0,0,0.2);
    `;

    // Create "Insert Text" button
    const insertButton = document.createElement('button');
    insertButton.className = 'insert-text-button';
    insertButton.innerHTML = '📝 Insert';
    insertButton.style.cssText = `
        background: #4CAF50;
        color: white;
        border: none;
        padding: 4px 8px;
        border-radius: 4px;
        font-size: 11px;
        cursor: pointer;
        box-shadow: 0 2px 4px rgba(0,0,0,0.2);
    `;

    // Add click event listeners
    openButton.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        openSidePanel();
    });

    insertButton.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        insertTextToField(textbox);
    });

    // Add buttons to container
    buttonContainer.appendChild(openButton);
    buttonContainer.appendChild(insertButton);

    // Make textbox container relative positioned
    const container = textbox.parentNode;
    if (getComputedStyle(container).position === 'static') {
        container.style.position = 'relative';
    }

    // Add button container to textbox container
    container.appendChild(buttonContainer);

    console.log('Buttons added to textbox');
}

// Function to open side panel
function openSidePanel() {
    // Send message to background script to open side panel
    chrome.runtime.sendMessage({ action: 'openSidePanel' }, (response) => {
        if (chrome.runtime.lastError) {
            console.error('Error opening side panel:', chrome.runtime.lastError);
        } else {
            console.log('Side panel opened');
        }
    });
}

// Function to insert text into field
function insertTextToField(textbox) {
    // Get stored text from Chrome storage
    chrome.storage.local.get(['insertText'], (result) => {
        const textToInsert = result.insertText || 'Hello from the extension!';
        
        // Focus the textbox
        textbox.focus();
        
        // Insert text at cursor position or replace selection
        const start = textbox.selectionStart || 0;
        const end = textbox.selectionEnd || 0;
        const value = textbox.value;
        
        // Insert text at cursor position
        const newValue = value.substring(0, start) + textToInsert + value.substring(end);
        textbox.value = newValue;
        
        // Set cursor position after inserted text
        const newCursorPos = start + textToInsert.length;
        textbox.setSelectionRange(newCursorPos, newCursorPos);
        
        // Trigger input event to notify the page
        textbox.dispatchEvent(new Event('input', { bubbles: true }));
        textbox.dispatchEvent(new Event('change', { bubbles: true }));
        
        console.log('Text inserted:', textToInsert);
    });
}

// Function to detect and process textboxes
function detectTextboxes() {
    // Selectors for different types of text inputs
    const textboxSelectors = [
        'input[type="text"]',
        'input[type="email"]',
        'input[type="password"]',
        'input[type="search"]',
        'input[type="url"]',
        'input[type="tel"]',
        'textarea',
        'input:not([type])' // inputs without type attribute (defaults to text)
    ];

    // Find all textboxes
    const textboxes = document.querySelectorAll(textboxSelectors.join(', '));
    
    console.log(`Found ${textboxes.length} textboxes`);

    // Add buttons to each textbox
    textboxes.forEach(textbox => {
        // Skip if textbox is hidden or disabled
        if (textbox.offsetParent === null || textbox.disabled) {
            return;
        }

        addButtonToTextbox(textbox);
    });
}

// Function to remove all injected buttons
function removeAllButtons() {
    const buttonContainers = document.querySelectorAll('.textbox-buttons');
    buttonContainers.forEach(container => container.remove());
}

// Observer to watch for dynamically added textboxes
const observer = new MutationObserver((mutations) => {
    let shouldCheck = false;
    
    mutations.forEach((mutation) => {
        if (mutation.type === 'childList') {
            // Check if any added nodes contain textboxes
            mutation.addedNodes.forEach((node) => {
                if (node.nodeType === Node.ELEMENT_NODE) {
                    const textboxes = node.querySelectorAll('input, textarea');
                    if (textboxes.length > 0) {
                        shouldCheck = true;
                    }
                }
            });
        }
    });

    if (shouldCheck) {
        setTimeout(detectTextboxes, 100); // Small delay to ensure DOM is ready
    }
});

// Initialize when page loads
function init() {
    console.log('Initializing content script');
    
    // Remove any existing buttons first
    removeAllButtons();
    
    // Detect textboxes after a short delay
    setTimeout(detectTextboxes, 500);
    
    // Start observing for new textboxes
    observer.observe(document.body, {
        childList: true,
        subtree: true
    });
}

// Run initialization
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}

// Clean up when page unloads
window.addEventListener('beforeunload', () => {
    observer.disconnect();
    removeAllButtons();
});
