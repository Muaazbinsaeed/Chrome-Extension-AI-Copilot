// Content script for detecting textboxes and adding side panel buttons
// Created by: Muaaz Bin Saeed
console.log('Content script loaded');

// Cache for the current insert text
let cachedInsertText = 'Hello from the extension!';

// Sensitive data redaction patterns
const redactionPatterns = {
    password: /password[^:]*:\s*[^\s\n]+/gi,
    email: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g,
    phone: /\b\d{3}[-.]?\d{3}[-.]?\d{4}\b/g,
    orderId: /\b(?:order|orderid|order_id)[^:]*:\s*[A-Za-z0-9-]+\b/gi,
    creditCard: /\b\d{4}[-\s]?\d{4}[-\s]?\d{4}[-\s]?\d{4}\b/g,
    ssn: /\b\d{3}-?\d{2}-?\d{4}\b/g
};

// Function to add buttons to textbox
function addButtonToTextbox(textbox) {
    // Check if buttons already exist
    if (textbox.parentNode.querySelector('.smart-context-button')) {
        return;
    }

    // Create compact button container
    const buttonContainer = document.createElement('div');
    buttonContainer.className = 'smart-textbox-buttons';
    buttonContainer.style.cssText = `
        position: absolute;
        right: 2px;
        top: 50%;
        transform: translateY(-50%);
        display: flex;
        gap: 2px;
        z-index: 1000;
        opacity: 0.7;
        transition: opacity 0.2s ease;
    `;
    
    // Show buttons on hover
    const textboxContainer = textbox.parentNode;
    textboxContainer.addEventListener('mouseenter', () => {
        buttonContainer.style.opacity = '1';
    });
    textboxContainer.addEventListener('mouseleave', () => {
        buttonContainer.style.opacity = '0.7';
    });

    // Create compact smart buttons
    const addButton = document.createElement('button');
    addButton.className = 'smart-context-button';
    addButton.innerHTML = '➕';
    addButton.title = 'Add context';
    addButton.style.cssText = `
        background: #FF9800;
        color: white;
        border: none;
        padding: 2px 4px;
        border-radius: 3px;
        font-size: 9px;
        cursor: pointer;
        box-shadow: 0 1px 2px rgba(0,0,0,0.2);
        min-width: 20px;
        height: 18px;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: all 0.2s ease;
    `;

    const openButton = document.createElement('button');
    openButton.className = 'smart-context-button';
    openButton.innerHTML = '📋';
    openButton.title = 'Open panel';
    openButton.style.cssText = `
        background: #2196F3;
        color: white;
        border: none;
        padding: 2px 4px;
        border-radius: 3px;
        font-size: 9px;
        cursor: pointer;
        box-shadow: 0 1px 2px rgba(0,0,0,0.2);
        min-width: 20px;
        height: 18px;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: all 0.2s ease;
    `;

    const insertButton = document.createElement('button');
    insertButton.className = 'smart-context-button';
    insertButton.innerHTML = '📝';
    insertButton.title = 'Insert text';
    insertButton.style.cssText = `
        background: #4CAF50;
        color: white;
        border: none;
        padding: 2px 4px;
        border-radius: 3px;
        font-size: 9px;
        cursor: pointer;
        box-shadow: 0 1px 2px rgba(0,0,0,0.2);
        min-width: 20px;
        height: 18px;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: all 0.2s ease;
    `;

    // Add smart hover effects
    const addHoverEffect = (button, originalBg) => {
        button.addEventListener('mouseenter', () => {
            button.style.transform = 'scale(1.1)';
            button.style.boxShadow = '0 2px 6px rgba(0,0,0,0.3)';
        });
        button.addEventListener('mouseleave', () => {
            button.style.transform = 'scale(1)';
            button.style.boxShadow = '0 1px 2px rgba(0,0,0,0.2)';
        });
    };

    addHoverEffect(addButton, '#FF9800');
    addHoverEffect(openButton, '#2196F3');
    addHoverEffect(insertButton, '#4CAF50');

    // Add click event listeners with smart feedback
    addButton.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        addButton.innerHTML = '⏳';
        addButton.style.background = '#FFC107';
        setTimeout(() => {
            addButton.innerHTML = '➕';
            addButton.style.background = '#FF9800';
        }, 1000);
        addContextToSidebar(textbox);
    });

    openButton.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        openButton.innerHTML = '⏳';
        openButton.style.background = '#1976D2';
        setTimeout(() => {
            openButton.innerHTML = '📋';
            openButton.style.background = '#2196F3';
        }, 500);
        openSidePanel();
    });

    insertButton.addEventListener('click', (e) => {
        console.log('Insert button clicked!');
        e.preventDefault();
        e.stopPropagation();
        insertButton.innerHTML = '⏳';
        insertButton.style.background = '#388E3C';
        setTimeout(() => {
            insertButton.innerHTML = '📝';
            insertButton.style.background = '#4CAF50';
        }, 500);
        insertTextToField(textbox);
    });

    // Add buttons to container
    buttonContainer.appendChild(addButton);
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

