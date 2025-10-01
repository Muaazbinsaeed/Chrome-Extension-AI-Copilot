# Chrome Extension Architecture & Flow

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
│  │ • Save/Clear    │    │ • Message Router │    │   Detection │ │
│  │ • Status Msgs   │    │ • Memory Cache   │    │ • Button    │ │
│  │                 │    │ • Tab Broadcast  │    │   Injection │ │
│  └─────────────────┘    └──────────────────┘    │ • Text      │ │
│           │                        │            │   Insertion │ │
│           │                        │            └─────────────┘ │
│           │                        │                    │       │
│           │                        │                    │       │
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

### 2. Text Insertion Flow
```
User Clicks Insert Button
           │
           ▼
    ┌─────────────┐
    │ content.js  │
    │ insertText()│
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

### 3. Textbox Detection Flow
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
- **Purpose**: User interface for text management
- **Features**: Text input, save/clear buttons, status messages
- **Communication**: Sends messages to background script
- **Storage**: No direct storage access (uses background script)

### Background Script (`background.js`)
- **Purpose**: Central message router and storage manager
- **Features**: Storage operations, message routing, tab broadcasting
- **Storage**: Primary memory storage + Chrome storage API fallback
- **Communication**: Receives messages from side panel and content scripts

### Content Script (`content.js`)
- **Purpose**: Web page interaction and textbox detection
- **Features**: Textbox detection, button injection, text insertion
- **Storage**: Uses cached text for immediate response
- **Communication**: Sends messages to background script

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

### Message Types
- `saveInsertText`: Side panel → Background (save text)
- `getInsertText`: Content script → Background (get text)
- `broadcastTextUpdate`: Side panel → Background (notify all tabs)
- `textUpdated`: Background → Content scripts (update cache)
- `openSidePanel`: Content script → Background (open side panel)

### Error Handling
- **Storage API failures**: Graceful fallback to memory storage
- **Message failures**: Proper error responses and user feedback
- **Content script failures**: Console logging and graceful degradation
- **Button injection failures**: Retry mechanisms and error reporting

## 📊 Performance Characteristics

- **Memory Usage**: Minimal (only caches current text)
- **CPU Usage**: Low (only processes visible textboxes)
- **Network**: None (all operations are local)
- **Storage**: Optional (works with or without persistent storage)
- **Startup Time**: Immediate (memory storage is instant)
- **Response Time**: < 100ms for text insertion
