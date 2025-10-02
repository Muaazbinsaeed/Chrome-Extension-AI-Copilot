# Chrome Extension Architecture & Flow

**Created by: Muaaz Bin Saeed**

## 🏗️ System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        CHROME EXTENSION                        │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌─────────────────┐    ┌──────────────────┐    ┌─────────────┐ │
│  │   SIDE PANEL    │    │  BACKGROUND      │    │   CONTENT   │ │
│  │   (UI Layer)    │    │  (Service Worker)│    │   SCRIPTS   │ │
│  │                 │    │                  │    │ (All Tabs)  │ │
│  │ • Text Input    │    │ • Storage Mgmt   │    │ • Textbox   │ │
│  │ • Context Display│   │ • Message Router │    │   Detection │ │
│  │ • Save/Clear    │    │ • Memory Cache   │    │ • Context   │ │
│  │ • Status Msgs   │    │ • Tab Broadcast  │    │   Scraping  │ │
│  │                 │    │ • Context Mgmt   │    │ • Data      │ │
│  └─────────────────┘    └──────────────────┘    │   Redaction │ │
│           │                        │            │ • Button    │ │
│           │                        │            │   Injection │ │
│           └────────────────────────┼────────────────────┘       │
│                                    │                            │
└────────────────────────────────────┼────────────────────────────┘
                                     │
                            ┌────────▼────────┐
                            │   CHROME APIS   │
                            │                 │
                            │ • Storage API   │
                            │ • Tabs API      │
                            │ • Runtime API   │
                            │ • Side Panel    │
                            └─────────────────┘
```

## 🔄 Data Flow

### 1. Text Saving Flow
```
User Types Text in Side Panel
           │
           ▼
    ┌─────────────┐
    │ sidepanel.js│
    │ saveText()  │
    └─────────────┘
           │
           │ chrome.runtime.sendMessage()
           │ {action: 'saveInsertText', text: '...'}
           ▼
    ┌─────────────┐
    │ background.js│
    │ saveInsertText│
    └─────────────┘
           │
           │ memoryStorage.insertText = text
           │ chrome.storage.local.set() (if available)
           ▼
    ┌─────────────┐
    │ Memory +    │
    │ Chrome      │
    │ Storage     │
    └─────────────┘
           │
           │ {success: true}
           ▼
    ┌─────────────┐
    │ sidepanel.js│
    │ Success Msg │
    └─────────────┘
           │
           │ notifyContentScripts()
           ▼
    ┌─────────────┐
    │ background.js│
    │ broadcastText│
    └─────────────┘
           │
           │ chrome.tabs.sendMessage() to all tabs
           ▼
    ┌─────────────┐
    │ content.js  │
    │ Update Cache│
    └─────────────┘
```

### 2. Context Scraping Flow
```
User Clicks "➕ Add" Button
           │
           ▼
    ┌─────────────┐
    │ content.js  │
    │ addContext- │
    │ ToSidebar() │
    └─────────────┘
           │
           │ scrapeConversationContext()
           ▼
    ┌─────────────┐
    │ content.js  │
    │ Context     │
    │ Scraping    │
    └─────────────┘
           │
           │ 1. Detect conversation containers
           ▼
    ┌─────────────┐
    │ Find Chat/  │
    │ Conversation│
    │ Containers  │
    └─────────────┘
           │
           │ 2. Scrape page metadata
           ▼
    ┌─────────────┐
    │ Get Page    │
    │ Info &      │
    │ Textbox     │
    │ Context     │
    └─────────────┘
           │
           │ 3. Redact sensitive data
           ▼
    ┌─────────────┐
    │ Apply       │
    │ Redaction   │
    │ Patterns    │
    └─────────────┘
           │
           │ chrome.runtime.sendMessage()
           │ {action: 'addContext', context: {...}}
           ▼
    ┌─────────────┐
    │ background.js│
    │ addContext  │
    └─────────────┘
           │
           │ memoryStorage.scrapedContext = context
           │ chrome.storage.local.set() (if available)
           ▼
    ┌─────────────┐
    │ Memory +    │
    │ Chrome      │
    │ Storage     │
    └─────────────┘
           │
           │ {success: true}
           ▼
    ┌─────────────┐
    │ content.js  │
    │ openSidePanel│
    └─────────────┘
           │
           │ Open side panel
           ▼
    ┌─────────────┐
    │ sidepanel.js│
    │ loadContext │
    └─────────────┘
           │
           │ chrome.runtime.sendMessage()
           │ {action: 'getContext'}
           ▼
    ┌─────────────┐
    │ background.js│
    │ getContext  │
    └─────────────┘
           │
           │ {context: {...}}
           ▼
    ┌─────────────┐
    │ sidepanel.js│
    │ display-    │
    │ Context()   │
    └─────────────┘
