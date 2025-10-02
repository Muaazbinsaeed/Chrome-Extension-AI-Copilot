// Simple background script for side panel extension
// Created by: Muaaz Bin Saeed
console.log('Simple side panel extension loaded');

// Wait for storage API to be available
let storageReady = false;
let storageRetryCount = 0;
const maxRetries = 50; // 5 seconds max

const checkStorageReady = () => {
    if (typeof chrome.storage !== 'undefined' && chrome.storage.local) {
        storageReady = true;
        console.log('Storage API is ready');
    } else if (storageRetryCount < maxRetries) {
        storageRetryCount++;
        console.log(`Storage API not ready, retrying... (${storageRetryCount}/${maxRetries})`);
        setTimeout(checkStorageReady, 100);
    } else {
        console.warn('Storage API failed to initialize after maximum retries');
        console.log('Continuing with in-memory storage fallback - extension will work normally');
        // Continue without storage - use in-memory fallback
        storageReady = false;
    }
};
checkStorageReady();

              // In-memory storage fallback
              let memoryStorage = {
                  insertText: 'Hello from the extension!',
                  scrapedContext: null,
                  aiPrompt: 'Summarize the following context and draft a reply. Give 1 reply.'
              };

// Handle extension installation
chrome.runtime.onInstalled.addListener((details) => {
    console.log('Extension installed:', details.reason);
});

// Handle extension icon click
chrome.action.onClicked.addListener(async (tab) => {
    console.log('Extension icon clicked for tab:', tab.id);
    await openSidePanel(tab.id);
});

// Handle message from content script
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'openSidePanel') {
        console.log('Opening side panel from content script');
        openSidePanel(sender.tab.id).then(() => {
            sendResponse({ success: true });
        }).catch((error) => {
            console.error('Error opening side panel from content script:', error);
            sendResponse({ success: false, error: error.message });
        });
        return true; // Keep message channel open for async response
    }
    
    if (request.action === 'getInsertText') {
        console.log('Getting insert text');
        
        // Try storage first, fallback to memory
        if (storageReady && typeof chrome.storage !== 'undefined' && chrome.storage.local) {
            chrome.storage.local.get(['insertText'], (result) => {
                if (chrome.runtime.lastError) {
                    console.error('Error getting text from storage:', chrome.runtime.lastError);
                    console.log('Falling back to memory storage');
                    sendResponse({ text: memoryStorage.insertText });
                } else {
                    const text = result.insertText || 'Hello from the extension!';
                    console.log('Retrieved text from storage:', text);
                    // Update memory storage as backup
                    memoryStorage.insertText = text;
                    sendResponse({ text: text });
                }
            });
        } else {
            console.log('Using memory storage fallback - current text:', memoryStorage.insertText);
            sendResponse({ text: memoryStorage.insertText });
        }
        return true; // Keep message channel open for async response
    }
    
    if (request.action === 'saveInsertText') {
        console.log('Saving insert text:', request.text);
        
        // Always update memory storage
        memoryStorage.insertText = request.text;
        console.log('Text saved to memory storage:', request.text);
        
        // Try to save to persistent storage if available
        if (storageReady && typeof chrome.storage !== 'undefined' && chrome.storage.local) {
            chrome.storage.local.set({ insertText: request.text }, () => {
                if (chrome.runtime.lastError) {
                    console.error('Error saving to persistent storage:', chrome.runtime.lastError);
                    console.log('Text saved to memory storage only');
                } else {
                    console.log('Text saved to persistent storage successfully');
                }
                // Always return success since memory storage worked
                sendResponse({ success: true });
            });
        } else {
            console.log('Using memory storage only (persistent storage not available)');
            sendResponse({ success: true });
        }
        return true; // Keep message channel open for async response
    }
    
           if (request.action === 'broadcastTextUpdate') {
               console.log('Broadcasting text update to all tabs:', request.text);
               chrome.tabs.query({}, (tabs) => {
                   console.log('Found tabs for broadcast:', tabs.length);
                   tabs.forEach(tab => {
                       chrome.tabs.sendMessage(tab.id, { 
                           action: 'textUpdated', 
                           text: request.text 
                       }, (response) => {
                           if (chrome.runtime.lastError) {
                               console.log('No content script in tab:', tab.id, chrome.runtime.lastError.message);
                           } else {
                               console.log('Text update sent to tab:', tab.id);
                           }
                       });
                   });
               });
               sendResponse({ success: true });
               return true;
           }
           
           if (request.action === 'addContext') {
               console.log('Received context from content script:', request.context);
               
               // Store context in memory
               memoryStorage.scrapedContext = request.context;
               console.log('Context stored in memory:', memoryStorage.scrapedContext);
               
               // Try to store in persistent storage if available
               if (storageReady && typeof chrome.storage !== 'undefined' && chrome.storage.local) {
                   chrome.storage.local.set({ scrapedContext: request.context }, () => {
                       if (chrome.runtime.lastError) {
                           console.error('Error saving context to persistent storage:', chrome.runtime.lastError);
                       } else {
                           console.log('Context saved to persistent storage successfully');
                       }
                   });
               }
               
               sendResponse({ success: true });
               return true;
           }
           
           if (request.action === 'getContext') {
               console.log('Getting scraped context');
               
               // Try storage first, fallback to memory
               if (storageReady && typeof chrome.storage !== 'undefined' && chrome.storage.local) {
                   chrome.storage.local.get(['scrapedContext'], (result) => {
                       if (chrome.runtime.lastError) {
                           console.error('Error getting context from storage:', chrome.runtime.lastError);
                           console.log('Falling back to memory storage');
                           sendResponse({ context: memoryStorage.scrapedContext });
                       } else {
                           const context = result.scrapedContext || memoryStorage.scrapedContext;
                           console.log('Retrieved context from storage:', context);
                           // Update memory storage as backup
                           memoryStorage.scrapedContext = context;
                           sendResponse({ context: context });
                       }
                   });
               } else {
                   console.log('Using memory storage fallback - current context:', memoryStorage.scrapedContext);
                   sendResponse({ context: memoryStorage.scrapedContext });
               }
               return true; // Keep message channel open for async response
           }
           
           if (request.action === 'openChatGPT') {
               console.log('Opening ChatGPT with context:', request.context);
               handleOpenChatGPT(request.context, sendResponse);
               return true;
           }
           
           if (request.action === 'saveAIPrompt') {
               console.log('Saving AI prompt:', request.prompt);
               
               // Always update memory storage
               memoryStorage.aiPrompt = request.prompt;
               console.log('AI prompt saved to memory storage:', request.prompt);
               
               // Try to save to persistent storage if available
               if (storageReady && typeof chrome.storage !== 'undefined' && chrome.storage.local) {
                   chrome.storage.local.set({ aiPrompt: request.prompt }, () => {
                       if (chrome.runtime.lastError) {
                           console.error('Error saving AI prompt to persistent storage:', chrome.runtime.lastError);
                           console.log('AI prompt saved to memory storage only');
                       } else {
                           console.log('AI prompt saved to persistent storage successfully');
                       }
                       // Always return success since memory storage worked
                       sendResponse({ success: true });
                   });
               } else {
                   console.log('Using memory storage only (persistent storage not available)');
                   sendResponse({ success: true });
               }
               return true; // Keep message channel open for async response
           }
           
           if (request.action === 'getAIPrompt') {
               console.log('Getting AI prompt');
               // Try storage first, fallback to memory
               if (storageReady && typeof chrome.storage !== 'undefined' && chrome.storage.local) {
                   chrome.storage.local.get(['aiPrompt'], (result) => {
                       if (chrome.runtime.lastError) {
                           console.error('Error getting AI prompt from storage:', chrome.runtime.lastError);
                           console.log('Falling back to memory storage');
                           sendResponse({ prompt: memoryStorage.aiPrompt });
                       } else {
                           const prompt = result.aiPrompt || memoryStorage.aiPrompt;
                           console.log('Retrieved AI prompt from storage:', prompt);
                           // Update memory storage as backup
                           memoryStorage.aiPrompt = prompt;
                           sendResponse({ prompt: prompt });
                       }
                   });
               } else {
                   console.log('Using memory storage fallback - current AI prompt:', memoryStorage.aiPrompt);
                   sendResponse({ prompt: memoryStorage.aiPrompt });
               }
               return true; // Keep message channel open for async response
           }
});

