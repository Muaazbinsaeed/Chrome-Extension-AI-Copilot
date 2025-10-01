// Simple Side Panel JavaScript
console.log('Side panel loaded');

// Helper function to safely send messages to background script
function safeSendMessage(message, callback) {
    try {
        if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.sendMessage) {
            chrome.runtime.sendMessage(message, callback);
        } else {
            console.warn('Chrome runtime not available - extension may have been reloaded');
            if (callback) {
                callback({ error: 'Chrome runtime not available' });
            }
        }
    } catch (error) {
        console.error('Error sending message to background script:', error);
        if (callback) {
            callback({ error: error.message });
        }
    }
}

// Show message when button is clicked
function showMessage() {
    const messageDiv = document.getElementById('message');
    if (messageDiv) {
        messageDiv.style.display = 'block';
        setTimeout(() => {
            messageDiv.style.display = 'none';
        }, 3000);
    }
}

// Update time display
function updateTime() {
    const timeElement = document.getElementById('current-time');
    if (timeElement) {
        const now = new Date();
        timeElement.textContent = now.toLocaleString();
    }
}

// Save text to storage
function saveText() {
    const textarea = document.getElementById('custom-text');
    if (!textarea) {
        console.error('Textarea not found!');
        return;
    }
    
    const text = textarea.value;
    console.log('Saving text:', text);
    
    // Send message to background script to save text
    safeSendMessage({ 
        action: 'saveInsertText', 
        text: text 
    }, (response) => {
        if (response && response.error) {
            console.error('Error sending message to background:', response.error);
            showMessage('Error: Could not communicate with background script!');
        } else if (chrome.runtime.lastError) {
            console.error('Error sending message to background:', chrome.runtime.lastError);
            showMessage('Error: Could not communicate with background script!');
        } else if (response && response.success) {
            console.log('Text saved successfully:', text);
            showMessage('Text saved successfully! (Using memory storage)');
            
            // Notify all content scripts about the text update
            notifyContentScripts(text);
        } else {
            console.error('Error saving text:', response);
            const errorMsg = response && response.error ? response.error : 'Unknown error';
            showMessage(`Error saving text: ${errorMsg}`);
        }
    });
}

// Show status message
function showStatusMessage(message, isError = false) {
    const statusDiv = document.getElementById('status-message');
    if (statusDiv) {
        statusDiv.textContent = message;
        statusDiv.style.display = 'block';
        statusDiv.style.backgroundColor = isError ? '#ffebee' : '#e8f5e8';
        statusDiv.style.color = isError ? '#c62828' : '#2e7d32';
        statusDiv.style.border = isError ? '1px solid #ffcdd2' : '1px solid #c8e6c9';
        
        // Hide after 3 seconds
        setTimeout(() => {
            statusDiv.style.display = 'none';
        }, 3000);
    }
}

