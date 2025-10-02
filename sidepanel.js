// Simple Side Panel JavaScript
// Created by: Muaaz Bin Saeed
console.log('Side panel loaded');

// Default AI prompt
const DEFAULT_AI_PROMPT = 'Summarize the following context and draft a reply. Give 1 reply.';

// Smart Button Management
class SmartButton {
    constructor(buttonId) {
        this.button = document.getElementById(buttonId);
        this.originalText = this.button ? this.button.textContent : '';
        this.originalClass = this.button ? this.button.className : '';
    }
    
    setLoading(text = 'Loading...') {
        if (!this.button) return;
        this.button.disabled = true;
        this.button.classList.add('loading');
        this.button.textContent = text;
    }
    
    setSuccess(text = 'Success!') {
        if (!this.button) return;
        this.button.disabled = false;
        this.button.classList.remove('loading');
        this.button.classList.add('success');
        this.button.textContent = text;
        
        setTimeout(() => {
            this.reset();
        }, 2000);
    }
    
    setError(text = 'Error!') {
        if (!this.button) return;
        this.button.disabled = false;
        this.button.classList.remove('loading');
        this.button.classList.add('error');
        this.button.textContent = text;
        
        setTimeout(() => {
            this.reset();
        }, 2000);
    }
    
    reset() {
        if (!this.button) return;
        this.button.disabled = false;
        this.button.className = this.originalClass;
        this.button.textContent = this.originalText;
    }
    
    setEnabled(enabled) {
        if (!this.button) return;
        this.button.disabled = !enabled;
    }
    