// Function to redact sensitive data
function redactSensitiveData(text) {
    let redactedText = text;
    
    // Apply all redaction patterns
    Object.entries(redactionPatterns).forEach(([type, pattern]) => {
        redactedText = redactedText.replace(pattern, `[${type.toUpperCase()}_REDACTED]`);
    });
    
    return redactedText;
}

// Function to scrape conversation context
function scrapeConversationContext(textbox) {
    console.log('Scraping conversation context...');
    
    // Get page metadata
    const pageInfo = {
        url: window.location.href,
        title: document.title,
        domain: window.location.hostname,
        timestamp: new Date().toISOString(),
        metaDescription: document.querySelector('meta[name="description"]')?.content || '',
        metaKeywords: document.querySelector('meta[name="keywords"]')?.content || ''
    };

    // Get visible conversation area (prioritize common chat/conversation containers)
    const conversationSelectors = [
        '.conversation',
        '.chat',
        '.messages',
        '.thread',
        '.discussion',
        '.comments',
        '.chat-container',
        '.message-container',
        '.conversation-container',
        '[role="log"]',
        '[role="dialog"]',
        '.chat-messages',
        '.conversation-messages'
    ];

    let conversationElement = null;
    for (const selector of conversationSelectors) {
        const element = document.querySelector(selector);
        if (element && element.offsetHeight > 0) {
            conversationElement = element;
            break;
        }
    }

    // Fallback to main content area if no conversation container found
    if (!conversationElement) {
        conversationElement = document.querySelector('main') || 
                            document.querySelector('.main-content') || 
                            document.querySelector('#main') || 
                            document.body;
    }

    // Scrape conversation content
    const conversationText = conversationElement ? 
        conversationElement.innerText || conversationElement.textContent || '' : 
        document.body.innerText || document.body.textContent || '';

    // Get context around the textbox
    const textboxContext = getTextboxContext(textbox);

    // Redact sensitive data
    const redactedConversation = redactSensitiveData(conversationText);
    const redactedContext = redactSensitiveData(textboxContext);

    const context = {
        pageInfo,
        conversation: redactedConversation.substring(0, 5000), // Limit to 5000 chars
        textboxContext: redactedContext,
        textboxInfo: {
            type: textbox.type || 'text',
            placeholder: textbox.placeholder || '',
            name: textbox.name || '',
            id: textbox.id || '',
            className: textbox.className || ''
        }
    };

    console.log('Context scraped:', context);
    return context;
}

// Function to get context around textbox
function getTextboxContext(textbox) {
    const context = [];
    
    // Get parent container
    let container = textbox.parentElement;
    for (let i = 0; i < 3 && container; i++) {
        const text = container.innerText || container.textContent || '';
        if (text.trim() && !text.includes(textbox.value)) {
            context.push(text.trim().substring(0, 500));
        }
        container = container.parentElement;
    }

    // Get sibling elements
    const siblings = Array.from(textbox.parentElement?.children || []);
    siblings.forEach(sibling => {
        if (sibling !== textbox) {
            const text = sibling.innerText || sibling.textContent || '';
            if (text.trim()) {
                context.push(text.trim().substring(0, 200));
            }
        }
    });

    return context.join(' ').substring(0, 1000);
}

// Function to add context to sidebar
function addContextToSidebar(textbox) {
    console.log('Add context button clicked for textbox:', textbox);
    
    try {
        // Scrape context
        const context = scrapeConversationContext(textbox);
        
        // Send context to background script
        chrome.runtime.sendMessage({ 
            action: 'addContext', 
            context: context 
        }, (response) => {
            if (chrome.runtime.lastError) {
                console.error('Error sending context to background:', chrome.runtime.lastError);
            } else {
                console.log('Context sent to background successfully');
                // Open side panel to show the context
                openSidePanel();
            }
        });
        
    } catch (error) {
        console.error('Error scraping context:', error);
    }
}