// Notify all content scripts about text update
function notifyContentScripts(text) {
    console.log('Notifying content scripts with text:', text);
    showStatusMessage('Broadcasting text to all tabs...', false);
    
    // Send message to background script to broadcast to all tabs
    safeSendMessage({ 
        action: 'broadcastTextUpdate', 
        text: text 
    }, (response) => {
        if (response && response.error) {
            console.error('Error sending message to background:', response.error);
            showStatusMessage('Error: Could not broadcast text update', true);
        } else if (chrome.runtime.lastError) {
            console.error('Error sending message to background:', chrome.runtime.lastError);
            showStatusMessage('Error: Could not broadcast text update', true);
        } else {
            console.log('Text update broadcasted successfully');
            showStatusMessage('Text updated and sent to all tabs!', false);
        }
    });
}

       // Clear text
       function clearText() {
           const textarea = document.getElementById('custom-text');
           textarea.value = '';
           saveText(); // Save empty text
       }

       // Load and display context
       function loadContext() {
           console.log('Loading scraped context...');
           
           // Send message to background script to get context
           chrome.runtime.sendMessage({ 
               action: 'getContext' 
           }, (response) => {
               if (chrome.runtime.lastError) {
                   console.error('Error getting context from background:', chrome.runtime.lastError);
                   return;
               }
               
               console.log('Loaded context from background:', response);
               const context = response && response.context;
               
               if (context) {
                   displayContext(context);
               } else {
                   console.log('No context available');
               }
           });
       }

       // Display context in the side panel
       function displayContext(context) {
           const contextSection = document.getElementById('context-section');
           const contextContent = document.getElementById('context-content');
           
           if (!contextSection || !contextContent) {
               console.error('Context display elements not found');
               return;
           }

           // Show context section
           contextSection.style.display = 'block';

           // Format context for display
           let contextHtml = '<div style="margin-bottom: 15px;">';
           
           // Page info
           if (context.pageInfo) {
               contextHtml += '<div style="margin-bottom: 10px; padding: 8px; background: #e3f2fd; border-radius: 4px;">';
               contextHtml += '<strong>📄 Page Info:</strong><br>';
               contextHtml += `<strong>Title:</strong> ${context.pageInfo.title || 'N/A'}<br>`;
               contextHtml += `<strong>URL:</strong> ${context.pageInfo.url || 'N/A'}<br>`;
               contextHtml += `<strong>Domain:</strong> ${context.pageInfo.domain || 'N/A'}<br>`;
               contextHtml += `<strong>Time:</strong> ${context.pageInfo.timestamp || 'N/A'}`;
               contextHtml += '</div>';
           }

           // Textbox info
           if (context.textboxInfo) {
               contextHtml += '<div style="margin-bottom: 10px; padding: 8px; background: #f3e5f5; border-radius: 4px;">';
               contextHtml += '<strong>📝 Textbox Info:</strong><br>';
               contextHtml += `<strong>Type:</strong> ${context.textboxInfo.type || 'N/A'}<br>`;
               contextHtml += `<strong>Placeholder:</strong> ${context.textboxInfo.placeholder || 'N/A'}<br>`;
               contextHtml += `<strong>Name:</strong> ${context.textboxInfo.name || 'N/A'}<br>`;
               contextHtml += `<strong>ID:</strong> ${context.textboxInfo.id || 'N/A'}`;
               contextHtml += '</div>';
           }

           // Textbox context
           if (context.textboxContext) {
               contextHtml += '<div style="margin-bottom: 10px; padding: 8px; background: #e8f5e8; border-radius: 4px;">';
               contextHtml += '<strong>🔍 Textbox Context:</strong><br>';
               contextHtml += `<div style="white-space: pre-wrap; word-wrap: break-word;">${context.textboxContext}</div>`;
               contextHtml += '</div>';
           }

           // Conversation content
           if (context.conversation) {
               contextHtml += '<div style="margin-bottom: 10px; padding: 8px; background: #fff3e0; border-radius: 4px;">';
               contextHtml += '<strong>💬 Conversation:</strong><br>';
               contextHtml += `<div style="white-space: pre-wrap; word-wrap: break-word; max-height: 200px; overflow-y: auto;">${context.conversation}</div>`;
               contextHtml += '</div>';
           }

           contextHtml += '</div>';

           contextContent.innerHTML = contextHtml;
           console.log('Context displayed successfully');
       }

// Summarize context and add to text field
function summarizeContext() {
    console.log('Summarizing context...');
    
    // Get current context
    chrome.runtime.sendMessage({ 
        action: 'getContext' 
    }, (response) => {
        if (chrome.runtime.lastError) {
            console.error('Error getting context for summarization:', chrome.runtime.lastError);
            showStatusMessage('Error: Could not get context for summarization', true);
            return;
        }
        
        const context = response && response.context;
        if (!context) {
            showStatusMessage('No context available to summarize', true);
            return;
        }
        
        // Generate summary
        const summary = generateContextSummary(context);
        console.log('Generated summary:', summary);
        
        // Add summary to text field
        const textarea = document.getElementById('custom-text');
        if (textarea) {
            const currentText = textarea.value.trim();
            const newText = currentText ? `${currentText}\n\n--- Context Summary ---\n${summary}` : summary;
            textarea.value = newText;
            
            // Save the updated text
            saveText();
            
            showStatusMessage('Context summarized and added to text field!', false);
        } else {
            showStatusMessage('Error: Could not find text field', true);
        }
    });
}