// Function to open side panel
async function openSidePanel(tabId) {
    try {
        // Check if side panel API is available
        if (typeof chrome.sidePanel === 'undefined') {
            console.error('Side panel API not available. Need Chrome 114+');
            return;
        }
        
        // Open side panel
        await chrome.sidePanel.open({ tabId: tabId });
        console.log('Side panel opened successfully for tab:', tabId);
        
    } catch (error) {
        console.error('Error opening side panel:', error);
    }
}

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

// Handle opening ChatGPT popup
async function handleOpenChatGPT(context, sendResponse) {
    try {
        console.log('Opening ChatGPT popup with context:', context);
        
        // Create popup window
        const popup = await chrome.windows.create({
            url: 'https://chat.openai.com/',
            type: 'popup',
            width: 1200,
            height: 800,
            left: 100,
            top: 100
        });
        
        console.log('ChatGPT popup created:', popup.id);
        
        // Wait for the popup to load
        await new Promise(resolve => setTimeout(resolve, 3000));
        
        // Inject content script into the popup
        try {
            await chrome.scripting.executeScript({
                target: { tabId: popup.tabs[0].id },
                files: ['chatgpt-content.js']
            });
            console.log('ChatGPT content script injected successfully');
        } catch (error) {
            console.error('Error injecting ChatGPT content script:', error);
            sendResponse({ 
                success: false, 
                error: 'Failed to inject automation script' 
            });
            return;
        }
        
        // Send context to the popup
        setTimeout(async () => {
            try {
                console.log('Sending context to ChatGPT popup...');
                const response = await chrome.tabs.sendMessage(popup.tabs[0].id, {
                    action: 'sendToChatGPT',
                    context: context
                });
                
                console.log('ChatGPT response received:', response);
                
                if (response && response.success) {
                    console.log('AI response captured:', response.response);
                    
                    // Send AI response back to side panel
                    chrome.runtime.sendMessage({
                        action: 'aiResponse',
                        response: response.response
                    });
                    
                    console.log('AI response sent to side panel');
                    
                    // Close the popup after a delay (5 seconds for review)
                    setTimeout(() => {
                        console.log('Closing ChatGPT popup after review period');
                        chrome.windows.remove(popup.id);
                    }, 5000); // User requested 5 seconds for manual review
                } else {
                    console.error('ChatGPT response failed:', response);
                    sendResponse({ 
                        success: false, 
                        error: response ? response.error : 'Unknown error',
                        needsLogin: response && response.needsLogin
                    });
                }
            } catch (error) {
                console.error('Error communicating with ChatGPT popup:', error);
                sendResponse({ 
                    success: false, 
                    error: 'Failed to communicate with ChatGPT' 
                });
            }
        }, 2000);
        
        sendResponse({ success: true, message: 'ChatGPT popup opened' });
        
    } catch (error) {
        console.error('Error opening ChatGPT:', error);
        sendResponse({ 
            success: false, 
            error: error.message 
        });
    }
}

console.log('Background script setup complete');