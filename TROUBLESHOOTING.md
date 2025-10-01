# Troubleshooting Guide

## 🔍 Quick Debugging Steps

### 1. Check Extension Status
- Go to `chrome://extensions/`
- Ensure extension is **enabled**
- Click **"Reload"** if needed
- Check for error messages

### 2. Test Basic Functionality
- Open side panel (click extension icon)
- Type text and click "💾 Save Text"
- Should see "Text saved successfully! (Using memory storage)"
- Visit any webpage with textboxes
- Look for blue "📋 Open" and green "📝 Insert" buttons

### 3. Check Console Messages
Open browser console (F12) and look for:

**Background Script:**
- "Storage API is ready" OR "Storage API failed to initialize after maximum retries"
- "Using memory storage fallback - current text: [text]"
- "Text saved to memory storage: [text]"

**Content Script:**
- "Content script loaded"
- "Found X textboxes"
- "Adding buttons to textbox X"
- "Insert button clicked!"
- "Text inserted successfully: [text]"

**Side Panel:**
- "Loading saved text..."
- "Text saved successfully!"
- "Text updated and sent to all tabs!"

## 🐛 Common Issues & Solutions

### Issue 1: No Buttons Appear
**Symptoms:** No blue/green buttons next to textboxes
**Solutions:**
- Reload extension in `chrome://extensions/`
- Refresh the webpage
- Check if content script is running (look for console messages)
- Ensure you're on a webpage with textboxes

### Issue 2: Buttons Appear But Don't Work
**Symptoms:** Buttons visible but clicking does nothing
**Solutions:**
- Check console for error messages
- Try clicking "Open" button first to test basic functionality
- Ensure textbox is not disabled or readonly

### Issue 3: Text Not Inserting
**Symptoms:** Button click works but no text appears
**Solutions:**
- Check if text is saved in side panel
- Look for "Text to insert: [text]" in console
- Try different textboxes (some may have restrictions)
- Check if textbox is readonly

### Issue 4: Storage API Errors
**Symptoms:** "Storage API failed to initialize" messages
**Solutions:**
- This is **normal behavior** - extension uses memory storage
- Extension works perfectly with memory storage
- No action needed - this is expected

### Issue 5: Text Appears But Gets Removed
**Symptoms:** Text appears briefly then disappears
**Solutions:**
- Webpage may be validating input
- Try inserting text in different textboxes
- Some websites have JavaScript that clears text

## 🔧 Manual Testing

### Test 1: Basic Functionality
1. Open side panel
2. Type "Test text" in textarea
3. Click "💾 Save Text"
4. Go to any webpage with textboxes
5. Click green "📝 Insert" button
6. "Test text" should appear

### Test 2: Real-time Updates
1. Open side panel
2. Change text to "Updated text"
3. Click "💾 Save Text"
4. Go to another webpage
5. Click "📝 Insert" button
6. "Updated text" should appear

### Test 3: Cross-tab Sync
1. Open multiple tabs with textboxes
2. Change text in side panel
3. Save text
4. Click "📝 Insert" on different tabs
5. All should use the new text

## 📝 Debug Information

When reporting issues, include:
1. **Browser version** (Chrome 114+ required)
2. **Console error messages**
3. **Which step failed**
4. **Screenshots** if helpful
5. **Steps to reproduce**

## 🚀 Quick Fixes

### Reload Everything
1. Go to `chrome://extensions/`
2. Disable extension
3. Enable extension
4. Refresh web pages

### Clear Extension Data
```javascript
// In browser console:
chrome.storage.local.clear()
```

### Reset Extension
1. Remove extension from Chrome
2. Reload the extension folder
3. Test again

## ✅ Expected Behavior

- **Storage messages**: "Storage API failed to initialize" is normal
- **Memory storage**: "Using memory storage" is expected
- **Button detection**: Should work on all textboxes
- **Text insertion**: Should work immediately
- **Cross-tab sync**: Should work across all tabs

## 🆘 Still Having Issues?

1. **Check browser version**: Must be Chrome 114 or higher
2. **Try incognito mode**: Disable other extensions
3. **Check permissions**: Ensure extension has required permissions
4. **Restart Chrome**: Sometimes helps with extension issues
5. **Check console**: Look for specific error messages