// Generate a summary from the scraped context
function generateContextSummary(context) {
    let summary = '';
    
    // Add page information
    if (context.pageInfo) {
        summary += `Page: ${context.pageInfo.title || 'Untitled'}\n`;
        summary += `URL: ${context.pageInfo.url || 'Unknown'}\n`;
        if (context.pageInfo.domain) {
            summary += `Domain: ${context.pageInfo.domain}\n`;
        }
        summary += '\n';
    }
    
    // Add textbox information
    if (context.textboxInfo) {
        summary += `Textbox Context:\n`;
        summary += `- Type: ${context.textboxInfo.type || 'text'}\n`;
        if (context.textboxInfo.placeholder) {
            summary += `- Placeholder: ${context.textboxInfo.placeholder}\n`;
        }
        if (context.textboxInfo.name) {
            summary += `- Name: ${context.textboxInfo.name}\n`;
        }
        summary += '\n';
    }
    
    // Add conversation summary
    if (context.conversation) {
        const conversationText = context.conversation.trim();
        if (conversationText) {
            // Extract key points from conversation
            const sentences = conversationText.split(/[.!?]+/).filter(s => s.trim().length > 10);
            const keySentences = sentences.slice(0, 5); // Take first 5 meaningful sentences
            
            summary += `Conversation Summary:\n`;
            keySentences.forEach((sentence, index) => {
                summary += `${index + 1}. ${sentence.trim()}\n`;
            });
            summary += '\n';
        }
    }
    
    // Add textbox context summary
    if (context.textboxContext) {
        const contextText = context.textboxContext.trim();
        if (contextText) {
            // Extract key information around the textbox
            const words = contextText.split(/\s+/);
            const keyWords = words.filter(word => 
                word.length > 3 && 
                !['the', 'and', 'for', 'are', 'but', 'not', 'you', 'all', 'can', 'had', 'her', 'was', 'one', 'our', 'out', 'day', 'get', 'has', 'him', 'his', 'how', 'its', 'may', 'new', 'now', 'old', 'see', 'two', 'way', 'who', 'boy', 'did', 'man', 'oil', 'sit', 'try', 'use', 'why'].includes(word.toLowerCase())
            ).slice(0, 10);
            
            summary += `Key Context: ${keyWords.join(', ')}\n\n`;
        }
    }
    
    // Add timestamp
    summary += `Generated: ${new Date().toLocaleString()}`;
    
    return summary;
}

