// ChatGPT Content Script for Popup Automation
// Created by: Muaaz Bin Saeed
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
    console.log('Looking for ChatGPT input field...');
    
    // Try multiple selectors for ChatGPT input
    const selectors = [
        'textarea[data-id="root"]',
        'textarea[placeholder*="Message"]',
        'textarea[placeholder*="Send a message"]',
        'textarea[placeholder*="message"]',
        'textarea[data-testid="textbox"]',
        'textarea[role="textbox"]',
        'div[contenteditable="true"]',
        'textarea[id*="prompt"]',
        'textarea[class*="prompt"]',
        'textarea'
    ];
    
    for (const selector of selectors) {
        const element = document.querySelector(selector);
        console.log(`Checking selector: ${selector}, found: ${!!element}`);
        
        if (element && element.offsetParent !== null) { // Check if visible
            console.log('Found input field:', selector);
            return element;
        }
    }
    
    // Fallback: look for any textarea that might be the input
    const allTextareas = document.querySelectorAll('textarea');
    for (const textarea of allTextareas) {
        if (textarea.offsetParent !== null && 
            (textarea.placeholder || textarea.getAttribute('data-testid'))) {
            console.log('Found fallback input field');
            return textarea;
        }
    }
    
    console.log('No input field found');
    return null;
}

// Send message to ChatGPT
async function sendMessage(inputField, message) {
    console.log('Sending message to ChatGPT:', message.substring(0, 100) + '...');
    
    // Focus the input field
    inputField.focus();
    await new Promise(resolve => setTimeout(resolve, 100));
    
    // Clear any existing content
    inputField.value = '';
    inputField.textContent = '';
    inputField.innerHTML = '';
    
    // Try multiple methods to set the text
    try {
        // Method 1: Direct value setting
        inputField.value = message;
        inputField.textContent = message;
        
        // Dispatch input events
        const inputEvent = new Event('input', { bubbles: true, cancelable: true });
        const changeEvent = new Event('change', { bubbles: true, cancelable: true });
        inputField.dispatchEvent(inputEvent);
        inputField.dispatchEvent(changeEvent);
        
        // Wait for UI to update
        await new Promise(resolve => setTimeout(resolve, 500));
        
        // Check if text was set correctly
        if (inputField.value !== message && inputField.textContent !== message) {
            console.log('Direct setting failed, trying simulated typing...');
            await simulateTyping(inputField, message);
        }
        
    } catch (error) {
        console.log('Auto-fill failed, trying simulated typing:', error);
        await simulateTyping(inputField, message);
    }
    
    // Wait a bit more for the UI to be ready
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // Try to find and click the send button
    const sendButton = findSendButton();
    if (sendButton) {
        console.log('Clicking send button...');
        sendButton.click();
    } else {
        console.log('Send button not found, trying Enter key...');
        // Press Enter to send
        const enterEvent = new KeyboardEvent('keydown', {
            key: 'Enter',
            code: 'Enter',
            keyCode: 13,
            which: 13,
            bubbles: true,
            cancelable: true
        });
        inputField.dispatchEvent(enterEvent);
    }
    
    console.log('Message sent to ChatGPT');
}

