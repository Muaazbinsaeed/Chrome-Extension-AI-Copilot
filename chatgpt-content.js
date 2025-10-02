// ChatGPT Content Script for Popup Automation
// This script runs in the ChatGPT popup window to handle automation

console.log('ChatGPT content script loaded');

// Configuration
const CONFIG = {
    MAX_WAIT_TIME: 30000, // 30 seconds max wait for response
    CHECK_INTERVAL: 1000, // Check every 1 second
    REVIEW_TIME: 5000,    // 5 seconds for manual review
    SYSTEM_PROMPT: 'Summarize the following context and draft a reply. Give 1 reply.\n\n'
};

// State management
let isProcessing = false;
let responseObserver = null;
let timeoutId = null;

// Initialize when DOM is ready
function init() {
    console.log('Initializing ChatGPT automation...');
    
    // Listen for messages from background script
    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
        console.log('Received message in ChatGPT popup:', request);
        
        switch (request.action) {
            case 'sendToChatGPT':
                handleSendToChatGPT(request.context, sendResponse);
                return true; // Keep message channel open for async response
                
            case 'checkLoginStatus':
                const isLoggedIn = checkLoginStatus();
                sendResponse({ success: true, isLoggedIn });
                break;
                
            default:
                sendResponse({ success: false, error: 'Unknown action' });
        }
    });
    
    console.log('ChatGPT content script initialized');
}

// Check if user is logged into ChatGPT
function checkLoginStatus() {
    try {
        // Look for login indicators
        const loginButton = document.querySelector('[data-testid="login-button"]');
        const signInButton = document.querySelector('a[href*="login"]');
        const userMenu = document.querySelector('[data-testid="user-menu"]');
        const newChatButton = document.querySelector('[data-testid="new-chat-button"]');
        
        // If we see login/signin buttons, user is not logged in
        if (loginButton || signInButton) {
            return false;
        }
        
        // If we see user menu or new chat button, user is likely logged in
        if (userMenu || newChatButton) {
            return true;
        }
        
        // Check URL for login indicators
        const currentUrl = window.location.href;
        if (currentUrl.includes('/login') || currentUrl.includes('/signin')) {
            return false;
        }
        
        // Default to logged in if we can't determine
        return true;
    } catch (error) {
        console.error('Error checking login status:', error);
        return false;
    }
}

// Handle sending context to ChatGPT
async function handleSendToChatGPT(context, sendResponse) {
    if (isProcessing) {
        sendResponse({ success: false, error: 'Already processing a request' });
        return;
    }
    
    try {
        isProcessing = true;
        console.log('Sending context to ChatGPT:', context);
        
        // Check login status first
        const isLoggedIn = checkLoginStatus();
        if (!isLoggedIn) {
            sendResponse({ 
                success: false, 
                error: 'Please log in to ChatGPT first',
                needsLogin: true 
            });
            return;
        }
        
        // Wait for ChatGPT to be ready
        await waitForChatGPTReady();
        
        // Find the input field
        const inputField = findInputField();
        if (!inputField) {
            throw new Error('Could not find ChatGPT input field');
        }
        
        // Prepare the message
        const message = CONFIG.SYSTEM_PROMPT + context;
        
        // Send the message
        await sendMessage(inputField, message);
        
        // Wait for response
        const response = await waitForResponse();
        
        // Clean up
        cleanup();
        
        // Send response back
        sendResponse({ 
            success: true, 
            response: response,
            message: 'AI response captured successfully'
        });
        
    } catch (error) {
        console.error('Error in ChatGPT automation:', error);
        cleanup();
        sendResponse({ 
            success: false, 
            error: error.message 
        });
    } finally {
        isProcessing = false;
    }
}

// Wait for ChatGPT to be ready
async function waitForChatGPTReady() {
    return new Promise((resolve) => {
        const checkReady = () => {
            const inputField = findInputField();
            if (inputField && !inputField.disabled) {
                resolve();
            } else {
                setTimeout(checkReady, 500);
            }
        };
        checkReady();
    });
}

// Find the ChatGPT input field
function findInputField() {
    // Try multiple selectors for ChatGPT input
    const selectors = [
        'textarea[data-id="root"]',
        'textarea[placeholder*="Message"]',
        'textarea[placeholder*="Send a message"]',
        'textarea[data-testid="textbox"]',
        'textarea[role="textbox"]',
        'div[contenteditable="true"]',
        'textarea'
    ];
    
    for (const selector of selectors) {
        const element = document.querySelector(selector);
        if (element && element.offsetParent !== null) { // Check if visible
            return element;
        }
    }
    
    return null;
}