// Clear context
function clearContext() {
    const contextSection = document.getElementById('context-section');
    const contextContent = document.getElementById('context-content');
    
    if (contextSection) {
        contextSection.style.display = 'none';
    }
    
    if (contextContent) {
        contextContent.innerHTML = '<div id="context-loading">Loading context...</div>';
    }

    // Clear context from storage
    chrome.runtime.sendMessage({ 
        action: 'addContext', 
        context: null 
    }, (response) => {
        if (chrome.runtime.lastError) {
            console.error('Error clearing context:', chrome.runtime.lastError);
        } else {
            console.log('Context cleared successfully');
            showStatusMessage('Context cleared!', false);
        }
    });
}

       // AI Generate - Open ChatGPT in new window with automation
       function aiGenerate() {
           console.log('Starting ChatGPT window automation...');
           
           // Get current context
           chrome.runtime.sendMessage({ 
               action: 'getContext' 
           }, (response) => {
               if (chrome.runtime.lastError) {
                   console.error('Error getting context for AI generation:', chrome.runtime.lastError);
                   showStatusMessage('Error: Could not get context for AI generation', true);
                   return;
               }
               
               const context = response && response.context;
               if (!context) {
                   showStatusMessage('No context available for AI generation', true);
                   return;
               }
               
               // Generate context summary for ChatGPT
               const contextSummary = generateContextSummary(context);
               
               // Send to background script to open ChatGPT window
               chrome.runtime.sendMessage({ 
                   action: 'openChatGPTWindow', 
                   context: contextSummary 
               }, (response) => {
                   if (chrome.runtime.lastError) {
                       console.error('Error opening ChatGPT window:', chrome.runtime.lastError);
                       showStatusMessage('Error: Could not open ChatGPT window', true);
                   } else {
                       console.log('ChatGPT window opened successfully');
                       showStatusMessage('ChatGPT window opened! Context sent. Waiting for AI response...', false);
                       
                       // Show progress indicator
                       const statusDiv = document.getElementById('status-message');
                       if (statusDiv) {
                           statusDiv.innerHTML = '🔄 ChatGPT window opened! Sending context and waiting for response...';
                           statusDiv.style.display = 'block';
                       }
                   }
               });
           });
       }

       // AI Chat Functions
       function addAIMessage(message, isUser = false) {
           const messagesContainer = document.getElementById('ai-chat-messages');
           if (!messagesContainer) return;
           
           const messageDiv = document.createElement('div');
           messageDiv.className = 'ai-message';
           messageDiv.style.marginBottom = '10px';
           messageDiv.style.padding = '8px';
           messageDiv.style.borderRadius = '4px';
           messageDiv.style.backgroundColor = isUser ? '#e8f5e8' : '#e3f2fd';
           
           const sender = isUser ? 'You' : 'AI';
           messageDiv.innerHTML = `<strong>${sender}:</strong> ${message}`;
           
           messagesContainer.appendChild(messageDiv);
           messagesContainer.scrollTop = messagesContainer.scrollHeight;
       }
       
       function sendAIMessage() {
           const input = document.getElementById('ai-user-input');
           if (!input || !input.value.trim()) return;
           
           const message = input.value.trim();
           addAIMessage(message, true);
           input.value = '';
           
           // Generate AI response
           generateAIResponse(message);
       }
       
       function generateAIResponse(userMessage) {
           // Get current context
           chrome.runtime.sendMessage({ 
               action: 'getContext' 
           }, (response) => {
               if (chrome.runtime.lastError) {
                   console.error('Error getting context for AI response:', chrome.runtime.lastError);
                   addAIMessage('Sorry, I could not access the context. Please try again.', false);
                   return;
               }
               
               const context = response && response.context;
               let contextInfo = '';
               
               if (context) {
                   contextInfo = generateContextSummary(context);
               }
               
               // Generate AI response based on context and user message
               const aiResponse = generateSmartResponse(userMessage, contextInfo);
               addAIMessage(aiResponse, false);
               
               // Add response to text field
               const textarea = document.getElementById('custom-text');
               if (textarea) {
                   const currentText = textarea.value.trim();
                   const newText = currentText ? `${currentText}\n\n--- AI Response ---\n${aiResponse}` : aiResponse;
                   textarea.value = newText;
                   saveText();
               }
           });
       }
       
       function generateSmartResponse(userMessage, contextInfo) {
           // Simple AI-like response generation
           const responses = [
               `Based on your message "${userMessage}", here's a helpful response:`,
               `I understand you're asking about "${userMessage}". Here's what I suggest:`,
               `Great question! Regarding "${userMessage}", here's my recommendation:`,
               `Let me help you with "${userMessage}". Here's what I think:`
           ];
           
           let response = responses[Math.floor(Math.random() * responses.length)];
           
           if (contextInfo) {
               response += `\n\nContext Information:\n${contextInfo}\n\n`;
           }
           
           // Generate contextual response based on keywords
           if (userMessage.toLowerCase().includes('email') || userMessage.toLowerCase().includes('message')) {
               response += `I can help you draft a professional email or message. Based on the context, I suggest focusing on clarity and professionalism.`;
           } else if (userMessage.toLowerCase().includes('response') || userMessage.toLowerCase().includes('reply')) {
               response += `I can help you craft an appropriate response. Consider the tone and context of the conversation.`;
           } else if (userMessage.toLowerCase().includes('summary') || userMessage.toLowerCase().includes('summarize')) {
               response += `I can help you create a summary. Based on the available context, I'll extract the key points.`;
           } else {
               response += `I'm here to help you with your request. I can assist with writing, summarizing, or generating content based on the scraped context.`;
           }
           
           return response;
       }
       
       function clearAIChat() {
           const messagesContainer = document.getElementById('ai-chat-messages');
           if (messagesContainer) {
               messagesContainer.innerHTML = '<div class="ai-message" style="margin-bottom: 10px; padding: 8px; background: #e3f2fd; border-radius: 4px;"><strong>AI:</strong> Hello! I\'m your AI assistant. I can help you generate responses based on the scraped context. What would you like me to help you with?</div>';
           }
       }
       
       function closeAIChat() {
           const aiChatSection = document.getElementById('ai-chat-section');
           if (aiChatSection) {
               aiChatSection.style.display = 'none';
           }
       }
       
       // Listen for AI response from ChatGPT
       function listenForAIResponse() {
           chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
               if (request.action === 'aiResponse') {
                   console.log('Received AI response:', request.response);
                   
                   // Update status message
                   const statusDiv = document.getElementById('status-message');
                   if (statusDiv) {
                       statusDiv.innerHTML = '✅ AI response received! Adding to text field...';
                       statusDiv.style.display = 'block';
                   }
                   
                   // Add AI response to text field
                   const textarea = document.getElementById('custom-text');
                   if (textarea) {
                       const currentText = textarea.value.trim();
                       const aiResponse = request.response;
                       const newText = currentText ? `${currentText}\n\n--- AI Response ---\n${aiResponse}` : aiResponse;
                       textarea.value = newText;
                       
                       // Save the updated text
                       saveText();
                       
                       // Update status message
                       if (statusDiv) {
                           statusDiv.innerHTML = '✅ AI response received and added to text field!';
                           statusDiv.style.backgroundColor = '#e8f5e8';
                           statusDiv.style.color = '#2e7d32';
                           statusDiv.style.border = '1px solid #c8e6c9';
                       }
                       
                       showStatusMessage('AI response received and added to text field!', false);
                   } else {
                       showStatusMessage('Error: Could not find text field', true);
                   }
               }
           });
       }

