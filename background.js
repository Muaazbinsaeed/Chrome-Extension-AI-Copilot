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

                       // Wait for page to fully load
                       await new Promise((resolve) => {
                           const checkLoading = () => {
                               chrome.tabs.get(popupTab.id, (tab) => {
                                   if (tab.status === 'complete') {
                                       resolve();
                                   } else {
                                       setTimeout(checkLoading, 200);
                                   }
                               });
                           };
                           checkLoading();
                       });

                       console.log('ChatGPT page loaded, injecting automation...');

                       // Inject automation script after page loads
                       const systemPrompt = 'Summarize the following context and draft a reply. Give 1 reply.';
                       const contextPayload = { systemPrompt, context };

                       // Helper to execute function in page
                       const injectAutomation = async () => {
                           try {
                               await chrome.scripting.executeScript({
                                   target: { tabId: popupTab.id },
                                   world: 'MAIN',
                                   func: (payload) => {
                                       // Automation inside ChatGPT page
                                       (async () => {
                                           const ready = () => new Promise((res) => {
                                               if (document.readyState === 'complete' || document.readyState === 'interactive') res();
                                               else document.addEventListener('DOMContentLoaded', () => res(), { once: true });
                                           });
                                           await ready();

                                           const waitFor = (sel, timeout = 20000) => new Promise((resolve, reject) => {
                                               const t0 = Date.now();
                                               const timer = setInterval(() => {
                                                   const el = document.querySelector(sel);
                                                   if (el) { clearInterval(timer); resolve(el); }
                                                   if (Date.now() - t0 > timeout) { clearInterval(timer); reject(new Error('Timeout waiting for ' + sel)); }
                                               }, 200);
                                           });

                                          // Prefer modern ChatGPT selectors (ProseMirror first)
                                          const selectors = [
                                              '#thread-bottom-container .ProseMirror#prompt-textarea',
                                              '.ProseMirror[contenteditable="true"]',
                                              'div[contenteditable="true"]',
                                              'textarea[data-testid="prompt-textarea"]',
                                              'textarea[placeholder*="Ask" i]',
                                              'textarea[placeholder*="Message" i]',
                                              'textarea'
                                          ];
                                          const inputSelector = selectors.join(', ');
                                          let inputEl;
                                          try {
                                              inputEl = await waitFor(inputSelector, 15000);
                                              console.log('Found input element:', inputEl);
                                              console.log('Element classes:', inputEl.className);
                                              console.log('Element id:', inputEl.id);
                                              console.log('Is contentEditable:', inputEl.isContentEditable);
                                          } catch (e) {
                                              console.error('Input element not found:', e);
                                              window.postMessage({ type: 'EXT_AI_ERROR', error: 'Not logged in or input not found' }, '*');
                                              return;
                                          }

                                          // Build prompt from scraped context fields (not raw JSON)
                                          const ctx = payload.context || {};
                                          const parts = [];
                                          parts.push(String(payload.systemPrompt || ''));
                                          if (ctx.pageInfo) {
                                              const t = ctx.pageInfo.title ? `Title: ${ctx.pageInfo.title}` : '';
                                              const u = ctx.pageInfo.url ? `URL: ${ctx.pageInfo.url}` : '';
                                              const d = ctx.pageInfo.domain ? `Domain: ${ctx.pageInfo.domain}` : '';
                                              const meta = [t,u,d].filter(Boolean).join(' | ');
                                              if (meta) parts.push(meta);
                                          }
                                          if (ctx.textboxInfo && ctx.textboxInfo.placeholder) {
                                              parts.push(`Textbox: ${ctx.textboxInfo.placeholder}`);
                                          }
                                          if (ctx.textboxContext) {
                                              parts.push(`Nearby context:\n${ctx.textboxContext}`);
                                          }
                                          if (ctx.conversation) {
                                              // Trim very long conversations
                                              const conv = String(ctx.conversation).slice(0, 6000);
                                              parts.push(`Conversation:\n${conv}`);
                                          }
                                          const compose = parts.filter(Boolean).join('\n\n');

                                          const sleep = (ms) => new Promise(r => setTimeout(r, ms));

                                          // Multi-strategy setter for React-controlled inputs
                                          const setValueRobust = async (el, text) => {
                                              if (!el) return false;
                                              console.log('Setting text:', text.substring(0, 100) + '...');
                                              el.focus();
                                              
                                              // Strategy 1: ProseMirror contentEditable (primary)
                                              try {
                                                  if (el.isContentEditable && el.classList.contains('ProseMirror')) {
                                                      console.log('Using ProseMirror strategy');
                                                      el.focus();
                                                      
                                                      // Clear existing content first
                                                      el.innerHTML = '';
                                                      
                                                      // Create paragraph with text
                                                      const p = document.createElement('p');
                                                      p.textContent = text;
                                                      el.appendChild(p);
                                                      
                                                      // Set cursor at end
                                                      const range = document.createRange();
                                                      const sel = window.getSelection();
                                                      range.setStartAfter(p);
                                                      range.collapse(true);
                                                      sel.removeAllRanges();
                                                      sel.addRange(range);
                                                      
                                                      // Trigger events
                                                      el.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true }));
                                                      el.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
                                                      
                                                      await sleep(200);
                                                      console.log('ProseMirror text set:', el.textContent.substring(0, 100));
                                                      console.log('Full text length:', el.textContent.length);
                                                      return true;
                                                  }
                                              } catch (e) {
                                                  console.error('ProseMirror strategy failed:', e);
                                              }
                                              
                                              // Strategy 1.5: ProseMirror with direct textContent
                                              try {
                                                  if (el.isContentEditable && el.id === 'prompt-textarea') {
                                                      console.log('Using ProseMirror direct textContent strategy');
                                                      el.focus();
                                                      el.textContent = text;
                                                      el.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true }));
                                                      el.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
                                                      await sleep(200);
                                                      console.log('Direct textContent set:', el.textContent.substring(0, 100));
                                                      return true;
                                                  }
                                              } catch (e) {
                                                  console.error('Direct textContent strategy failed:', e);
                                              }
                                              
                                              // Strategy 2: Native value setter + input/change (React)
                                              try {
                                                  if ('value' in el) {
                                                      console.log('Using value setter strategy');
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
                                              
                                              // Strategy 3: setRangeText
                                              try {
                                                  if (typeof el.setRangeText === 'function') {
                                                      console.log('Using setRangeText strategy');
                                                      el.setRangeText(text, 0, (el.value || '').length, 'end');
                                                      el.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true, inputType: 'insertText', data: text }));
                                                      await sleep(100);
                                                      if ((el.value || '').length >= Math.min(text.length, 50)) return true;
                                                  }
                                              } catch (_) {}
                                              
                                              // Strategy 4: contentEditable with execCommand
                                              try {
                                                  if (el.isContentEditable) {
                                                      console.log('Using contentEditable execCommand strategy');
                                                      el.focus();
                                                      const sel = window.getSelection();
                                                      const range = document.createRange();
                                                      range.selectNodeContents(el);
                                                      range.collapse(false);
                                                      sel.removeAllRanges();
                                                      sel.addRange(range);
                                                      
                                                      const ok = document.execCommand('insertText', false, text);
                                                      if (!ok) {
                                                          el.textContent = text;
                                                      }
                                                      el.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true }));
                                                      await sleep(100);
                                                      return true;
                                                  }
                                              } catch (_) {}
                                              
                                              // Strategy 5: character-by-character fallback
                                              try {
                                                  console.log('Using character-by-character strategy');
                                                  el.focus();
                                                  const str = String(text).slice(0, 8000);
                                                  for (let i = 0; i < str.length; i++) {
                                                      const ch = str[i];
                                                      const before = el.value || '';
                                                      el.value = before + ch;
                                                      el.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true, inputType: 'insertText', data: ch }));
                                                      if (i % 200 === 0) await sleep(0);
                                                  }
                                                  await sleep(100);
                                                  return true;
                                              } catch (_) {}
                                              return false;
                                          };

                                          await setValueRobust(inputEl, compose);
                                          await sleep(150);
                                           // Prefer clicking the send button if present, else press Enter
                                           const trySend = async () => {
                                              const sendBtn = document.querySelector('button[data-testid="send-button"], button[aria-label*="Send" i], button:has(svg[aria-label*="Send" i])');
                                               if (sendBtn) {
                                                   sendBtn.click();
                                                   return true;
                                               }
                                               inputEl.focus();
                                               const ke = new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', which: 13, keyCode: 13, bubbles: true });
                                               inputEl.dispatchEvent(ke);
                                               return true;
                                           };
                                           await trySend();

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
                           } catch (e) {
                               console.error('Injection failed', e);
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