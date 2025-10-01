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
               const createdWindow = await chrome.windows.create({ 
                   url: chatGPTUrl,
                   type: 'popup',
                   width: 1200,
                   height: 800,
                   left: 100,
                   top: 100
               });
               
               chatGPTWindowId = createdWindow.id;
               console.log('ChatGPT window opened with ID:', chatGPTWindowId);
               
               // Get the tab ID from the window
               const tabs = await chrome.tabs.query({ windowId: chatGPTWindowId });
               if (tabs.length > 0) {
                   chatGPTTabId = tabs[0].id;
                   console.log('ChatGPT tab ID:', chatGPTTabId);
                   
                   // Wait for window to load, then inject context
                   setTimeout(() => {
                       injectContextToChatGPTWindow(chatGPTTabId, context);
                   }, 8000); // Wait 8 seconds for ChatGPT to load
               }
               
           } catch (error) {
               console.error('Error opening ChatGPT window:', error);
           }
       }
       
       // Inject context into ChatGPT window and monitor response
       async function injectContextToChatGPTWindow(tabId, context) {
           try {
               console.log('Injecting context into ChatGPT window:', tabId);
               
               // Verify the tab is accessible
               const tab = await chrome.tabs.get(tabId);
               console.log('ChatGPT tab URL:', tab.url);
               
               if (!tab.url.includes('chatgpt.com') && !tab.url.includes('openai.com')) {
                   console.error('Tab is not a ChatGPT page:', tab.url);
                   return;
               }
               
               // Check if we have permission to access this tab
               try {
                   await chrome.scripting.getRegisteredContentScripts();
                   console.log('Scripting API is available');
               } catch (permError) {
                   console.error('No permission to access ChatGPT tab:', permError);
                   throw new Error('Extension needs to be reloaded to access ChatGPT. Please reload the extension in chrome://extensions/');
               }
               
               // Create a prompt for ChatGPT
               const prompt = `Please help me write a response based on this context:\n\n${context}\n\nPlease provide a helpful, relevant response that I can use.`;
               
               // Inject script to fill ChatGPT input and monitor response
               try {
                   console.log('Attempting to inject script into ChatGPT tab...');
                   await chrome.scripting.executeScript({
                       target: { tabId: tabId },
                       world: 'MAIN',
                       func: (prompt) => {
                       console.log('Starting ChatGPT automation with prompt:', prompt);
                       
                       // Wait for ChatGPT page to fully load
                       const waitForPageLoad = () => {
                           return new Promise((resolve) => {
                               if (document.readyState === 'complete') {
                                   console.log('Page already loaded');
                                   resolve();
                               } else {
                                   console.log('Waiting for page to load...');
                                   window.addEventListener('load', () => {
                                       console.log('Page load event fired');
                                       resolve();
                                   });
                                   
                                   // Fallback timeout
                                   setTimeout(() => {
                                       console.log('Page load timeout, proceeding anyway');
                                       resolve();
                                   }, 10000); // 10 second timeout
                               }
                           });
                       };
                       
                       // Wait for ChatGPT-specific elements to appear
                       const waitForChatGPTElements = () => {
                           return new Promise((resolve) => {
                               console.log('Waiting for ChatGPT elements to appear...');
                               
                               // Check if any ChatGPT elements are already present
                               const chatGPTSelectors = [
                                   'textarea[data-id="root"]',
                                   'textarea[placeholder*="Message"]',
                                   '[data-testid*="textbox"]',
                                   '[class*="composer"]',
                                   '[class*="input"]',
                                   'div[contenteditable="true"][role="textbox"]',
                                   'div[contenteditable="true"][data-testid*="textbox"]',
                                   'div[contenteditable="true"][aria-label*="message"]',
                                   'div[contenteditable="true"][data-placeholder*="Message"]',
                                   'footer [role="textbox"]',
                                   'main [role="textbox"]'
                               ];
                               
                               for (const selector of chatGPTSelectors) {
                                   if (document.querySelector(selector)) {
                                       console.log('ChatGPT element found immediately:', selector);
                                       resolve();
                                       return;
                                   }
                               }
                               
                               // Use MutationObserver to watch for new elements
                               const observer = new MutationObserver((mutations) => {
                                   for (const mutation of mutations) {
                                       if (mutation.type === 'childList') {
                                           for (const selector of chatGPTSelectors) {
                                               if (document.querySelector(selector)) {
                                                   console.log('ChatGPT element appeared:', selector);
                                                   observer.disconnect();
                                                   resolve();
                                                   return;
                                               }
                                           }
                                       }
                                   }
                               });
                               
                               observer.observe(document.body, {
                                   childList: true,
                                   subtree: true
                               });
                               
                               // Fallback timeout
                               setTimeout(() => {
                                   console.log('ChatGPT elements timeout, proceeding anyway');
                                   observer.disconnect();
                                   resolve();
                               }, 15000); // 15 second timeout
                           });
                       };
                       
                       // Wait for ChatGPT to load
                       let attempts = 0;
                       const maxAttempts = 30; // 30 attempts = 60 seconds
                       
                       const waitForInput = async () => {
                           attempts++;
                           console.log(`Looking for ChatGPT input... (attempt ${attempts}/${maxAttempts})`);
                           console.log('Current page URL:', window.location.href);
                           console.log('Document ready state:', document.readyState);
                           
                           if (attempts > maxAttempts) {
                               console.error('Max attempts reached, ChatGPT input not found');
                               return;
                           }
                           
                           // Wait for page to be fully loaded on first attempt
                           if (attempts === 1) {
                               await waitForPageLoad();
                               console.log('Page load completed, now looking for input...');
                               
                               // Wait for ChatGPT-specific elements to appear
                               await waitForChatGPTElements();
                               console.log('ChatGPT elements wait completed');
                           }
                           
                           // Try multiple selectors for ChatGPT input
                           const selectors = [
                               'textarea[data-id="root"]',
                               'textarea[placeholder*="Message"]',
                               'textarea[placeholder*="message"]',
                               'textarea[placeholder*="Send"]',
                               'textarea[placeholder*="send"]',
                               'textarea[placeholder*="Type"]',
                               'textarea[placeholder*="type"]',
                               'textarea[placeholder*="Ask"]',
                               'textarea[placeholder*="ask"]',
                               'textarea[placeholder*="Chat"]',
                               'textarea[placeholder*="chat"]',
                               'textarea[data-testid*="textbox"]',
                               'textarea[aria-label*="message"]',
                               'textarea[aria-label*="Message"]',
                               'textarea[aria-label*="input"]',
                               'textarea[aria-label*="Input"]',
                               'textarea[role="textbox"]',
                               // Contenteditable fallbacks
                               'div[contenteditable="true"][role="textbox"]',
                               'div[contenteditable="true"][data-testid*="textbox"]',
                               'div[contenteditable="true"][aria-label*="message"]',
                               'div[contenteditable="true"][data-placeholder*="Message"]',
                               'footer [role="textbox"]',
                               'main [role="textbox"]',
                               'div[contenteditable="true"]',
                               'div[role="textbox"]'
                           ];
                           
                           let inputEl = null;
                           for (const selector of selectors) {
                               const el = document.querySelector(selector);
                               if (el) {
                                   inputEl = el;
                                   console.log('Found ChatGPT composer with selector:', selector);
                                   break;
                               }
                           }
                           
                           // Debug: Log all potential composers
                           const allCandidates = document.querySelectorAll('textarea, div[contenteditable="true"], div[role="textbox"]');
                           console.log('Composer candidates found on page:', allCandidates.length);
                           allCandidates.forEach((el, index) => {
                               console.log(`Composer ${index}:`, {
                                   tag: el.tagName,
                                   placeholder: el.placeholder,
                                   id: el.id,
                                   className: el.className,
                                   dataId: el.getAttribute('data-id'),
                                   role: el.getAttribute('role'),
                                   contenteditable: el.getAttribute('contenteditable')
                               });
                           });
                           
                           function dispatchInputEvents(target) {
                               try {
                                   const inputEvent = new InputEvent('input', { bubbles: true, cancelable: true, data: null, inputType: 'insertText' });
                                   target.dispatchEvent(inputEvent);
                                   target.dispatchEvent(new Event('change', { bubbles: true }));
                               } catch (e) {
                                   target.dispatchEvent(new Event('input', { bubbles: true }));
                                   target.dispatchEvent(new Event('change', { bubbles: true }));
                               }
                           }
                           
                           function focusAndClick(target) {
                               try {
                                   target.scrollIntoView({ block: 'center', behavior: 'instant' });
                               } catch {}
                               const rect = target.getBoundingClientRect();
                               const x = Math.max(5, rect.left + 10);
                               const y = Math.max(5, rect.top + 10);
                               target.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, clientX: x, clientY: y }));
                               target.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, clientX: x, clientY: y }));
                               target.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, clientX: x, clientY: y }));
                               target.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: x, clientY: y }));
                               target.focus();
                           }
                           
                           function setComposerValue(target, text) {
                               if (!target) return;
                               focusAndClick(target);
                               const isTextarea = target.tagName === 'TEXTAREA';
                               if (isTextarea) {
                                   target.value = '';
                                   // Type char-by-char
                                   let i = 0;
                                   const typeNext = () => {
                                       if (i < text.length) {
                                           target.value += text[i++];
                                           dispatchInputEvents(target);
                                           setTimeout(typeNext, 25);
                                       } else {
                                           dispatchInputEvents(target);
                                       }
                                   };
                                   typeNext();
                               } else {
                                   // contenteditable path
                                   // Clear existing
                                   target.innerHTML = '';
                                   const range = document.createRange();
                                   range.selectNodeContents(target);
                                   range.collapse(true);
                                   const sel = window.getSelection();
                                   sel.removeAllRanges();
                                   sel.addRange(range);
                                   // Try execCommand insertText for better app compatibility
                                   const ok = document.execCommand && document.execCommand('insertText', false, text);
                                   if (!ok) {
                                       // Fallback: append text node
                                       const span = document.createElement('span');
                                       span.textContent = text;
                                       target.appendChild(span);
                                   }
                                   dispatchInputEvents(target);
                               }
                           }
                           
                           function clickSendIfAvailable() {
                               const sendSelectors = [
                                   'button[data-testid*="send"]',
                                   'button[aria-label*="Send"]',
                                   'button[aria-label*="send"]',
                                   'button[type="submit"]',
                                   'form button:not([disabled])',
                                   '[data-testid*="composer"] button:not([disabled])',
                                   'footer button:not([disabled])[aria-label*="send" i]'
                               ];
                               for (const sel of sendSelectors) {
                                   const btn = document.querySelector(sel);
                                   if (btn) {
                                       console.log('Clicking send button:', sel);
                                       btn.click();
                                       return true;
                                   }
                               }
                               return false;
                           }
                           
                           if (inputEl) {
                               console.log('Filling ChatGPT composer with context...');
                               setComposerValue(inputEl, prompt);
                               
                               // Try sending: click send or press Enter
                               setTimeout(() => {
                                   const clicked = clickSendIfAvailable();
                                   if (!clicked) {
                                       console.log('Send button not found, sending Enter key');
                                       inputEl.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', which: 13, keyCode: 13, bubbles: true }));
                                       inputEl.dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter', code: 'Enter', which: 13, keyCode: 13, bubbles: true }));
                                   }
                                   console.log('Composer submitted, starting response monitoring');
                                   setTimeout(() => {
                                       monitorChatGPTResponseAndClose();
                                   }, 1500);
                               }, 700); // small delay to ensure composer updates
                           } else {
                               console.log('ChatGPT composer not found, retrying...');
                               setTimeout(waitForInput, 2000);
                           }
                       
                           // Start monitoring for responses and auto-close
                           function monitorChatGPTResponseAndClose() {
                               console.log('Starting response monitoring...');
                               let responseReceived = false;
                               let lastMessageCount = 0;
                               
                               const observer = new MutationObserver((mutations) => {
                                   if (responseReceived) return;
                                   
                                   mutations.forEach((mutation) => {
                                       if (mutation.type === 'childList') {
                                           // Try multiple selectors for ChatGPT responses
                                           const responseSelectors = [
                                               '[data-message-author-role="assistant"]',
                                               '[data-testid*="conversation-turn"]',
                                               '[data-testid*="message"]',
                                               '.markdown',
                                               '.prose',
                                               '[class*="message"]',
                                               '[class*="response"]',
                                               '[class*="assistant"]',
                                               '[class*="ai"]',
                                               'div[role="presentation"]',
                                               'div[data-message-author-role="assistant"]'
                                           ];
                                           
                                           let messages = [];
                                           for (const selector of responseSelectors) {
                                               const found = document.querySelectorAll(selector);
                                               if (found.length > 0) {
                                                   messages = Array.from(found);
                                                   console.log('Found messages with selector:', selector, 'Count:', messages.length);
                                                   break;
                                               }
                                           }
                                           
                                           if (messages.length > lastMessageCount) {
                                               console.log('New message detected, count:', messages.length);
                                               lastMessageCount = messages.length;
                                               
                                               // Get the latest message
                                               const latestMessage = messages[messages.length - 1];
                                               let responseText = '';
                                               
                                               // Try different ways to extract text
                                               if (latestMessage.textContent) {
                                                   responseText = latestMessage.textContent;
                                               } else if (latestMessage.innerText) {
                                                   responseText = latestMessage.innerText;
                                               } else if (latestMessage.innerHTML) {
                                                   // Remove HTML tags
                                                   const temp = document.createElement('div');
                                                   temp.innerHTML = latestMessage.innerHTML;
                                                   responseText = temp.textContent || temp.innerText || '';
                                               }
                                               
                                               responseText = responseText.trim();
                                               
                                               if (responseText && responseText.length > 10) {
                                                   console.log('ChatGPT response detected:', responseText.substring(0, 100) + '...');
                                                   responseReceived = true;
                                                   
                                                   // Send response back to extension
                                                   chrome.runtime.sendMessage({
                                                       action: 'aiResponse',
                                                       response: responseText
                                                   });
                                                   
                                                   // Stop monitoring
                                                   observer.disconnect();
                                                   
                                                   // Close the window after a short delay
                                                   setTimeout(() => {
                                                       console.log('Closing ChatGPT window');
                                                       window.close();
                                                   }, 3000); // Wait 3 seconds before closing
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
                               
                               // Also check periodically for responses
                               const checkInterval = setInterval(() => {
                                   if (responseReceived) {
                                       clearInterval(checkInterval);
                                       return;
                                   }
                                   
                                   console.log('Periodic check for responses...');
                                   
                                   // Try to find any response text
                                   const allText = document.body.textContent || document.body.innerText || '';
                                   const lines = allText.split('\n');
                                   const potentialResponse = lines.find(line => 
                                       line.trim().length > 50 && 
                                       !line.includes('ChatGPT') && 
                                       !line.includes('OpenAI') &&
                                       !line.includes('Sign in') &&
                                       !line.includes('Get started')
                                   );
                                   
                                   if (potentialResponse && potentialResponse.trim().length > 10) {
                                       console.log('Found potential response via periodic check:', potentialResponse.substring(0, 100));
                                       responseReceived = true;
                                       
                                       chrome.runtime.sendMessage({
                                           action: 'aiResponse',
                                           response: potentialResponse.trim()
                                       });
                                       
                                       observer.disconnect();
                                       clearInterval(checkInterval);
                                       
                                       setTimeout(() => {
                                           console.log('Closing ChatGPT window (periodic check)');
                                           window.close();
                                       }, 2000);
                                   }
                               }, 5000); // Check every 5 seconds
                               
                               // Stop monitoring after 5 minutes
                               setTimeout(() => {
                                   observer.disconnect();
                                   clearInterval(checkInterval);
                                   if (!responseReceived) {
                                       console.log('No response received after 5 minutes, closing window');
                                       window.close();
                                   }
                               }, 300000);
                           }
                       
                           waitForInput();
                       },
                       args: [prompt]
                   });
                   console.log('Script injection completed successfully');
               } catch (injectionError) {
                   console.error('Error injecting script into ChatGPT window:', injectionError);
                   // Try to close the window if injection failed
                   if (chatGPTWindowId) {
                       chrome.windows.remove(chatGPTWindowId).catch(closeError => {
                           console.error('Error closing ChatGPT window:', closeError);
                       });
                   }
               }
               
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