    setText(text) {
        if (!this.button) return;
        this.button.textContent = text;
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
    
    const saveButton = new SmartButton('save-text');
    saveButton.setLoading('💾 Saving...');
    
    // Send message to background script to save text
    chrome.runtime.sendMessage({ 
        action: 'saveInsertText', 
        text: text 
    }, (response) => {
        if (chrome.runtime.lastError) {
            console.error('Error sending message to background:', chrome.runtime.lastError);
            saveButton.setError('❌ Error');
            showMessage('Error: Could not communicate with background script!');
        } else if (response && response.success) {
            console.log('Text saved successfully:', text);
            saveButton.setSuccess('✅ Saved');
            showMessage('Text saved successfully! (Using memory storage)');
            
            // Notify all content scripts about the text update
            notifyContentScripts(text);
        } else {
            console.error('Error saving text:', response);
            saveButton.setError('❌ Error');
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
    chrome.runtime.sendMessage({ 
        action: 'broadcastTextUpdate', 
        text: text 
    }, (response) => {
        if (chrome.runtime.lastError) {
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
    const clearButton = new SmartButton('clear-text');
    
    if (textarea.value.trim()) {
        clearButton.setLoading('🗑️ Clearing...');
        textarea.value = '';
        saveText(); // Save empty text
        clearButton.setSuccess('✅ Cleared');
    } else {
        clearButton.setText('Already Empty');
        setTimeout(() => clearButton.reset(), 1500);
    }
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

       // Context editing functions
       function editContext() {
           const contextContent = document.getElementById('context-content');
           const contextEditor = document.getElementById('context-editor');
           const editButton = document.getElementById('edit-context');
           const saveButton = document.getElementById('save-context');
           const cancelButton = document.getElementById('cancel-edit');
           
           if (!contextContent || !contextEditor) {
               console.error('Context editing elements not found');
               return;
           }
           
           // Get current context
           chrome.runtime.sendMessage({ 
               action: 'getContext' 
           }, (response) => {
               if (chrome.runtime.lastError) {
                   console.error('Error getting context for editing:', chrome.runtime.lastError);
                   showStatusMessage('Error: Could not get context for editing', true);
                   return;
               }
               
               const context = response && response.context;
               if (!context) {
                   showStatusMessage('No context available to edit', true);
                   return;
               }
               
               // Convert context to editable text
               const editableText = convertContextToEditableText(context);
               
               // Hide display, show editor
               contextContent.style.display = 'none';
               contextEditor.style.display = 'block';
               contextEditor.value = editableText;
               
               // Show/hide buttons
               editButton.style.display = 'none';
               saveButton.style.display = 'inline-block';
               cancelButton.style.display = 'inline-block';
               
               // Focus editor
               contextEditor.focus();
               
               console.log('Context editing mode enabled');
           });
       }
       
       function saveEditedContext() {
           const contextEditor = document.getElementById('context-editor');
           const contextContent = document.getElementById('context-content');
           const editButton = document.getElementById('edit-context');
           const saveButton = document.getElementById('save-context');
           const cancelButton = document.getElementById('cancel-edit');
           
           if (!contextEditor) {
               console.error('Context editor not found');
               return;
           }
           
           const editedText = contextEditor.value.trim();
           if (!editedText) {
               showStatusMessage('Please enter some context text', true);
               return;
           }
           
           // Convert edited text back to context object
           const editedContext = convertEditableTextToContext(editedText);
           
           // Save edited context
           chrome.runtime.sendMessage({ 
               action: 'addContext', 
               context: editedContext 
           }, (response) => {
               if (chrome.runtime.lastError) {
                   console.error('Error saving edited context:', chrome.runtime.lastError);
                   showStatusMessage('Error: Could not save edited context', true);
                   return;
               }
               
               // Update display with edited context
               displayContext(editedContext);
               
               // Hide editor, show display
               contextEditor.style.display = 'none';
               contextContent.style.display = 'block';
               
               // Show/hide buttons
               editButton.style.display = 'inline-block';
               saveButton.style.display = 'none';
               cancelButton.style.display = 'none';
               
               showStatusMessage('✅ Context edited and saved successfully!', false);
               console.log('Context edited and saved successfully');
           });
       }
       
       function cancelEditContext() {
           const contextContent = document.getElementById('context-content');
           const contextEditor = document.getElementById('context-editor');
           const editButton = document.getElementById('edit-context');
           const saveButton = document.getElementById('save-context');
           const cancelButton = document.getElementById('cancel-edit');
           
           // Hide editor, show display
           contextEditor.style.display = 'none';
           contextContent.style.display = 'block';
           
           // Show/hide buttons
           editButton.style.display = 'inline-block';
           saveButton.style.display = 'none';
           cancelButton.style.display = 'none';
           
           console.log('Context editing cancelled');
       }
       
       // Convert context object to editable text
       function convertContextToEditableText(context) {
           let text = '';
           
           if (context.pageInfo) {
               text += `=== PAGE INFO ===\n`;
               text += `Title: ${context.pageInfo.title || 'N/A'}\n`;
               text += `URL: ${context.pageInfo.url || 'N/A'}\n`;
               text += `Domain: ${context.pageInfo.domain || 'N/A'}\n`;
               text += `Time: ${context.pageInfo.timestamp || 'N/A'}\n\n`;
           }
           
           if (context.textboxInfo) {
               text += `=== TEXTBOX INFO ===\n`;
               text += `Type: ${context.textboxInfo.type || 'N/A'}\n`;
               text += `Placeholder: ${context.textboxInfo.placeholder || 'N/A'}\n`;
               text += `Name: ${context.textboxInfo.name || 'N/A'}\n`;
               text += `ID: ${context.textboxInfo.id || 'N/A'}\n\n`;
           }
           
           if (context.textboxContext) {
               text += `=== TEXTBOX CONTEXT ===\n`;
               text += `${context.textboxContext}\n\n`;
           }
           
           if (context.conversation) {
               text += `=== CONVERSATION ===\n`;
               text += `${context.conversation}\n\n`;
           }
           
           return text.trim();
       }
       
       // Convert editable text back to context object
       function convertEditableTextToContext(text) {
           const lines = text.split('\n');
           const context = {
               pageInfo: {},
               textboxInfo: {},
               textboxContext: '',
               conversation: ''
           };
           
           let currentSection = '';
           let sectionContent = [];
           
           for (const line of lines) {
               if (line.startsWith('=== ') && line.endsWith(' ===')) {
                   // Process previous section
                   if (currentSection && sectionContent.length > 0) {
                       const content = sectionContent.join('\n').trim();
                       switch (currentSection) {
                           case 'PAGE INFO':
                               parsePageInfo(content, context);
                               break;
                           case 'TEXTBOX INFO':
                               parseTextboxInfo(content, context);
                               break;
                           case 'TEXTBOX CONTEXT':
                               context.textboxContext = content;
                               break;
                           case 'CONVERSATION':
                               context.conversation = content;
                               break;
                       }
                   }
                   
                   // Start new section
                   currentSection = line.replace(/=== | ===/g, '');
                   sectionContent = [];
               } else if (line.trim()) {
                   sectionContent.push(line);
               }
           }
           
           // Process last section
           if (currentSection && sectionContent.length > 0) {
               const content = sectionContent.join('\n').trim();
               switch (currentSection) {
                   case 'PAGE INFO':
                       parsePageInfo(content, context);
                       break;
                   case 'TEXTBOX INFO':
                       parseTextboxInfo(content, context);
                       break;
                   case 'TEXTBOX CONTEXT':
                       context.textboxContext = content;
                       break;
                   case 'CONVERSATION':
                       context.conversation = content;
                       break;
               }
           }
           
           return context;
       }
       
       // Parse page info from text
       function parsePageInfo(content, context) {
           const lines = content.split('\n');
           for (const line of lines) {
               const [key, ...valueParts] = line.split(': ');
               const value = valueParts.join(': ').trim();
               if (value && value !== 'N/A') {
                   switch (key.trim()) {
                       case 'Title':
                           context.pageInfo.title = value;
                           break;
                       case 'URL':
                           context.pageInfo.url = value;
                           break;
                       case 'Domain':
                           context.pageInfo.domain = value;
                           break;
                       case 'Time':
                           context.pageInfo.timestamp = value;
                           break;
                   }
               }
           }
       }
       
       // Parse textbox info from text
       function parseTextboxInfo(content, context) {
           const lines = content.split('\n');
           for (const line of lines) {
               const [key, ...valueParts] = line.split(': ');
               const value = valueParts.join(': ').trim();
               if (value && value !== 'N/A') {
                   switch (key.trim()) {
                       case 'Type':
                           context.textboxInfo.type = value;
                           break;
                       case 'Placeholder':
                           context.textboxInfo.placeholder = value;
                           break;
                       case 'Name':
                           context.textboxInfo.name = value;
                           break;
                       case 'ID':
                           context.textboxInfo.id = value;
                           break;
                   }
               }
           }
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

       // Generate AI response using ChatGPT
       function generateAIResponse() {
           console.log('Generating AI response...');
           
           const aiGenerateButton = new SmartButton('ai-generate');
           
           // Check if already processing
           if (aiGenerateButton.button && aiGenerateButton.button.disabled) {
               console.log('AI generation already in progress');
               showStatusMessage('AI generation already in progress...', true);
               return;
           }
           
           aiGenerateButton.setLoading('🤖 Generating...');
           
           // Get current context
           chrome.runtime.sendMessage({ 
               action: 'getContext' 
           }, (response) => {
               if (chrome.runtime.lastError) {
                   console.error('Error getting context for AI generation:', chrome.runtime.lastError);
                   aiGenerateButton.setError('❌ Error');
                   showStatusMessage('Error: Could not get context for AI generation', true);
                   return;
               }
               
               const context = response && response.context;
               if (!context) {
                   aiGenerateButton.setError('❌ No Context');
                   showStatusMessage('No context available for AI generation', true);
                   return;
               }
               
               // Prepare context text
               const contextText = prepareContextForAI(context);
               console.log('Prepared context for AI:', contextText);
               
               // Open ChatGPT and send context
               chrome.runtime.sendMessage({ 
                   action: 'openChatGPT', 
                   context: contextText 
               }, (response) => {
                   if (chrome.runtime.lastError) {
                       console.error('Error opening ChatGPT:', chrome.runtime.lastError);
                       aiGenerateButton.setError('❌ Error');
                       showStatusMessage('Error: Could not open ChatGPT', true);
                       return;
                   }
                   
                   if (response && response.success) {
                       aiGenerateButton.setText('🤖 Processing...');
                       showStatusMessage('ChatGPT opened! AI response will be captured automatically...', false);
                       
                       // Listen for AI response
                       listenForAIResponse();
                   } else {
                       const errorMsg = response && response.error ? response.error : 'Unknown error';
                       aiGenerateButton.setError('❌ Error');
                       showStatusMessage(`Error: ${errorMsg}`, true);
                       
                       if (response && response.needsLogin) {
                           showStatusMessage('Please log in to ChatGPT first, then try again', true);
                       }
                   }
               });
           });
       }

       // Prepare context for AI
       function prepareContextForAI(context) {
           // Get the current AI prompt from the textarea
           const aiPromptTextarea = document.getElementById('ai-prompt');
           const customPrompt = aiPromptTextarea ? aiPromptTextarea.value.trim() : DEFAULT_AI_PROMPT;
           
           let contextText = customPrompt + '\n\n'; // Use user-defined prompt
           
           // Add page information
           if (context.pageInfo) {
               contextText += `Page: ${context.pageInfo.title || 'Untitled'}\n`;
               contextText += `URL: ${context.pageInfo.url || 'Unknown'}\n`;
               if (context.pageInfo.domain) {
                   contextText += `Domain: ${context.pageInfo.domain}\n`;
               }
               contextText += '\n';
           }
           
           // Add textbox information
           if (context.textboxInfo) {
               contextText += `Textbox Context:\n`;
               contextText += `- Type: ${context.textboxInfo.type || 'text'}\n`;
               if (context.textboxInfo.placeholder) {
                   contextText += `- Placeholder: ${context.textboxInfo.placeholder}\n`;
               }
               if (context.textboxInfo.name) {
                   contextText += `- Name: ${context.textboxInfo.name}\n`;
               }
               contextText += '\n';
           }
           
           // Add conversation content
           if (context.conversation) {
               contextText += `Conversation:\n${context.conversation}\n\n`;
           }
           
           // Add textbox context
           if (context.textboxContext) {
               contextText += `Additional Context:\n${context.textboxContext}\n\n`;
           }
           
           return contextText.trim();
       }

// Listen for AI response
function listenForAIResponse() {
    console.log('Setting up AI response listener...');
    
    const aiGenerateButton = new SmartButton('ai-generate');
    
    const listener = (request, sender, sendResponse) => {
        console.log('Received message in sidepanel:', request);
        
        if (request.action === 'aiResponse') {
            console.log('Received AI response:', request.response);
            
            // Add AI response to text field
            const textarea = document.getElementById('custom-text');
            if (textarea) {
                const currentText = textarea.value.trim();
                const newText = currentText ? `${currentText}\n\n--- AI Response ---\n${request.response}` : request.response;
                textarea.value = newText;
                
                // Save the updated text
                saveText();
                
                aiGenerateButton.setSuccess('✅ Complete');
                showStatusMessage('AI response added to text field!', false);
                console.log('AI response successfully added to text field');
            } else {
                console.error('Textarea not found for AI response');
                aiGenerateButton.setError('❌ Error');
                showStatusMessage('Error: Could not find text field for AI response', true);
            }
            
            // Remove listener
            chrome.runtime.onMessage.removeListener(listener);
        }
    };
    
    chrome.runtime.onMessage.addListener(listener);
    
    // Set timeout to remove listener
    setTimeout(() => {
        console.log('Removing AI response listener due to timeout');
        chrome.runtime.onMessage.removeListener(listener);
        aiGenerateButton.setError('❌ Timeout');
        showStatusMessage('AI response timeout - please try again', true);
    }, 60000); // 60 seconds timeout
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

       // AI Prompt Management Functions
       function saveAIPrompt() {
           const aiPromptTextarea = document.getElementById('ai-prompt');
           if (!aiPromptTextarea) {
               console.error('AI prompt textarea not found');
               return;
           }
           
           const prompt = aiPromptTextarea.value.trim();
           console.log('Saving AI prompt:', prompt);
           
           const savePromptButton = new SmartButton('save-prompt');
           savePromptButton.setLoading('💾 Saving...');
           
           // Save to storage
           chrome.runtime.sendMessage({ 
               action: 'saveAIPrompt', 
               prompt: prompt 
           }, (response) => {
               if (chrome.runtime.lastError) {
                   console.error('Error saving AI prompt:', chrome.runtime.lastError);
                   savePromptButton.setError('❌ Error');
                   showPromptStatus('Error: Could not save AI prompt', 'error');
               } else if (response && response.success) {
                   console.log('AI prompt saved successfully');
                   savePromptButton.setSuccess('✅ Saved');
                   showPromptStatus('✅ AI prompt saved successfully!', 'success');
               } else {
                   console.error('Error saving AI prompt:', response);
                   savePromptButton.setError('❌ Error');
                   showPromptStatus('Error: Could not save AI prompt', 'error');
               }
           });
       }

       // Show prompt status message
       function showPromptStatus(message, type = 'info') {
           const statusDiv = document.getElementById('prompt-status');
           if (!statusDiv) return;
           
           statusDiv.textContent = message;
           statusDiv.style.display = 'block';
           
           // Set colors based on type
           switch (type) {
               case 'success':
                   statusDiv.style.backgroundColor = '#e8f5e8';
                   statusDiv.style.color = '#2e7d32';
                   statusDiv.style.border = '1px solid #c8e6c9';
                   break;
               case 'error':
                   statusDiv.style.backgroundColor = '#ffebee';
                   statusDiv.style.color = '#c62828';
                   statusDiv.style.border = '1px solid #ffcdd2';
                   break;
               case 'info':
               default:
                   statusDiv.style.backgroundColor = '#e3f2fd';
                   statusDiv.style.color = '#1976d2';
                   statusDiv.style.border = '1px solid #bbdefb';
                   break;
           }
           
           // Auto-hide after 3 seconds for success/info messages
           if (type === 'success' || type === 'info') {
               setTimeout(() => {
                   statusDiv.style.display = 'none';
               }, 3000);
           }
       }

       function resetAIPrompt() {
           const aiPromptTextarea = document.getElementById('ai-prompt');
           const resetButton = new SmartButton('reset-prompt');
           
           if (aiPromptTextarea) {
               if (aiPromptTextarea.value.trim() !== DEFAULT_AI_PROMPT) {
                   resetButton.setLoading('🔄 Resetting...');
                   aiPromptTextarea.value = DEFAULT_AI_PROMPT;
                   resetButton.setSuccess('✅ Reset');
                   showPromptStatus('🔄 AI prompt reset to default', 'info');
               } else {
                   resetButton.setText('Already Default');
                   setTimeout(() => resetButton.reset(), 1500);
               }
           }
       }

       function previewAIPrompt() {
           const aiPromptTextarea = document.getElementById('ai-prompt');
           if (!aiPromptTextarea) {
               console.error('AI prompt textarea not found');
               return;
           }
           
           const prompt = aiPromptTextarea.value.trim();
           if (!prompt) {
               showPromptStatus('Please enter a prompt to preview', 'error');
               return;
           }
           
           // Get current context for preview
           chrome.runtime.sendMessage({ 
               action: 'getContext' 
           }, (response) => {
               if (chrome.runtime.lastError) {
                   console.error('Error getting context for preview:', chrome.runtime.lastError);
                   showStatusMessage('Error: Could not get context for preview', true);
                   return;
               }
               
               const context = response && response.context;
               if (!context) {
                   showPromptStatus('No context available for preview. Please scrape context first.', 'error');
                   return;
               }
               
               // Prepare preview
               const previewText = prepareContextForAI(context);
               
               // Show preview in a modal or alert
               const previewWindow = window.open('', '_blank', 'width=800,height=600,scrollbars=yes,resizable=yes');
               previewWindow.document.write(`
                   <html>
                   <head>
                       <title>AI Prompt Preview</title>
                       <style>
                           body { font-family: Arial, sans-serif; margin: 20px; line-height: 1.6; }
                           .preview-container { max-width: 800px; margin: 0 auto; }
                           .prompt-section { background: #e3f2fd; padding: 15px; border-radius: 5px; margin-bottom: 20px; }
                           .context-section { background: #f5f5f5; padding: 15px; border-radius: 5px; white-space: pre-wrap; }
                           h1 { color: #1976d2; }
                           h2 { color: #424242; }
                       </style>
                   </head>
                   <body>
                       <div class="preview-container">
                           <h1>🤖 AI Prompt Preview</h1>
                           <h2>Your Custom Prompt:</h2>
                           <div class="prompt-section">${prompt}</div>
                           <h2>Full Context to be Sent:</h2>
                           <div class="context-section">${previewText}</div>
                       </div>
                   </body>
                   </html>
               `);
               previewWindow.document.close();
               
               showPromptStatus('👁️ Preview opened in new window', 'success');
           });
       }

       function loadAIPrompt() {
           console.log('Loading AI prompt...');
           
           chrome.runtime.sendMessage({ 
               action: 'getAIPrompt' 
           }, (response) => {
               if (chrome.runtime.lastError) {
                   console.error('Error getting AI prompt:', chrome.runtime.lastError);
                   return;
               }
               
               const aiPromptTextarea = document.getElementById('ai-prompt');
               if (aiPromptTextarea) {
                   if (response && response.prompt) {
                       aiPromptTextarea.value = response.prompt;
                       console.log('AI prompt loaded:', response.prompt);
                   } else {
                       aiPromptTextarea.value = DEFAULT_AI_PROMPT;
                       console.log('Using default AI prompt');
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
               aiGenerateButton.addEventListener('click', generateAIResponse);
           }
           
           // Set up AI prompt button listeners
           const savePromptButton = document.getElementById('save-prompt');
           if (savePromptButton) {
               savePromptButton.addEventListener('click', saveAIPrompt);
           }
           
           const resetPromptButton = document.getElementById('reset-prompt');
           if (resetPromptButton) {
               resetPromptButton.addEventListener('click', resetAIPrompt);
           }
           
           const previewPromptButton = document.getElementById('preview-prompt');
           if (previewPromptButton) {
               previewPromptButton.addEventListener('click', previewAIPrompt);
           }
           
           // Set up context editing button listeners
           const editContextButton = document.getElementById('edit-context');
           if (editContextButton) {
               editContextButton.addEventListener('click', editContext);
           }
           
           const saveContextButton = document.getElementById('save-context');
           if (saveContextButton) {
               saveContextButton.addEventListener('click', saveEditedContext);
           }
           
           const cancelEditButton = document.getElementById('cancel-edit');
           if (cancelEditButton) {
               cancelEditButton.addEventListener('click', cancelEditContext);
           }
           
           // Load saved text
           loadSavedText();
           
           // Load context
           loadContext();
           
           // Load AI prompt
           loadAIPrompt();
    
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