// Find the send button
function findSendButton() {
    const selectors = [
        'button[data-testid="send-button"]',
        'button[aria-label*="Send"]',
        'button[aria-label*="send"]',
        'button[title*="Send"]',
        'button[title*="send"]',
        'button[type="submit"]',
        'button:has(svg)',
        'button[class*="send"]'
    ];
    
    for (const selector of selectors) {
        const button = document.querySelector(selector);
        if (button && button.offsetParent !== null) {
            console.log('Found send button:', selector);
            return button;
        }
    }
    
    console.log('No send button found');
    return null;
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
        let lastResponseLength = 0;
        let stableCount = 0;
        let lastResponseTime = 0;
        const maxChecks = CONFIG.MAX_WAIT_TIME / CONFIG.CHECK_INTERVAL;
        
        console.log('Starting to wait for ChatGPT response...');
        
        const checkForResponse = () => {
            checkCount++;
            console.log(`Checking for response (attempt ${checkCount}/${maxChecks})...`);
            
            try {
                // Look for assistant response
                const response = findAssistantResponse();
                if (response) {
                    console.log('Response found, checking stability...');
                    
                    // Check if response is stable (not still being typed)
                    if (response.length === lastResponseLength && response.length > 0) {
                        stableCount++;
                        console.log(`Response stable for ${stableCount} checks`);
                        
                        // If response has been stable for 3 checks, consider it complete
                        if (stableCount >= 3) {
                            responseText = response;
                            console.log('Final response:', responseText);
                            
                            // Wait for review period
                            setTimeout(() => {
                                resolve(responseText);
                            }, CONFIG.REVIEW_TIME);
                            return;
                        }
                    } else {
                        stableCount = 0;
                        lastResponseLength = response.length;
                        lastResponseTime = Date.now();
                        console.log(`Response length changed: ${response.length} characters`);
                    }
                } else {
                    stableCount = 0;
                    lastResponseLength = 0;
                }
                
                // Check if we've exceeded max wait time
                if (checkCount >= maxChecks) {
                    if (responseText) {
                        console.log('Timeout reached, but we have a response:', responseText);
                        resolve(responseText);
                    } else {
                        // Try one more time with a more aggressive search
                        console.log('Timeout reached, trying aggressive search...');
                        const aggressiveResponse = findAssistantResponseAggressive();
                        if (aggressiveResponse) {
                            console.log('Found response with aggressive search:', aggressiveResponse);
                            resolve(aggressiveResponse);
                        } else {
                            reject(new Error('Timeout waiting for ChatGPT response'));
                        }
                    }
                    return;
                }
                
                // Continue checking
                setTimeout(checkForResponse, CONFIG.CHECK_INTERVAL);
                
            } catch (error) {
                console.error('Error in response checking:', error);
                reject(error);
            }
        };
        
        checkForResponse();
    });
}

// Aggressive response search as fallback
function findAssistantResponseAggressive() {
    console.log('Performing aggressive response search...');
    
    // Look for any text that might be a response
    const allElements = document.querySelectorAll('*');
    let bestResponse = null;
    let bestScore = 0;
    
    for (const element of allElements) {
        const text = element.textContent?.trim();
        if (text && text.length > 50) {
            const score = calculateResponseScore(text);
            if (score > bestScore) {
                bestScore = score;
                bestResponse = text;
            }
        }
    }
    
    if (bestResponse && bestScore > 0.2) {
        console.log('Found response with aggressive search, score:', bestScore);
        return cleanResponse(bestResponse);
    }
    
    return null;
}

// Find the assistant's response
function findAssistantResponse() {
    console.log('Looking for assistant response...');
    
    // Try multiple selectors for assistant response, ordered by reliability
    const selectors = [
        // Most reliable selectors first
        '[data-message-author-role="assistant"] [data-message-id] .markdown',
        '[data-message-author-role="assistant"] [data-message-id] .prose',
        '[data-message-author-role="assistant"] [data-message-id]',
        '[data-message-author-role="assistant"] .markdown',
        '[data-message-author-role="assistant"] .prose',
        '[data-message-author-role="assistant"]',
        // Alternative selectors
        '[data-testid*="conversation-turn"] [data-message-author-role="assistant"]',
        '[data-testid*="conversation-turn"] .markdown',
        '[data-testid*="conversation-turn"] .prose',
        // Generic selectors
        '.markdown.prose',
        '[class*="markdown"]',
        '[class*="prose"]',
        'div[data-message-id]',
        'div[role="presentation"] .markdown',
        'div[role="presentation"] .prose'
    ];
    
    let bestResponse = null;
    let bestScore = 0;
    
    for (const selector of selectors) {
        const elements = document.querySelectorAll(selector);
        console.log(`Found ${elements.length} elements for selector: ${selector}`);
        
        for (const element of elements) {
            const text = element.textContent?.trim();
            console.log(`Element text length: ${text?.length || 0}`);
            
            if (text && text.length > 20) {
                const score = calculateResponseScore(text);
                console.log(`Response score: ${score} for text: ${text.substring(0, 50)}...`);
                
                if (score > bestScore) {
                    bestScore = score;
                    bestResponse = text;
                    console.log('New best response found:', text.substring(0, 100) + '...');
                }
            }
        }
    }
    
    if (bestResponse && bestScore > 0.3) {
        console.log('Best response found with score:', bestScore);
        return cleanResponse(bestResponse);
    }
    
    console.log('No reliable assistant response found');
    return null;
}

