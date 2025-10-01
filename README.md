# Smart Chrome Extension - Text Injection Tool

A Chrome extension that automatically detects textboxes on web pages and allows you to insert custom text with a single click. Features a side panel for text management and real-time text injection across all tabs.

## 🚀 Features

- **Smart Textbox Detection**: Automatically detects textboxes, textareas, and input fields on any webpage
- **Dual Inline Buttons**: Adds "📋 Open" and "📝 Insert" buttons directly to textboxes
- **Text Injection**: Insert custom text into any textbox with a single click
- **Side Panel Management**: Edit and save custom text in a dedicated side panel
- **Real-time Updates**: Text changes instantly affect all Insert buttons across all tabs
- **Memory Storage**: Works reliably with in-memory storage fallback
- **Cross-tab Sync**: Text updates are synchronized across all open tabs
- **Dynamic Detection**: Automatically detects new textboxes added to pages

## 📁 Project Structure

```
Chrome-Extension-ai-chatbot/
├── manifest.json          # Extension configuration and permissions
├── background.js          # Background service worker (handles storage and messaging)
├── content.js            # Content script (detects textboxes and adds buttons)
├── sidepanel.html        # Side panel user interface
├── sidepanel.js          # Side panel functionality and text management
├── README.md             # This documentation
└── TROUBLESHOOTING.md    # Debugging and troubleshooting guide
```

## 🛠️ Installation

1. **Download/Clone** this repository
2. **Open Chrome** and go to `chrome://extensions/`
3. **Enable Developer Mode** (toggle in top-right corner)
4. **Click "Load unpacked"** and select this project folder
5. **Pin the extension** to your toolbar for easy access

## 🎯 How to Use

### 1. Configure Your Text
1. **Click the extension icon** in Chrome toolbar to open the side panel
2. **Type your custom text** in the "Text to Insert" textarea
3. **Click "💾 Save Text"** to store it
4. **Click "🗑️ Clear"** to clear the text

### 2. Insert Text on Web Pages
1. **Visit any webpage** with textboxes (forms, search boxes, comment fields, etc.)
2. **Look for the buttons** that appear next to textboxes:
   - **Blue "📋 Open"** - opens the side panel
   - **Green "📝 Insert"** - inserts your saved text
3. **Click the green "📝 Insert" button** to insert your text at the cursor position

### 3. Real-time Updates
- **Change text in side panel** and save it
- **All Insert buttons** across all tabs immediately use the new text
- **No need to reload** pages or restart the extension

## 📋 How It Works

### Architecture Flow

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
         │                        │ 7. Get Text Request    │
         │                        │◄───────────────────────┤
         │                        │ 8. Return Cached Text  │
         │                        ├───────────────────────►│
         │                        │                        │ 9. Insert Text
```

### File Responsibilities

- **`manifest.json`**: Defines extension permissions and file structure
- **`background.js`**: Handles storage operations and message routing between components
- **`content.js`**: Detects textboxes, adds buttons, and handles text insertion
- **`sidepanel.html`**: User interface for text editing and management
- **`sidepanel.js`**: Manages text input, saving, and communication with background script

### Key Technologies

- **Chrome Extension APIs**: Side Panel, Storage, Tabs, Runtime Messaging
- **Content Scripts**: DOM manipulation and textbox detection
- **Message Passing**: Communication between extension components
- **Memory Storage**: Reliable fallback when Chrome storage API is unavailable
- **Dynamic Detection**: MutationObserver for detecting new textboxes

## 🔧 Technical Details

### Storage System
- **Primary**: In-memory storage (always works)
- **Secondary**: Chrome storage API (when available)
- **Fallback**: Graceful degradation to memory-only storage

### Browser Compatibility
- **Chrome 114+** (Side Panel API requirement)
- **All websites** (content script runs on `<all_urls>`)
- **All input types** (text, email, password, search, textarea, etc.)

### Performance
- **Lightweight**: Minimal resource usage
- **Efficient**: Only processes visible textboxes
- **Fast**: Immediate text insertion with cached data
- **Reliable**: Works even when storage API fails

## 🐛 Troubleshooting

See `TROUBLESHOOTING.md` for detailed debugging information.

### Quick Fixes
1. **Reload extension** in `chrome://extensions/`
2. **Refresh web pages** to reload content scripts
3. **Check console** for error messages
4. **Verify Chrome version** is 114 or higher

### Common Issues
- **No buttons appear**: Check if extension is enabled and content script is running
- **Text not inserting**: Verify text is saved in side panel
- **Storage errors**: Normal behavior - extension uses memory storage fallback

## 📝 Changelog

### Version 2.1 (Current)
- ✅ **Fixed**: Storage API issues with memory storage fallback
- ✅ **Added**: Real-time text updates across all tabs
- ✅ **Improved**: Error handling and user feedback
- ✅ **Enhanced**: Message passing between extension components
- ✅ **Optimized**: Text caching for immediate response

### Version 2.0
- ✅ **Added**: Text injection functionality
- ✅ **Added**: Side panel text management
- ✅ **Added**: Dual button system (Open + Insert)
- ✅ **Added**: Cross-tab text synchronization

### Version 1.0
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