// Send message to ChatGPT
async function sendMessage(inputField, message) {
    console.log('Sending message to ChatGPT:', message);
    
    // Focus the input field
    inputField.focus();
    
    // Clear any existing content
    inputField.value = '';
    inputField.textContent = '';
    
    // Try auto-fill first
    try {
        inputField.value = message;
        inputField.textContent = message;
        
        // Dispatch input events
        const inputEvent = new Event('input', { bubbles: true });
        const changeEvent = new Event('change', { bubbles: true });
        inputField.dispatchEvent(inputEvent);
        inputField.dispatchEvent(changeEvent);
        
        // Wait a bit for the UI to update
        await new Promise(resolve => setTimeout(resolve, 500));
        
    } catch (error) {
        console.log('Auto-fill failed, trying simulated typing:', error);
        await simulateTyping(inputField, message);
    }
    
    // Press Enter to send
    const enterEvent = new KeyboardEvent('keydown', {
        key: 'Enter',
        code: 'Enter',
        keyCode: 13,
        which: 13,
        bubbles: true
    });
    inputField.dispatchEvent(enterEvent);
    
    console.log('Message sent to ChatGPT');
}

// Simulate typing as fallback
async function simulateTyping(inputField, message) {
    for (const char of message) {
        inputField.value += char;
        inputField.textContent += char;
        
        const inputEvent = new Event('input', { bubbles: true });
        inputField.dispatchEvent(inputEvent);
        
        // Small delay between characters
        await new Promise(resolve => setTimeout(resolve, 10));
    }
}

// Wait for ChatGPT response
async function waitForResponse() {
    return new Promise((resolve, reject) => {
        let responseText = '';
        let checkCount = 0;
        const maxChecks = CONFIG.MAX_WAIT_TIME / CONFIG.CHECK_INTERVAL;
        
        const checkForResponse = () => {
            checkCount++;
            
            try {
                // Look for assistant response
                const response = findAssistantResponse();
                if (response) {
                    responseText = response;
                    console.log('Response found:', responseText);
                    
                    // Wait for review period
                    setTimeout(() => {
                        resolve(responseText);
                    }, CONFIG.REVIEW_TIME);
                    return;
                }
                
                // Check if we've exceeded max wait time
                if (checkCount >= maxChecks) {
                    reject(new Error('Timeout waiting for ChatGPT response'));
                    return;
                }
                
                // Continue checking
                setTimeout(checkForResponse, CONFIG.CHECK_INTERVAL);
                
            } catch (error) {
                reject(error);
            }
        };
        
        checkForResponse();
    });
}

// Find the assistant's response
function findAssistantResponse() {
    // Try multiple selectors for assistant response
    const selectors = [
        '[data-message-author-role="assistant"]',
        '[data-testid="conversation-turn-3"]', // Usually the assistant's turn
        '.markdown.prose',
        '[class*="markdown"]',
        '[class*="prose"]',
        'div[data-message-id]'
    ];
    
    for (const selector of selectors) {
        const elements = document.querySelectorAll(selector);
        for (const element of elements) {
            const text = element.textContent?.trim();
            if (text && text.length > 10) {
                // Clean up the response
                return cleanResponse(text);
            }
        }
    }
    
    return null;
}

// Clean up the response text
function cleanResponse(text) {
    // Remove common ChatGPT UI artifacts
    let cleaned = text
        .replace(/^ChatGPT\s*:?\s*/i, '')
        .replace(/^Assistant\s*:?\s*/i, '')
        .replace(/^AI\s*:?\s*/i, '')
        .replace(/\n{3,}/g, '\n\n') // Remove excessive newlines
        .trim();
    
    // Remove any remaining UI elements
    cleaned = cleaned.replace(/\[.*?\]/g, ''); // Remove [brackets]
    cleaned = cleaned.replace(/\(.*?\)/g, ''); // Remove (parentheses) that might be UI elements
    
    return cleaned;
}

// Cleanup function
function cleanup() {
    if (responseObserver) {
        responseObserver.disconnect();
        responseObserver = null;
    }
    
    if (timeoutId) {
        clearTimeout(timeoutId);
        timeoutId = null;
    }
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}
