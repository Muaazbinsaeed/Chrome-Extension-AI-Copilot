# Smart Chrome Extension Side Panel

A Chrome extension that opens a side panel and automatically detects textboxes on web pages, adding buttons to open the side panel directly from text inputs.

## 🚀 Features

- **Side Panel**: Opens on the right side of Chrome when extension icon is clicked
- **Smart Textbox Detection**: Automatically detects textboxes, textareas, and input fields on web pages
- **Dual Inline Buttons**: Adds "📋 Open" and "📝 Insert" buttons directly to textboxes
- **Text Injection**: Insert custom text into any textbox with a single click
- **Modifiable Text**: Edit and save custom text in the side panel
- **Persistent Storage**: Text is saved and loaded automatically
- **Interactive Buttons**: Test button shows a message, Update Time button refreshes the clock
- **Real-time Clock**: Displays current time and updates every second
- **Dynamic Detection**: Detects new textboxes added to pages dynamically
- **Simple Design**: Clean, minimal interface

## 📁 Project Structure

```
Chrome-Extension-ai-chatbot/
├── manifest.json      # Extension configuration
├── background.js      # Background script (handles extension icon clicks and messages)
├── content.js         # Content script (detects textboxes and adds buttons)
├── sidepanel.html     # Side panel HTML interface
├── sidepanel.js       # Side panel JavaScript functionality
└── README.md          # This file
```

## 🛠️ Installation

1. **Download/Clone** this repository
2. **Open Chrome** and go to `chrome://extensions/`
3. **Enable Developer Mode** (toggle in top-right corner)
4. **Click "Load unpacked"** and select this project folder
5. **Click the extension icon** in Chrome toolbar to open the side panel

## 🎯 How to Use

### Text Injection Feature:
1. **Configure your text** in the side panel:
   - Type your custom text in the textarea
   - Click "💾 Save Text" to store it
   - Click "🗑️ Clear" to clear the text
2. **Insert text into textboxes**:
   - Visit any webpage with textboxes
   - Click the green "📝 Insert" button next to any textbox
   - Your text will be inserted at the cursor position
3. **Text is persistent** - it's saved and loaded automatically

### Side Panel Features:
1. **Test the buttons** in the side panel:
   - "Test Button" shows a temporary message
   - "Update Time" refreshes the clock display
2. **Side panel stays open** while you browse other tabs
3. **Click the extension icon again** to close the side panel

### Textbox Detection:
- The extension automatically detects textboxes, textareas, and input fields on web pages
- Two buttons appear next to each textbox:
  - "📋 Open" - opens the side panel
  - "📝 Insert" - inserts your saved text
- Works on all websites and detects new textboxes added dynamically

## 📋 How It Works

### Files Explained:

- **`manifest.json`**: Extension configuration with side panel and content script permissions
- **`background.js`**: Handles extension icon clicks and messages from content script
- **`content.js`**: Detects textboxes on web pages and adds inline buttons
- **`sidepanel.html`**: The user interface that appears in the side panel
- **`sidepanel.js`**: Handles button clicks and time updates

### How Textbox Detection Works:
1. **Content script loads** on every web page
2. **Scans for textboxes** (input fields, textareas, etc.)
3. **Adds inline buttons** next to each textbox
4. **Watches for new textboxes** added dynamically to the page
5. **Button click** sends message to background script
6. **Background script** opens the side panel

### Simple Flow:
1. User visits a webpage → `content.js` detects textboxes and adds buttons
2. User clicks "📋 Open Side Panel" button → `content.js` sends message to `background.js`
3. `background.js` opens `sidepanel.html` in side panel
4. `sidepanel.js` loads and sets up buttons and clock
5. User can interact with buttons and see real-time updates

## 🔧 Requirements

- **Chrome Browser**: Version 114 or higher (Side Panel API requirement)
- **No additional dependencies**: Pure HTML, CSS, and JavaScript

## 📝 Usage

1. Click the extension icon in Chrome toolbar
2. Side panel opens on the right side
3. Click "Test Button" to see a message appear
4. Click "Update Time" to manually refresh the clock
5. Time updates automatically every second

## 🐛 Troubleshooting

- **Side panel not opening**: Ensure Chrome version 114+
- **Buttons not working**: Check browser console for errors
- **Extension not loading**: Verify all files are present and manifest.json is valid

## 📄 License

This project is open source and available under the MIT License.

---

**Simple, clean, and functional Chrome extension side panel!** 🎉