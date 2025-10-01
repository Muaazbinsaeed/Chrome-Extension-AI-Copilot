// Content script for detecting textboxes and adding side panel buttons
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

    // Create "Add Context" button
    const addButton = document.createElement('button');
    addButton.className = 'add-context-button';
    addButton.innerHTML = '➕ Add';
    addButton.style.cssText = `
        background: #FF9800;
        color: white;
        border: none;
        padding: 4px 8px;
        border-radius: 4px;
        font-size: 11px;
        cursor: pointer;
        box-shadow: 0 2px 4px rgba(0,0,0,0.2);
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
    addButton.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        addContextToSidebar(textbox);
    });

    openButton.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        openSidePanel();
    });

    insertButton.addEventListener('click', (e) => {
        console.log('Insert button clicked!');
        e.preventDefault();
        e.stopPropagation();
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

// Function to show context invalidated message
function showContextInvalidatedMessage() {
    // Create a notification element
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: #ff5722;
        color: white;
        padding: 15px 20px;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.3);
        z-index: 10000;
        font-family: Arial, sans-serif;
        font-size: 14px;
        max-width: 350px;
        line-height: 1.4;
    `;
    
    notification.innerHTML = `
        <div style="font-weight: bold; margin-bottom: 8px;">⚠️ Extension Needs Reload</div>
        <div style="margin-bottom: 10px;">The extension was updated and needs to be reloaded to work properly.</div>
        <div style="font-size: 12px; opacity: 0.9;">
            <strong>Steps:</strong><br>
            1. Go to chrome://extensions/<br>
            2. Find "Smart Side Panel"<br>
            3. Click the reload button (🔄)<br>
            4. Refresh this page
        </div>
        <button onclick="this.parentElement.remove()" style="
            background: rgba(255,255,255,0.2);
            border: 1px solid rgba(255,255,255,0.3);
            color: white;
            padding: 5px 10px;
            border-radius: 4px;
            cursor: pointer;
            margin-top: 8px;
            font-size: 12px;
        ">Dismiss</button>
    `;
    
    document.body.appendChild(notification);
    
    // Auto-remove after 30 seconds
    setTimeout(() => {
        if (notification.parentElement) {
            notification.remove();
        }
    }, 30000);
}

// Function to open side panel
function openSidePanel() {
    try {
        // Check if Chrome runtime is available
        if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.sendMessage) {
            chrome.runtime.sendMessage({ action: 'openSidePanel' }, (response) => {
                if (chrome.runtime.lastError) {
                    console.error('Error opening side panel:', chrome.runtime.lastError);
                    
                    // Check if it's a context invalidation error
                    if (chrome.runtime.lastError.message.includes('Extension context invalidated')) {
                        showContextInvalidatedMessage();
                    }
                } else {
                    console.log('Side panel opened');
                }
            });
        } else {
            console.warn('Chrome runtime not available - extension may have been reloaded');
            showContextInvalidatedMessage();
        }
    } catch (error) {
        console.error('Error sending message to background script:', error);
        if (error.message.includes('Extension context invalidated')) {
            showContextInvalidatedMessage();
        }
    }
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
        try {
            if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.sendMessage) {
                chrome.runtime.sendMessage({ 
                    action: 'addContext', 
                    context: context 
                }, (response) => {
                    if (chrome.runtime.lastError) {
                        console.error('Error sending context to background:', chrome.runtime.lastError);
                        
                        // Check if it's a context invalidation error
                        if (chrome.runtime.lastError.message.includes('Extension context invalidated')) {
                            console.warn('Extension context invalidated - extension needs to be reloaded');
                            showContextInvalidatedMessage();
                        }
                    } else {
                        console.log('Context sent to background successfully');
                        // Open side panel to show the context
                        openSidePanel();
                    }
                });
            } else {
                console.warn('Chrome runtime not available - cannot send context');
                showContextInvalidatedMessage();
            }
        } catch (error) {
            console.error('Error sending context to background script:', error);
            if (error.message.includes('Extension context invalidated')) {
                showContextInvalidatedMessage();
            }
        }
        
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
    try {
        if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.sendMessage) {
            chrome.runtime.sendMessage({ action: 'getInsertText' }, (response) => {
                if (chrome.runtime.lastError) {
                    console.error('Error getting text from background:', chrome.runtime.lastError);
                    
                    // Check if it's a context invalidation error
                    if (chrome.runtime.lastError.message.includes('Extension context invalidated')) {
                        showContextInvalidatedMessage();
                    }
                    return;
                }
                
                const textToInsert = response.text || 'Hello from the extension!';
                console.log('Updated text from background:', textToInsert);
                cachedInsertText = textToInsert; // Update cache
            });
        } else {
            console.warn('Chrome runtime not available - using cached text only');
            showContextInvalidatedMessage();
        }
    } catch (error) {
        console.error('Error getting text from background script:', error);
        if (error.message.includes('Extension context invalidated')) {
            showContextInvalidatedMessage();
        }
    }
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
    const buttonContainers = document.querySelectorAll('.textbox-buttons');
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