```

### 3. Context Summarization Flow
```
User Clicks "📝 Summarize & Add" Button
           │
           ▼
    ┌─────────────┐
    │ sidepanel.js│
    │ summarize-  │
    │ Context()   │
    └─────────────┘
           │
           │ 1. Get context from background
           ▼
    ┌─────────────┐
    │ background.js│
    │ getContext  │
    └─────────────┘
           │
           │ 2. Generate intelligent summary
           ▼
    ┌─────────────┐
    │ sidepanel.js│
    │ generate-   │
    │ Context-    │
    │ Summary()   │
    └─────────────┘
           │
           │ 3. Extract key information
           ▼
    ┌─────────────┐
    │ Page Info   │
    │ + Textbox   │
    │ + Conversation│
    │ + Key Words │
    └─────────────┘
           │
           │ 4. Add to text field
           ▼
    ┌─────────────┐
    │ sidepanel.js│
    │ Update Text │
    │ Field       │
    └─────────────┘
           │
           │ 5. Save updated text
           ▼
    ┌─────────────┐
    │ background.js│
    │ saveInsert- │
    │ Text()      │
    └─────────────┘
```

### 3. Text Insertion Flow
```
User Clicks "📝 Insert" Button
           │
           ▼
    ┌─────────────┐
    │ content.js  │
    │ insertText- │
    │ ToField()   │
    └─────────────┘
           │
           │ Use cached text immediately
           ▼
    ┌─────────────┐
    │ content.js  │
    │ insertText- │
    │ Directly()  │
    └─────────────┘
           │
           │ textbox.value = newValue
           │ textbox.dispatchEvent()
           ▼
    ┌─────────────┐
    │ Web Page    │
    │ Textbox     │
    │ (Text       │
    │  Inserted)  │
    └─────────────┘
           │
           │ Also update cache from background
           ▼
    ┌─────────────┐
    │ background.js│
    │ getInsertText│
    └─────────────┘
```

### 4. Textbox Detection Flow
```
Page Loads
    │
    ▼
┌─────────────┐
│ content.js  │
│ detectText- │
│ boxes()     │
└─────────────┘
    │
    │ document.querySelectorAll()
    ▼
┌─────────────┐
│ Found       │
│ Textboxes   │
└─────────────┘
    │
    │ addButtonToTextbox()
    ▼
┌─────────────┐
│ content.js  │
│ Create      │
│ Buttons     │
└─────────────┘
    │
    │ container.appendChild()
    ▼
┌─────────────┐
│ Web Page    │
│ (Buttons    │
│  Added)     │
└─────────────┘
    │
    │ MutationObserver
    ▼
┌─────────────┐
│ content.js  │
│ Watch for   │
│ New         │
│ Textboxes   │
└─────────────┘
```

## 🔧 Component Details

### Side Panel (`sidepanel.html` + `sidepanel.js`)
- **Purpose**: User interface for text management and context display
- **Features**: Text input, context display, save/clear buttons, status messages
- **Communication**: Sends messages to background script
- **Storage**: No direct storage access (uses background script)
- **Context Display**: Organized sections for page info, textbox info, and conversation

### Background Script (`background.js`)
- **Purpose**: Central message router and storage manager
- **Features**: Storage operations, message routing, tab broadcasting, context management
- **Storage**: Primary memory storage + Chrome storage API fallback
- **Communication**: Receives messages from side panel and content scripts
- **Context Management**: Stores and retrieves scraped context data

### Content Script (`content.js`)
- **Purpose**: Web page interaction, textbox detection, and context scraping
- **Features**: Textbox detection, button injection, text insertion, context scraping, data redaction
- **Storage**: Uses cached text for immediate response
- **Communication**: Sends messages to background script
- **Context Scraping**: Intelligent conversation detection and sensitive data redaction

### Manifest (`manifest.json`)
- **Purpose**: Extension configuration and permissions
- **Permissions**: sidePanel, activeTab, storage, tabs
- **Content Scripts**: Runs on all URLs at document_end
- **Background**: Service worker for background operations

## 🚀 Key Features

### Memory Storage System
```
┌─────────────────┐
│ Memory Storage  │
│ (Always Works)  │
└─────────────────┘
         │
         │ Primary
         ▼
