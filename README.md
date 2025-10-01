# Simple Chrome Extension Side Panel

A minimal Chrome extension that opens a side panel with sample text and interactive buttons when clicked.

## 🚀 Features

- **Side Panel**: Opens on the right side of Chrome when extension icon is clicked
- **Interactive Buttons**: Test button shows a message, Update Time button refreshes the clock
- **Real-time Clock**: Displays current time and updates every second
- **Simple Design**: Clean, minimal interface

## 📁 Project Structure

```
Chrome-Extension-ai-chatbot/
├── manifest.json      # Extension configuration
├── background.js      # Background script (handles extension icon clicks)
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

## 📋 How It Works

### Files Explained:

- **`manifest.json`**: Tells Chrome this is an extension with side panel permission
- **`background.js`**: Listens for extension icon clicks and opens the side panel
- **`sidepanel.html`**: The user interface that appears in the side panel
- **`sidepanel.js`**: Handles button clicks and time updates

### Simple Flow:
1. User clicks extension icon → `background.js` detects click
2. `background.js` opens `sidepanel.html` in side panel
3. `sidepanel.js` loads and sets up buttons and clock
4. User can interact with buttons and see real-time updates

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