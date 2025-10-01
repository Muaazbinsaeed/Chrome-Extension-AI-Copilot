// Content script for detecting textboxes and adding side panel buttons
console.log('Content script loaded');

// Function to add button to textbox
function addButtonToTextbox(textbox) {
    // Check if button already exists
    if (textbox.parentNode.querySelector('.side-panel-button')) {
        return;
    }

    // Create button element
    const button = document.createElement('button');
    button.className = 'side-panel-button';
    button.innerHTML = '📋 Open Side Panel';
    button.style.cssText = `
        position: absolute;
        right: 5px;
        top: 50%;
        transform: translateY(-50%);
        background: #2196F3;
        color: white;
        border: none;
        padding: 4px 8px;
        border-radius: 4px;
        font-size: 12px;
        cursor: pointer;
        z-index: 1000;
        box-shadow: 0 2px 4px rgba(0,0,0,0.2);
    `;

    // Add click event listener
    button.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        openSidePanel();
    });

    // Make textbox container relative positioned
    const container = textbox.parentNode;
    if (getComputedStyle(container).position === 'static') {
        container.style.position = 'relative';
    }

    // Add button to container
    container.appendChild(button);

    console.log('Button added to textbox');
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
    const buttons = document.querySelectorAll('.side-panel-button');
    buttons.forEach(button => button.remove());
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