// Load saved text
function loadSavedText() {
    console.log('Loading saved text...');
    
    // Send message to background script to get text
    chrome.runtime.sendMessage({ 
        action: 'getInsertText' 
    }, (response) => {
        if (chrome.runtime.lastError) {
            console.error('Error getting text from background:', chrome.runtime.lastError);
            return;
        }
        
        console.log('Loaded text from background:', response);
        const textarea = document.getElementById('custom-text');
        if (textarea) {
            if (response && response.text) {
                textarea.value = response.text;
                console.log('Text loaded into textarea:', response.text);
            } else {
                console.log('No saved text found, using default');
            }
        } else {
            console.error('Textarea not found for loading text');
        }
    });
}

// Initialize the side panel
function init() {
    // Set up button listeners
    const testButton = document.getElementById('test-button');
    const timeButton = document.getElementById('time-button');
    const saveButton = document.getElementById('save-text');
    const clearButton = document.getElementById('clear-text');
    
    if (testButton) {
        testButton.addEventListener('click', showMessage);
    }
    
    if (timeButton) {
        timeButton.addEventListener('click', updateTime);
    }
    
    if (saveButton) {
        saveButton.addEventListener('click', saveText);
    }
    
    if (clearButton) {
        clearButton.addEventListener('click', clearText);
    }
    
           // Set up context button listeners
           const clearContextButton = document.getElementById('clear-context');
           if (clearContextButton) {
               clearContextButton.addEventListener('click', clearContext);
           }
           
           const summarizeContextButton = document.getElementById('summarize-context');
           if (summarizeContextButton) {
               summarizeContextButton.addEventListener('click', summarizeContext);
           }
           
           const aiGenerateButton = document.getElementById('ai-generate');
           if (aiGenerateButton) {
               aiGenerateButton.addEventListener('click', aiGenerate);
           }
           
           // AI Chat button listeners
           const aiSendButton = document.getElementById('ai-send');
           if (aiSendButton) {
               aiSendButton.addEventListener('click', sendAIMessage);
           }
           
           const aiUserInput = document.getElementById('ai-user-input');
           if (aiUserInput) {
               aiUserInput.addEventListener('keypress', (e) => {
                   if (e.key === 'Enter') {
                       sendAIMessage();
                   }
               });
           }
           
           const aiGenerateResponseButton = document.getElementById('ai-generate-response');
           if (aiGenerateResponseButton) {
               aiGenerateResponseButton.addEventListener('click', () => {
                   generateAIResponse('Generate a response based on the context');
               });
           }
           
           const aiClearChatButton = document.getElementById('ai-clear-chat');
           if (aiClearChatButton) {
               aiClearChatButton.addEventListener('click', clearAIChat);
           }
           
           const aiCloseButton = document.getElementById('ai-close');
           if (aiCloseButton) {
               aiCloseButton.addEventListener('click', closeAIChat);
           }
    
           // Load saved text
           loadSavedText();
           
           // Load context
           loadContext();
           
           // Start AI response listener
           listenForAIResponse();
           
           // Start time updates
           updateTime();
           setInterval(updateTime, 1000);
           
           console.log('Side panel initialized');
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}