// Calculate response quality score
function calculateResponseScore(text) {
    let score = 0;
    
    // Length bonus (longer responses are usually better)
    if (text.length > 100) score += 0.2;
    if (text.length > 300) score += 0.1;
    
    // Positive indicators
    const positiveIndicators = [
        'suggested reply', 'here', 'based on', 'i can', 'the context',
        'summary', 'reply', 'response', 'answer', 'suggestion',
        'according to', 'in this case', 'for this', 'regarding',
        'thank you', 'you can', 'it seems', 'appears to', 'looks like'
    ];
    
    const lowerText = text.toLowerCase();
    for (const indicator of positiveIndicators) {
        if (lowerText.includes(indicator)) {
            score += 0.1;
        }
    }
    
    // Negative indicators (UI elements, buttons, etc.)
    const negativeIndicators = [
        'copy', 'regenerate', 'edit', 'share', 'like', 'dislike',
        'new chat', 'settings', 'menu', 'button', 'click',
        'loading', 'please wait', 'error', 'try again'
    ];
    
    for (const indicator of negativeIndicators) {
        if (lowerText.includes(indicator)) {
            score -= 0.2;
        }
    }
    
    // Check for proper sentence structure
    if (text.includes('.') && text.includes(' ')) score += 0.1;
    if (text.match(/^[A-Z]/)) score += 0.1; // Starts with capital letter
    
    // Penalty for very short responses
    if (text.length < 30) score -= 0.3;
    
    return Math.max(0, Math.min(1, score)); // Clamp between 0 and 1
}

// Clean up the response text
function cleanResponse(text) {
    console.log('Cleaning response text:', text.substring(0, 200) + '...');
    
    // Remove common ChatGPT UI artifacts
    let cleaned = text
        .replace(/^ChatGPT\s*:?\s*/i, '')
        .replace(/^Assistant\s*:?\s*/i, '')
        .replace(/^AI\s*:?\s*/i, '')
        .replace(/^Suggested Reply:\s*/i, '') // Remove "Suggested Reply:" prefix
        .replace(/^Reply:\s*/i, '') // Remove "Reply:" prefix
        .replace(/^Here's a suggested reply:\s*/i, '') // Remove alternative prefix
        .replace(/^Based on the context, here's a reply:\s*/i, '') // Remove another prefix
        .replace(/\n{3,}/g, '\n\n') // Remove excessive newlines
        .trim();
    
    // Remove UI elements and buttons more comprehensively
    const uiElements = [
        /\[Copy\]/g, /\[Regenerate\]/g, /\[Edit\]/g, /\[Share\]/g,
        /\[Like\]/g, /\[Dislike\]/g, /\[New Chat\]/g, /\[Settings\]/g,
        /\[Menu\]/g, /\[Button\]/g, /\[Click\]/g, /\[Loading\]/g,
        /\[Please wait\]/g, /\[Error\]/g, /\[Try again\]/g,
        /Copy\s*$/g, /Regenerate\s*$/g, /Edit\s*$/g, /Share\s*$/g
    ];
    
    for (const pattern of uiElements) {
        cleaned = cleaned.replace(pattern, '');
    }
    
    // Remove common UI text patterns
    cleaned = cleaned
        .replace(/Click to copy/g, '')
        .replace(/Click to regenerate/g, '')
        .replace(/Click to edit/g, '')
        .replace(/Click to share/g, '')
        .replace(/Loading\.\.\./g, '')
        .replace(/Please wait\.\.\./g, '')
        .replace(/Error:.*$/g, '')
        .replace(/Try again.*$/g, '');
    
    // Remove empty lines at the beginning and end
    cleaned = cleaned.replace(/^\s*\n+/, '').replace(/\n+\s*$/, '');
    
    // Remove any remaining single character lines (likely UI artifacts)
    cleaned = cleaned.replace(/^\s*[^\w\s]\s*$/gm, '');
    
    // Clean up multiple spaces
    cleaned = cleaned.replace(/\s{2,}/g, ' ');
    
    // Final trim
    cleaned = cleaned.trim();
    
    console.log('Cleaned response:', cleaned.substring(0, 200) + '...');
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
