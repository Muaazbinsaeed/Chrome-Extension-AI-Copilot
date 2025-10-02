# Smart Chrome Extension - Context-Aware Text Injection Tool

**Created by: Muaaz Bin Saeed**

A Chrome extension that automatically detects textboxes on web pages, scrapes conversation context, and allows intelligent text insertion with privacy protection through automatic sensitive data redaction.

## 🚀 Features

### **Core Functionality**
- **Smart Textbox Detection**: Automatically detects textboxes, textareas, and input fields on any webpage
- **Triple Button System**: Adds "➕ Add", "📋 Open", and "📝 Insert" buttons directly to textboxes
- **Context Scraping**: Intelligently scrapes conversation content and page context
- **Context Summarization**: Generates intelligent summaries from scraped context and adds to text field
- **Sensitive Data Redaction**: Automatically redacts passwords, emails, phone numbers, and other sensitive data
- **Text Injection**: Insert custom text into any textbox with a single click
- **Cross-tab Synchronization**: Text updates are synchronized across all open tabs

### **Context Intelligence**
- **Conversation Detection**: Smart selectors to find chat/conversation containers
- **Page Metadata**: Captures URL, title, domain, timestamp, and meta information
- **Textbox Context**: Scrapes surrounding text and form element details
- **Intelligent Summarization**: Generates structured summaries with key information extraction
- **Privacy Protection**: Automatic redaction of sensitive information using regex patterns
- **Organized Display**: Context is displayed in color-coded sections in the side panel

### **Storage & Performance**
- **Memory Storage**: Reliable in-memory storage with Chrome storage API fallback
- **Real-time Updates**: Instant text updates across all tabs
- **Dynamic Detection**: Automatically detects new textboxes added to pages
- **Lightweight**: Minimal resource usage and fast performance

## 📁 Project Structure

```
Chrome-Extension-ai-chatbot/
├── manifest.json          # Extension configuration and permissions
├── background.js          # Background service worker (storage & messaging)
├── content.js            # Content script (textbox detection & context scraping)
├── sidepanel.html        # Side panel user interface
├── sidepanel.js          # Side panel functionality and context display
├── README.md             # This documentation
├── ARCHITECTURE.md       # Technical architecture and flow diagrams
└── TROUBLESHOOTING.md    # Debugging and troubleshooting guide
```

## 🛠️ Installation

1. **Download/Clone** this repository
2. **Open Chrome** and go to `chrome://extensions/`
3. **Enable Developer Mode** (toggle in top-right corner)
4. **Click "Load unpacked"** and select this project folder
5. **Pin the extension** to your toolbar for easy access

## 🎯 How to Use

### **1. Basic Text Injection**
1. **Configure your text** in the side panel:
   - Type your custom text in the "Text to Insert" textarea
   - Click "💾 Save Text" to store it
   - Click "🗑️ Clear" to clear the text

2. **Insert text into textboxes**:
   - Visit any webpage with textboxes
   - Click the green "📝 Insert" button next to any textbox
   - Your text will be inserted at the cursor position

### **2. Context Scraping & Summarization**
1. **Scrape conversation context**:
   - Visit any webpage with conversations, chats, or forms
   - Click the orange "➕ Add" button next to any textbox
   - The extension will automatically scrape and redact sensitive data
   - The side panel will open showing the organized context

2. **View scraped context**:
   - **📄 Page Info**: URL, title, domain, timestamp
   - **📝 Textbox Info**: Type, placeholder, name, ID
   - **🔍 Textbox Context**: Surrounding text and form elements
   - **💬 Conversation**: Scraped conversation content (redacted)

3. **Generate intelligent summary**:
   - Click the purple "📝 Summarize & Add" button
   - The extension generates a structured summary with key information
   - Summary is automatically added to your "Text to Insert" field
   - Includes page info, conversation highlights, and key context words

4. **Clear context**:
   - Click "🗑️ Clear Context" to remove scraped data

### **3. Button Functions**
- **➕ Add** (Orange): Scrape conversation context from the current page
- **📝 Summarize & Add** (Purple): Generate intelligent summary from scraped context
- **📋 Open** (Blue): Open the side panel
- **📝 Insert** (Green): Insert your saved text into textboxes

## 🔒 Privacy & Security

### **Automatic Data Redaction**
The extension automatically redacts sensitive data using regex patterns:
- **Passwords**: `password[^:]*:\s*[^\s\n]+`
- **Email Addresses**: Standard email regex pattern
- **Phone Numbers**: `\d{3}[-.]?\d{3}[-.]?\d{4}`
- **Order IDs**: `(?:order|orderid|order_id)[^:]*:\s*[A-Za-z0-9-]+`
- **Credit Cards**: `\d{4}[-\s]?\d{4}[-\s]?\d{4}[-\s]?\d{4}`
- **Social Security Numbers**: `\d{3}-?\d{2}-?\d{4}`

### **Data Storage**
- **Local Only**: All data is stored locally in your browser
- **No External Transmission**: No data is sent to external servers
- **Memory Storage**: Works even when Chrome storage API is unavailable
- **Automatic Cleanup**: Context is cleared when you clear it manually

## 📋 How It Works

### **System Architecture**

