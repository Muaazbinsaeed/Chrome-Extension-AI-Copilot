# Text Insertion Troubleshooting Guide

## 🔍 Debugging Steps

### Step 1: Check Extension Loading
1. Go to `chrome://extensions/`
2. Make sure the extension is **enabled**
3. Click **"Reload"** on the extension
4. Check for any error messages

### Step 2: Test with Debug Page
1. Open `test-page.html` in your browser
2. You should see blue "📋 Open" and green "📝 Insert" buttons next to each text field
3. If you don't see buttons, the content script isn't running

### Step 3: Check Console Messages
1. Open browser console (F12)
2. Look for these messages:
   - `"Content script loaded"` - Content script is running
   - `"Found X textboxes"` - Textboxes are detected
   - `"Adding buttons to textbox X"` - Buttons are being added
   - `"Insert button clicked!"` - Button click is detected
   - `"Text inserted successfully"` - Text insertion worked

### Step 4: Test Text Saving
1. Open the side panel (click extension icon)
2. Type some text in the textarea
3. Click "💾 Save Text"
4. Check console for "Text saved successfully" message

### Step 5: Test Text Insertion
1. On any webpage with textboxes, click the green "📝 Insert" button
2. Check console for:
   - `"Insert button clicked!"`
   - `"Text to insert: [your text]"`
   - `"Text inserted successfully"`

## 🐛 Common Issues & Solutions

### Issue 1: No Buttons Appear
**Symptoms:** No blue/green buttons next to textboxes
**Solutions:**
- Reload the extension in `chrome://extensions/`
- Check if content script is running (look for console messages)
- Make sure you're on a webpage with textboxes
- Try refreshing the page

### Issue 2: Buttons Appear But Don't Work
**Symptoms:** Buttons are visible but clicking does nothing
**Solutions:**
- Check console for error messages
- Make sure the textbox is not disabled
- Try clicking the "Open" button first to test basic functionality

### Issue 3: Text Not Inserting
**Symptoms:** Button click works but no text appears
**Solutions:**
- Check if text is saved in side panel
- Look for "Text to insert" message in console
- Try different textboxes (some may have special restrictions)
- Check if the textbox is readonly

### Issue 4: Text Appears But Gets Removed
**Symptoms:** Text appears briefly then disappears
**Solutions:**
- The webpage might be validating input
- Try inserting text in different textboxes
- Some websites have JavaScript that clears text

## 🔧 Manual Testing

### Test 1: Basic Functionality
1. Open `test-page.html`
2. Click "📝 Insert" button next to any text field
3. Text should appear at cursor position

### Test 2: Custom Text
1. Open side panel
2. Type custom text: "My custom text!"
3. Click "💾 Save Text"
4. Go to any webpage with textboxes
5. Click "📝 Insert" button
6. Your custom text should appear

### Test 3: Different Textbox Types
Test with:
- Regular text inputs
- Email inputs
- Textareas
- Search inputs
- Password fields (text will be visible)

## 📝 Debug Information

When reporting issues, include:
1. Browser version (Chrome 114+ required)
2. Console error messages
3. Which step failed
4. Screenshots if helpful
5. Whether it works on `test-page.html`

## 🚀 Quick Fixes

### Reload Everything
```bash
# In Chrome extensions page:
1. Disable extension
2. Enable extension
3. Reload the page you're testing on
```

### Clear Storage
```javascript
// In browser console:
chrome.storage.local.clear()
```

### Reset Extension
1. Remove extension from Chrome
2. Reload the extension folder
3. Test again