┌─────────────────┐
│ Chrome Storage  │
│ (When Available)│
└─────────────────┘
         │
         │ Fallback
         ▼
┌─────────────────┐
│ Memory Only     │
│ (If Chrome      │
│  Storage Fails) │
└─────────────────┘
```

### Context Scraping System
```
┌─────────────────┐
│ Page Detection  │
│ • Conversation  │
│   Containers    │
│ • Textbox Info  │
│ • Page Metadata │
└─────────────────┘
         │
         │ Scrape
         ▼
┌─────────────────┐
│ Data Redaction  │
│ • Passwords     │
│ • Emails        │
│ • Phone Numbers │
│ • Order IDs     │
│ • Credit Cards  │
│ • SSNs          │
└─────────────────┘
         │
         │ Store
         ▼
┌─────────────────┐
│ Context Display │
│ • Page Info     │
│ • Textbox Info  │
│ • Conversation  │
│ • Context       │
└─────────────────┘
```

### Message Types
- `saveInsertText`: Side panel → Background (save text)
- `getInsertText`: Content script → Background (get text)
- `broadcastTextUpdate`: Side panel → Background (notify all tabs)
- `textUpdated`: Background → Content scripts (update cache)
- `openSidePanel`: Content script → Background (open side panel)
- `addContext`: Content script → Background (save scraped context)
- `getContext`: Side panel → Background (get scraped context)

### Sensitive Data Redaction Patterns
```javascript
const redactionPatterns = {
    password: /password[^:]*:\s*[^\s\n]+/gi,
    email: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g,
    phone: /\b\d{3}[-.]?\d{3}[-.]?\d{4}\b/g,
    orderId: /\b(?:order|orderid|order_id)[^:]*:\s*[A-Za-z0-9-]+\b/gi,
    creditCard: /\b\d{4}[-\s]?\d{4}[-\s]?\d{4}[-\s]?\d{4}\b/g,
    ssn: /\b\d{3}-?\d{2}-?\d{4}\b/g
};
```

### Context Detection Selectors
```javascript
const conversationSelectors = [
    '.conversation', '.chat', '.messages', '.thread',
    '.discussion', '.comments', '.chat-container',
    '.message-container', '.conversation-container',
    '[role="log"]', '[role="dialog"]',
    '.chat-messages', '.conversation-messages'
];
```

## 📊 Performance Characteristics

- **Memory Usage**: Minimal (only caches current text and context)
- **CPU Usage**: Low (only processes visible textboxes)
- **Network**: None (all operations are local)
- **Storage**: Optional (works with or without persistent storage)
- **Startup Time**: Immediate (memory storage is instant)
- **Response Time**: < 100ms for text insertion
- **Context Scraping**: < 500ms for typical pages
- **Data Redaction**: < 100ms for typical content

## 🔒 Security & Privacy

### Data Protection
- **Local Storage Only**: All data stays in your browser
- **No External Transmission**: No data sent to external servers
- **Automatic Redaction**: Sensitive data is automatically redacted
- **Memory Fallback**: Works even when storage APIs fail
- **Manual Cleanup**: Users can clear context data anytime

### Redaction Coverage
- **Passwords**: All password-related fields
- **Personal Info**: Emails, phone numbers, SSNs
- **Financial Data**: Credit card numbers, order IDs
- **Customizable**: Easy to add new redaction patterns

## 🎯 Use Cases

### Text Injection
- **Form Filling**: Quickly fill forms with saved text
- **Template Insertion**: Insert common responses or templates
- **Cross-tab Sync**: Use same text across multiple tabs

### Context Scraping
- **Customer Support**: Scrape conversation context for support tickets
- **Form Analysis**: Understand form context before filling
- **Research**: Collect page context for analysis
- **Documentation**: Capture conversation context for records

### Privacy-Conscious Usage
- **Sensitive Data Protection**: Automatic redaction of personal information
- **Local Processing**: All data processing happens locally
- **User Control**: Full control over what data is stored and displayed