```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   Side Panel    │    │  Background      │    │ Content Scripts │
│   (UI Layer)    │    │  (Storage &      │    │ (All Web Pages) │
│                 │    │   Messaging)     │    │                 │
└─────────────────┘    └──────────────────┘    └─────────────────┘
         │                        │                        │
         │ 1. Save Text           │                        │
         ├───────────────────────►│                        │
         │                        │ 2. Store in Memory     │
         │                        │    (with Chrome API    │
         │                        │     fallback)          │
         │                        │                        │
         │ 3. Success Response    │                        │
         │◄───────────────────────┤                        │
         │                        │                        │
         │ 4. Broadcast Update    │                        │
         ├───────────────────────►│                        │
         │                        │ 5. Send to All Tabs    │
         │                        ├───────────────────────►│
         │                        │                        │ 6. Update Cache
         │                        │                        │    & Show Buttons
         │                        │                        │
         │                        │ 7. Context Scraping    │
         │                        │◄───────────────────────┤
         │                        │ 8. Store & Redact      │
         │                        │    Context Data        │
         │                        │                        │
         │ 9. Display Context     │                        │
         │◄───────────────────────┤                        │
```

### **Context Scraping Flow**

```
User Clicks "➕ Add" Button
           │
           ▼
    ┌─────────────┐
    │ content.js  │
    │ scrape-     │
    │ Context()   │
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
           │ 4. Send to background
           ▼
    ┌─────────────┐
    │ background.js│
    │ Store &     │
    │ Organize    │
    └─────────────┘
           │
           │ 5. Display in side panel
           ▼
    ┌─────────────┐
    │ sidepanel.js│
    │ Show        │
    │ Context     │
    └─────────────┘
```

### **File Responsibilities**

- **`manifest.json`**: Extension configuration with side panel and content script permissions
- **`background.js`**: Handles storage operations, message routing, and context management
- **`content.js`**: Detects textboxes, scrapes context, redacts sensitive data, and adds buttons
- **`sidepanel.html`**: User interface with context display sections
- **`sidepanel.js`**: Manages text input, context display, and communication with background script

## 🔧 Technical Details

### **Context Detection Selectors**
The extension intelligently finds conversation containers using these selectors:
- `.conversation`, `.chat`, `.messages`, `.thread`
- `.discussion`, `.comments`, `.chat-container`
- `.message-container`, `.conversation-container`
- `[role="log"]`, `[role="dialog"]`
- `.chat-messages`, `.conversation-messages`

### **Browser Compatibility**
- **Chrome 114+** (Side Panel API requirement)
- **All websites** (content script runs on `<all_urls>`)
- **All input types** (text, email, password, search, textarea, etc.)

### **Performance Characteristics**
- **Memory Usage**: Minimal (only caches current text and context)
- **CPU Usage**: Low (only processes visible textboxes)
- **Network**: None (all operations are local)
- **Storage**: Optional (works with or without persistent storage)
- **Startup Time**: Immediate (memory storage is instant)
- **Response Time**: < 100ms for text insertion

## 🐛 Troubleshooting

See `TROUBLESHOOTING.md` for detailed debugging information.

### **Quick Fixes**
1. **Reload extension** in `chrome://extensions/`
2. **Refresh web pages** to reload content scripts
3. **Check console** for error messages
4. **Verify Chrome version** is 114 or higher

### **Common Issues**
- **No buttons appear**: Check if extension is enabled and content script is running
- **Text not inserting**: Verify text is saved in side panel
- **Context not scraping**: Check if page has conversation containers
- **Storage errors**: Normal behavior - extension uses memory storage fallback

## 📝 Changelog

### **Version 2.3 (Current)**
- ✅ **Added**: Context summarization with intelligent information extraction
- ✅ **Added**: Purple "📝 Summarize & Add" button for context summarization
- ✅ **Added**: Structured summary generation with key information highlighting
- ✅ **Added**: Automatic summary integration into text insertion workflow
- ✅ **Enhanced**: Smart content filtering to focus on meaningful information
- ✅ **Improved**: Context display with summarization capabilities

### **Version 2.2**
- ✅ **Added**: Context scraping functionality with smart conversation detection
- ✅ **Added**: Sensitive data redaction with comprehensive regex patterns
- ✅ **Added**: Triple button system (Add, Open, Insert)
- ✅ **Added**: Organized context display in side panel
- ✅ **Enhanced**: Privacy protection with automatic data redaction
- ✅ **Improved**: Context management and storage system

### **Version 2.1**
- ✅ **Fixed**: Storage API issues with memory storage fallback
- ✅ **Added**: Real-time text updates across all tabs
- ✅ **Improved**: Error handling and user feedback
- ✅ **Enhanced**: Message passing between extension components

### **Version 2.0**
- ✅ **Added**: Text injection functionality
- ✅ **Added**: Side panel text management
- ✅ **Added**: Dual button system (Open + Insert)
- ✅ **Added**: Cross-tab text synchronization

### **Version 1.0**
- ✅ **Initial release**: Basic side panel functionality
- ✅ **Added**: Textbox detection and button injection
- ✅ **Added**: Side panel with sample content

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📄 License

This project is open source and available under the MIT License.

---

**Made with ❤️ for Chrome Extension Development**