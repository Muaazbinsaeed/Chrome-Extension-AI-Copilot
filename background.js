// Simple background script for side panel extension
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
           scrapedContext: null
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
               console.log('Opening ChatGPT with context');
               openChatGPT(request.context);
               sendResponse({ success: true });
           }
           
           if (request.action === 'openChatGPTWindow') {
               console.log('Opening ChatGPT window with context');
               openChatGPTWindow(request.context);
               sendResponse({ success: true });
           }
           
           if (request.action === 'aiResponse') {
               console.log('Received AI response:', request.response);
               handleAIResponse(request.response);
               sendResponse({ success: true });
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

       // ChatGPT Integration Functions
       let chatGPTTabId = null;
       let chatGPTWindowId = null;

// Open ChatGPT and send context
async function openChatGPT(context) {
    try {
        console.log('Opening ChatGPT with context:', context);
        
        // Create ChatGPT URL with context as a prompt
        const chatGPTUrl = 'https://chat.openai.com/';
        
        // Open ChatGPT in new tab
        const tab = await chrome.tabs.create({ 
            url: chatGPTUrl,
            active: true 
        });
        
        chatGPTTabId = tab.id;
        console.log('ChatGPT tab opened with ID:', chatGPTTabId);
        
        // Wait for tab to load, then inject context
        setTimeout(() => {
            injectContextToChatGPT(tab.id, context);
        }, 3000); // Wait 3 seconds for ChatGPT to load
        
    } catch (error) {
        console.error('Error opening ChatGPT:', error);
    }
}

// Inject context into ChatGPT input
async function injectContextToChatGPT(tabId, context) {
    try {
        console.log('Injecting context into ChatGPT tab:', tabId);
        
        // Create a prompt for ChatGPT
        const prompt = `Please help me write a response based on this context:\n\n${context}\n\nPlease provide a helpful, relevant response that I can use.`;
        
        // Inject script to fill ChatGPT input
        await chrome.scripting.executeScript({
            target: { tabId: tabId },
            func: (prompt) => {
                // Wait for ChatGPT to load
                const waitForInput = () => {
                    const textarea = document.querySelector('textarea[data-id="root"]') || 
                                   document.querySelector('textarea[placeholder*="Message"]') ||
                                   document.querySelector('textarea');
                    
                    if (textarea) {
                        console.log('Found ChatGPT input, filling with context');
                        textarea.value = prompt;
                        textarea.dispatchEvent(new Event('input', { bubbles: true }));
                        textarea.dispatchEvent(new Event('change', { bubbles: true }));
                        
                        // Focus the textarea
                        textarea.focus();
                        
                        // Set up response monitoring
                        monitorChatGPTResponse();
                    } else {
                        console.log('ChatGPT input not found, retrying...');
                        setTimeout(waitForInput, 1000);
                    }
                };
                
                // Start monitoring for responses
                function monitorChatGPTResponse() {
                    const observer = new MutationObserver((mutations) => {
                        mutations.forEach((mutation) => {
                            if (mutation.type === 'childList') {
                                // Look for new response messages
                                const messages = document.querySelectorAll('[data-message-author-role="assistant"]');
                                if (messages.length > 0) {
                                    const latestMessage = messages[messages.length - 1];
                                    const responseText = latestMessage.textContent || latestMessage.innerText;
                                    
                                    if (responseText && responseText.trim().length > 0) {
                                        console.log('ChatGPT response detected:', responseText);
                                        
                                        // Send response back to extension
                                        chrome.runtime.sendMessage({
                                            action: 'aiResponse',
                                            response: responseText.trim()
                                        });
                                        
                                        // Stop monitoring
                                        observer.disconnect();
                                    }
                                }
                            }
                        });
                    });
                    
                    // Start observing
                    observer.observe(document.body, {
                        childList: true,
                        subtree: true
                    });
                    
                    // Stop monitoring after 5 minutes
                    setTimeout(() => {
                        observer.disconnect();
                    }, 300000);
                }
                
                waitForInput();
            },
            args: [prompt]
        });
        
    } catch (error) {
        console.error('Error injecting context into ChatGPT:', error);
    }
}

       // Open ChatGPT in new window with automation
       async function openChatGPTWindow(context) {
           try {
               console.log('Opening ChatGPT window with context:', context);
               
               // Create ChatGPT URL
               const chatGPTUrl = 'https://chat.openai.com/';
               
               // Open ChatGPT in new window
               const window = await chrome.windows.create({ 
                   url: chatGPTUrl,
                   type: 'popup',
                   width: 1200,
                   height: 800,
                   left: 100,
                   top: 100
               });
               
               chatGPTWindowId = window.id;
               console.log('ChatGPT window opened with ID:', chatGPTWindowId);
               
               // Get the tab ID from the window
               const tabs = await chrome.tabs.query({ windowId: chatGPTWindowId });
               if (tabs.length > 0) {
                   chatGPTTabId = tabs[0].id;
                   console.log('ChatGPT tab ID:', chatGPTTabId);
                   
                   // Wait for window to load, then inject context
                   setTimeout(() => {
                       injectContextToChatGPTWindow(chatGPTTabId, context);
                   }, 5000); // Wait 5 seconds for ChatGPT to load
               }
               
           } catch (error) {
               console.error('Error opening ChatGPT window:', error);
           }
       }
       
       // Inject context into ChatGPT window and monitor response
       async function injectContextToChatGPTWindow(tabId, context) {
           try {
               console.log('Injecting context into ChatGPT window:', tabId);
               
               // Create a prompt for ChatGPT
               const prompt = `Please help me write a response based on this context:\n\n${context}\n\nPlease provide a helpful, relevant response that I can use.`;
               
               // Inject script to fill ChatGPT input and monitor response
               await chrome.scripting.executeScript({
                   target: { tabId: tabId },
                   func: (prompt) => {
                       // Wait for ChatGPT to load
                       const waitForInput = () => {
                           const textarea = document.querySelector('textarea[data-id="root"]') || 
                                          document.querySelector('textarea[placeholder*="Message"]') ||
                                          document.querySelector('textarea');
                           
                           if (textarea) {
                               console.log('Found ChatGPT input, filling with context');
                               textarea.value = prompt;
                               textarea.dispatchEvent(new Event('input', { bubbles: true }));
                               textarea.dispatchEvent(new Event('change', { bubbles: true }));
                               
                               // Focus the textarea
                               textarea.focus();
                               
                               // Set up response monitoring
                               monitorChatGPTResponseAndClose();
                           } else {
                               console.log('ChatGPT input not found, retrying...');
                               setTimeout(waitForInput, 1000);
                           }
                       };
                       
                       // Start monitoring for responses and auto-close
                       function monitorChatGPTResponseAndClose() {
                           let responseReceived = false;
                           
                           const observer = new MutationObserver((mutations) => {
                               mutations.forEach((mutation) => {
                                   if (mutation.type === 'childList' && !responseReceived) {
                                       // Look for new response messages
                                       const messages = document.querySelectorAll('[data-message-author-role="assistant"]');
                                       if (messages.length > 0) {
                                           const latestMessage = messages[messages.length - 1];
                                           const responseText = latestMessage.textContent || latestMessage.innerText;
                                           
                                           if (responseText && responseText.trim().length > 0) {
                                               console.log('ChatGPT response detected:', responseText);
                                               responseReceived = true;
                                               
                                               // Send response back to extension
                                               chrome.runtime.sendMessage({
                                                   action: 'aiResponse',
                                                   response: responseText.trim()
                                               });
                                               
                                               // Stop monitoring
                                               observer.disconnect();
                                               
                                               // Close the window after a short delay
                                               setTimeout(() => {
                                                   window.close();
                                               }, 2000); // Wait 2 seconds before closing
                                           }
                                       }
                                   }
                               });
                           });
                           
                           // Start observing
                           observer.observe(document.body, {
                               childList: true,
                               subtree: true
                           });
                           
                           // Stop monitoring after 5 minutes
                           setTimeout(() => {
                               observer.disconnect();
                               if (!responseReceived) {
                                   console.log('No response received, closing window');
                                   window.close();
                               }
                           }, 300000);
                       }
                       
                       waitForInput();
                   },
                   args: [prompt]
               });
               
           } catch (error) {
               console.error('Error injecting context into ChatGPT window:', error);
           }
       }
       
       // Handle AI response from ChatGPT
       function handleAIResponse(response) {
           console.log('Handling AI response:', response);
           
           // Broadcast AI response to all side panels
           chrome.tabs.query({}, (tabs) => {
               tabs.forEach(tab => {
                   chrome.tabs.sendMessage(tab.id, {
                       action: 'aiResponse',
                       response: response
                   }).catch(() => {
                       // Ignore errors for tabs that don't have content scripts
                   });
               });
           });
       }

console.log('Background script setup complete');