// Function to insert text into field
function insertTextToField(textbox) {
    console.log('Insert text button clicked for textbox:', textbox);
    
    // Use cached text first for immediate response
    console.log('Using cached text:', cachedInsertText);
    insertTextDirectly(textbox, cachedInsertText);
    
    // Also update from background script in case cache is stale
    chrome.runtime.sendMessage({ action: 'getInsertText' }, (response) => {
        if (chrome.runtime.lastError) {
            console.error('Error getting text from background:', chrome.runtime.lastError);
            return;
        }
        
        const textToInsert = response.text || 'Hello from the extension!';
        console.log('Updated text from background:', textToInsert);
        cachedInsertText = textToInsert; // Update cache
    });
}

// Function to actually insert the text
function insertTextDirectly(textbox, textToInsert) {
    try {
        // Focus the textbox
        textbox.focus();
        console.log('Textbox focused');
        
        // Insert text at cursor position or replace selection
        const start = textbox.selectionStart || 0;
        const end = textbox.selectionEnd || 0;
        const value = textbox.value || '';
        
        console.log('Selection start:', start, 'end:', end, 'value length:', value.length);
        
        // Insert text at cursor position
        const newValue = value.substring(0, start) + textToInsert + value.substring(end);
        textbox.value = newValue;
        console.log('New value set:', newValue);
        
        // Set cursor position after inserted text
        const newCursorPos = start + textToInsert.length;
        textbox.setSelectionRange(newCursorPos, newCursorPos);
        console.log('Cursor set to position:', newCursorPos);
        
        // Trigger input event to notify the page
        const inputEvent = new Event('input', { bubbles: true, cancelable: true });
        const changeEvent = new Event('change', { bubbles: true, cancelable: true });
        
        textbox.dispatchEvent(inputEvent);
        textbox.dispatchEvent(changeEvent);
        
        // Also trigger keyup event for better compatibility
        const keyupEvent = new Event('keyup', { bubbles: true, cancelable: true });
        textbox.dispatchEvent(keyupEvent);
        
        console.log('Events dispatched successfully');
        console.log('Text inserted successfully:', textToInsert);
        
    } catch (error) {
        console.error('Error inserting text:', error);
    }
}

// Function to detect and process textboxes
function detectTextboxes() {
    // Selectors for different types of text inputs
    const textboxSelectors = [
        'input[type="text"]:not([readonly]):not([disabled])',
        'input[type="email"]:not([readonly]):not([disabled])',
        'input[type="password"]:not([readonly]):not([disabled])',
        'input[type="search"]:not([readonly]):not([disabled])',
        'textarea:not([readonly]):not([disabled])'
    ];

    // Find all textboxes
    const textboxes = document.querySelectorAll(textboxSelectors.join(', '));
    
    console.log(`Found ${textboxes.length} textboxes`);

    // Add buttons to each textbox
    textboxes.forEach((textbox, index) => {
        console.log(`Processing textbox ${index}:`, textbox);
        
        // Skip if textbox is hidden or disabled
        if (textbox.offsetParent === null || textbox.disabled) {
            console.log(`Skipping textbox ${index} - hidden or disabled`);
            return;
        }

        console.log(`Adding buttons to textbox ${index}`);
        addButtonToTextbox(textbox);
    });
}

// Function to remove all injected buttons
function removeAllButtons() {
    const buttonContainers = document.querySelectorAll('.smart-textbox-buttons');
    buttonContainers.forEach(container => container.remove());
}

// Observer to watch for dynamically added textboxes
const observer = new MutationObserver((mutations) => {
    let shouldCheck = false;
    for (const mutation of mutations) {
        if (mutation.type === 'childList' && mutation.addedNodes.length > 0) {
            shouldCheck = true;
            break;
        }
    }
    if (shouldCheck) {
        detectTextboxes();
    }
});

// Initial detection and start observing
function init() {
    detectTextboxes();
    observer.observe(document.body, { childList: true, subtree: true });
    console.log('Content script initialized and observing DOM changes');
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}

// Listen for messages from background script
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    console.log('Content script received message:', request);
    if (request.action === 'textUpdated') {
        console.log('Text updated from side panel:', request.text);
        cachedInsertText = request.text;
        console.log('Cached text updated to:', cachedInsertText);
        sendResponse({ success: true });
    }
});

// Clean up when page unloads
window.addEventListener('beforeunload', () => {
    observer.disconnect();
    removeAllButtons();
});