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

           if (request.action === 'aiGenerateFromContext') {
               (async () => {
                   try {
                       // Ensure context exists
                       const context = memoryStorage.scrapedContext;
                       if (!context) {
                           sendResponse({ success: false, error: 'No context available' });
                           return;
                       }

                       // Abort if user not logged in preference: abort and prompt
                       // We cannot detect login state reliably without opening; proceed to open and let automation handle login check.

                       // Open ChatGPT in popup window
                       const popup = await chrome.windows.create({
                           url: 'https://chatgpt.com/',
                           type: 'popup',
                           width: 500,
                           height: 700
                       });

                       const popupWindowId = popup.id;
                       // Find the tab in the new popup window
                       const [popupTab] = await new Promise(resolve => {
                           chrome.tabs.query({ windowId: popupWindowId }, tabs => resolve(tabs));
                       });
                       
                       console.log('Popup tab created:', popupTab.id);

                       // Wait for page to fully load
                       await new Promise((resolve) => {
                           const checkReady = () => {
                               chrome.tabs.get(popupTab.id, (tab) => {
                                   if (chrome.runtime.lastError || !tab) {
                                       console.log('Tab closed or error:', chrome.runtime.lastError);
                                       resolve();
                                       return;
                                   }
                                   console.log('Tab status:', tab.status, 'URL:', tab.url);
                                   if (tab.status === 'complete') {
                                       console.log('Page loaded, waiting 2s for React hydration...');
                                       setTimeout(resolve, 2000); // Wait for React to fully render
                                   } else {
                                       setTimeout(checkReady, 500);
                                   }
                               });
                           };
                           checkReady();
                       });

                       console.log('Ready to inject automation script');

                       // Inject automation script after page loads
                       const systemPrompt = 'Summarize the following context and draft a reply. Give 1 reply.';
                       const contextPayload = { systemPrompt, context };

                       // Helper to execute function in page
                       const injectAutomation = async () => {
                           try {
                               console.log('Injecting automation script into tab:', popupTab.id);
                               const result = await chrome.scripting.executeScript({
                                   target: { tabId: popupTab.id },
                                   world: 'MAIN',
                                   func: (payload) => {
                                       // Automation inside ChatGPT page
                                       (async () => {
                                           console.log('[EXT] Starting ChatGPT automation...');
                                           const ready = () => new Promise((res) => {
                                               if (document.readyState === 'complete' || document.readyState === 'interactive') res();
                                               else document.addEventListener('DOMContentLoaded', () => res(), { once: true });
                                           });
                                           await ready();
                                           console.log('[EXT] DOM ready');

                                           const waitFor = (sel, timeout = 20000) => new Promise((resolve, reject) => {
                                               const t0 = Date.now();
                                               const timer = setInterval(() => {
                                                   const el = document.querySelector(sel);
                                                   if (el) { 
                                                       clearInterval(timer); 
                                                       console.log('[EXT] Found element:', el);
                                                       resolve(el); 
                                                   }
                                                   if (Date.now() - t0 > timeout) { 
                                                       clearInterval(timer); 
                                                       console.error('[EXT] Timeout waiting for:', sel);
                                                       reject(new Error('Timeout waiting for ' + sel)); 
                                                   }
                                               }, 200);
                                           });

                                           // Prefer modern ChatGPT selectors (ProseMirror first)
                                           const selectors = [
                                               'div.ProseMirror#prompt-textarea[contenteditable="true"]',
                                               '#prompt-textarea.ProseMirror',
                                               'div.ProseMirror[contenteditable="true"]',
                                               'textarea[data-testid="prompt-textarea"]',
                                               'textarea[placeholder*="Message"]',
                                               'div[contenteditable="true"]',
                                               'textarea'
                                           ];
                                           console.log('[EXT] Looking for input with selectors:', selectors);
                                           const inputSelector = selectors.join(', ');
                                           let inputEl;
                                           try {
                                               inputEl = await waitFor(inputSelector, 15000);
                                               console.log('[EXT] Input element found:', inputEl.tagName, inputEl.id, inputEl.className);
                                           } catch (e) {
                                               console.error('[EXT] Input not found:', e);
                                               window.postMessage({ type: 'EXT_AI_ERROR', error: 'Not logged in or input not found' }, '*');
                                               return;
                                           }

                                          const compose = `${payload.systemPrompt}\n\n${JSON.stringify(payload.context, null, 2)}`;

                                          const sleep = (ms) => new Promise(r => setTimeout(r, ms));

                                           // Multi-strategy setter for React/ProseMirror inputs
                                           const setValueRobust = async (el, text) => {
                                               console.log('[EXT] setValueRobust called with text length:', text.length);
                                               if (!el) {
                                                   console.error('[EXT] No element provided');
                                                   return false;
                                               }
                                               console.log('[EXT] Element to fill:', el.tagName, el.id, 'isContentEditable:', el.isContentEditable, 'classes:', el.className);
                                               el.focus();
                                               await sleep(100);
                                               
                                               // Strategy 1: ProseMirror contentEditable (most reliable for ChatGPT)
                                               if (el.isContentEditable && el.classList.contains('ProseMirror')) {
                                                   console.log('[EXT] Using ProseMirror strategy');
                                                   try {
                                                       // Clear existing content
                                                       const range = document.createRange();
                                                       range.selectNodeContents(el);
                                                       const sel = window.getSelection();
                                                       sel.removeAllRanges();
                                                       sel.addRange(range);
                                                       console.log('[EXT] Content selected');
                                                       
                                                       // Insert text using execCommand
                                                       const inserted = document.execCommand('insertText', false, text);
                                                       console.log('[EXT] execCommand insertText result:', inserted);
                                                       console.log('[EXT] Current textContent length:', (el.textContent || '').length);
                                                       
                                                       if (!inserted || (el.textContent || '').length < 10) {
                                                           console.log('[EXT] execCommand failed, using DOM manipulation');
                                                           // Fallback: direct DOM manipulation for ProseMirror
                                                           el.innerHTML = '';
                                                           const p = document.createElement('p');
                                                           p.textContent = text;
                                                           el.appendChild(p);
                                                           console.log('[EXT] DOM manipulation complete, textContent:', el.textContent.substring(0, 100));
                                                       }
                                                       
                                                       // Trigger input events
                                                       el.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true }));
                                                       el.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
                                                       console.log('[EXT] Events dispatched');
                                                       await sleep(200);
                                                       console.log('[EXT] ProseMirror strategy complete, final textContent length:', (el.textContent || '').length);
                                                       return true;
                                                   } catch (e) {
                                                       console.error('[EXT] ProseMirror strategy failed:', e);
                                                   }
                                               }
                                               
                                               // Strategy 2: Native value setter for textareas
                                               try {
                                                   if ('value' in el && el.tagName === 'TEXTAREA') {
                                                       const proto = Object.getPrototypeOf(el);
                                                       const desc = Object.getOwnPropertyDescriptor(proto, 'value');
                                                       if (desc && typeof desc.set === 'function') {
                                                           desc.set.call(el, text);
                                                       } else {
                                                           el.value = text;
                                                       }
                                                       el.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true, inputType: 'insertFromPaste', data: text }));
                                                       el.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
                                                       await sleep(100);
                                                       if ((el.value || '').length >= Math.min(text.length, 50)) return true;
                                                   }
                                               } catch (_) {}
                                               
                                               // Strategy 3: Generic contentEditable
                                               try {
                                                   if (el.isContentEditable) {
                                                       el.focus();
                                                       document.execCommand('selectAll', false, null);
                                                       document.execCommand('insertText', false, text);
                                                       el.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true }));
                                                       await sleep(100);
                                                       return true;
                                                   }
                                               } catch (_) {}
                                               
                                               return false;
                                           };

                                          console.log('[EXT] About to set value, compose length:', compose.length);
                                          await setValueRobust(inputEl, compose);
                                          console.log('[EXT] Value set complete, waiting 150ms...');
                                          await sleep(150);
                                           // Prefer clicking the send button if present, else press Enter
                                           const trySend = async () => {
                                               console.log('[EXT] Attempting to send message...');
                                               const sendBtn = document.querySelector('button[data-testid="send-button"], button[aria-label*="Send" i], button:has(svg[aria-label*="Send" i])');
                                               if (sendBtn) {
                                                   console.log('[EXT] Send button found, clicking...', sendBtn);
                                                   sendBtn.click();
                                                   return true;
                                               }
                                               console.log('[EXT] No send button, pressing Enter');
                                               inputEl.focus();
                                               const ke = new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', which: 13, keyCode: 13, bubbles: true });
                                               inputEl.dispatchEvent(ke);
                                               return true;
                                           };
                                           await trySend();
                                           console.log('[EXT] Send complete, waiting for response...');

                                           // Observe response container
                                           const convoRootSel = '[data-testid="conversation-turn"], main, .flex.flex-col, .react-scroll-to-bottom--css';
                                           const root = document.querySelector(convoRootSel) || document.body;
                                           let lastText = '';
                                           const donePromise = new Promise(resolve => {
                                               const obs = new MutationObserver(() => {
                                                   const candidates = Array.from(document.querySelectorAll('div.markdown, .prose, article, [data-message-author-role="assistant"]'));
                                                   const last = candidates[candidates.length - 1];
                                                   if (last) {
                                                       const text = last.innerText || last.textContent || '';
                                                       if (text && text !== lastText) {
                                                           lastText = text;
                                                           // Heuristic: stabilized if no changes for 1200ms and no "Stop generating"
                                                           clearTimeout(window.__ext_ai_timer);
                                                           window.__ext_ai_timer = setTimeout(() => {
                                                               const stopBtn = document.querySelector('button:has(svg[aria-label="Stop generating"]) , button[aria-label*="Stop" i]');
                                                               if (!stopBtn) {
                                                                   resolve(text);
                                                               }
                                                           }, 1200);
                                                       }
                                                   }
                                               });
                                               obs.observe(root, { childList: true, subtree: true, characterData: true });
                                           });

                                           const result = await donePromise;
                                           window.postMessage({ type: 'EXT_AI_RESULT', text: result }, '*');
                                       })();
                                   },
                                   args: [contextPayload]
                               });
                               console.log('Script injection result:', result);
                               if (result && result[0] && result[0].result) {
                                   console.log('Injection successful');
                               }
                           } catch (e) {
                               console.error('Injection failed:', e);
                               sendResponse({ success: false, error: 'Script injection failed: ' + e.message });
                           }
                       };

                       // Relay page messages back to background
                       const onWebMessage = (msg, sender) => {
                           if (sender.tab && sender.tab.id === popupTab.id && msg && (msg.type === 'EXT_AI_RESULT' || msg.type === 'EXT_AI_ERROR')) {
                               chrome.runtime.onMessageExternal.removeListener(onWebMessage);
                           }
                       };

                       // Use chrome.runtime.onMessage from executed script via window.postMessage bridge
                       chrome.scripting.executeScript({
                           target: { tabId: popupTab.id },
                           world: 'MAIN',
                           func: () => {
                               window.addEventListener('message', (e) => {
                                   if (e?.data?.type === 'EXT_AI_RESULT' || e?.data?.type === 'EXT_AI_ERROR') {
                                       chrome.runtime.sendMessage(e.data);
                                   }
                               }, false);
                           }
                       });

                       // Listen for result messages
                       const handleBgMsg = async (msg, snd, resp) => {
                           if (msg?.type === 'EXT_AI_ERROR') {
                               sendResponse({ success: false, error: msg.error || 'AI error' });
                               // keep popup open for user to login
                               chrome.runtime.onMessage.removeListener(handleBgMsg);
                           }
                           if (msg?.type === 'EXT_AI_RESULT') {
                               // Send to side panel text field
                               const text = msg.text;
                               // Wait 5s for manual review before closing
                               setTimeout(async () => {
                                   try { if (popupWindowId) await chrome.windows.remove(popupWindowId); } catch (e) {}
                               }, 5000);

                               // Update insert text in storage/memory and broadcast
                               memoryStorage.insertText = text;
                               if (storageReady && typeof chrome.storage !== 'undefined' && chrome.storage.local) {
                                   chrome.storage.local.set({ insertText: text });
                               }
                               chrome.runtime.sendMessage({ action: 'broadcastTextUpdate', text });

                               sendResponse({ success: true });
                               chrome.runtime.onMessage.removeListener(handleBgMsg);
                           }
                       };
                       chrome.runtime.onMessage.addListener(handleBgMsg);

                       // Finally inject automation
                       await injectAutomation();

                   } catch (err) {
                       console.error('AI flow error', err);
                       sendResponse({ success: false, error: err.message });
                   }
               })();
               return true;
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

console.log('Background script setup complete');