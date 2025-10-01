// Side panel JavaScript for Chrome extension
console.log('Side panel script loaded');

// Global functions for onclick handlers
function showMessage() {
    console.log('Test button clicked');
    const messageDiv = document.getElementById('message');
    if (messageDiv) {
        messageDiv.style.display = 'block';
        setTimeout(() => {
            messageDiv.style.display = 'none';
        }, 3000);
    }
}

function updateTime() {
    console.log('Updating time');
    const timeElement = document.getElementById('current-time');
    if (timeElement) {
        const now = new Date();
        timeElement.textContent = now.toLocaleString();
        console.log('Time updated to:', now.toLocaleString());
    } else {
        console.error('Time element not found');
    }
}

// Initialize side panel
function initializeSidePanel() {
    console.log('Initializing side panel...');
    
    // Update debug info
    const debugElement = document.getElementById('debug-info');
    if (debugElement) {
        debugElement.textContent = 'Script loaded, initializing...';
    }
    
    // Set up button event listeners
    setupButtonListeners();
    
    // Update time immediately
    updateTime();
    
    // Set up interval for time updates
    setInterval(updateTime, 1000);
    
    // Update debug info
    if (debugElement) {
        debugElement.textContent = 'Initialized successfully! Time should be updating.';
    }
    
    console.log('Side panel initialized successfully!');
}

// Set up button event listeners
function setupButtonListeners() {
    console.log('Setting up button listeners...');
    
    // Test button
    const testButton = document.getElementById('test-button');
    console.log('Test button element:', testButton);
    if (testButton) {
        // Remove any existing listeners first
        testButton.removeEventListener('click', showMessage);
        testButton.addEventListener('click', showMessage);
        console.log('Test button listener added successfully');
        
        // Also try direct onclick as backup
        testButton.onclick = showMessage;
        console.log('Test button onclick set as backup');
    } else {
        console.error('Test button not found');
    }
    
    // Time button
    const timeButton = document.getElementById('time-button');
    console.log('Time button element:', timeButton);
    if (timeButton) {
        // Remove any existing listeners first
        timeButton.removeEventListener('click', updateTime);
        timeButton.addEventListener('click', updateTime);
        console.log('Time button listener added successfully');
        
        // Also try direct onclick as backup
        timeButton.onclick = updateTime;
        console.log('Time button onclick set as backup');
    } else {
        console.error('Time button not found');
    }
}

// Multiple initialization approaches for Chrome extension compatibility
function startInitialization() {
    // Method 1: Try immediate execution
    try {
        initializeSidePanel();
    } catch (error) {
        console.error('Immediate initialization failed:', error);
    }
    
    // Method 2: Try with setTimeout (works better in extension context)
    setTimeout(() => {
        try {
            initializeSidePanel();
        } catch (error) {
            console.error('Delayed initialization failed:', error);
        }
    }, 100);
    
    // Method 3: Try with requestAnimationFrame
    requestAnimationFrame(() => {
        try {
            initializeSidePanel();
        } catch (error) {
            console.error('Animation frame initialization failed:', error);
        }
    });
    
    // Method 4: Try setting up buttons again after a longer delay
    setTimeout(() => {
        try {
            setupButtonListeners();
        } catch (error) {
            console.error('Delayed button setup failed:', error);
        }
    }, 500);
}

// Start initialization
startInitialization();

// Also try when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeSidePanel);
} else {
    // DOM already loaded
    initializeSidePanel();
}

// Additional fallback for Chrome extensions
window.addEventListener('load', initializeSidePanel);
