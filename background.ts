import { sendToGas } from './services/gas_connector';

let intervalId: any = null;
let recordingState = {
    isRecording: false,
    tabId: <number | null>null,
    interval: 30,
    gasUrl: '',
    geminiKey: '',
    slideId: ''
};

// Restore state from storage if needed (optional logic, but good practice)

chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true })
    .catch((error) => console.error(error));

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === 'START_RECORDING') {
        startRecording(message.tabId, message.interval)
            .then(() => sendResponse({ success: true }))
            .catch((err) => sendResponse({ success: false, error: err.message }));
        return true; // async response
    } else if (message.type === 'STOP_RECORDING') {
        stopRecording();
        sendResponse({ success: true });
    } else if (message.type === 'MANUAL_CAPTURE') {
        captureAndSend(message.tabId)
            .then(() => sendResponse({ success: true }))
            .catch((err) => sendResponse({ success: false, error: err.message }));
        return true;
    } else if (message.type === 'GET_STATUS') {
        sendResponse(recordingState);
    }
});

async function startRecording(tabId: number, interval: number) {
    if (recordingState.isRecording) return;

    // Retrieve settings
    const data = await chrome.storage.local.get(['gasUrl', 'geminiKey', 'slideId']);
    if (!data.gasUrl || !data.geminiKey || !data.slideId) {
        throw new Error('Settings missing');
    }

    recordingState = {
        isRecording: true,
        tabId: tabId,
        interval: interval,
        gasUrl: data.gasUrl,
        geminiKey: data.geminiKey,
        slideId: data.slideId
    };

    // Start the interval
    intervalId = setInterval(() => {
        captureAndSend(tabId);
    }, interval * 1000);

    // Notify content script to start speech recognition
    chrome.tabs.sendMessage(tabId, { type: 'START_SPEECH' });

    // Set badge
    chrome.action.setBadgeText({ text: 'REC' });
    chrome.action.setBadgeBackgroundColor({ color: '#FF0000' });
}

function stopRecording() {
    if (intervalId) {
        clearInterval(intervalId);
        intervalId = null;
    }

    if (recordingState.tabId) {
        chrome.tabs.sendMessage(recordingState.tabId, { type: 'STOP_SPEECH' }).catch(() => {
            // Tab might be closed
        });
    }

    recordingState.isRecording = false;
    recordingState.tabId = null;
    chrome.action.setBadgeText({ text: '' });
}

async function captureAndSend(tabId: number) {
    try {
        // 1. Capture Screen
        const dataUrl = await new Promise<string>((resolve, reject) => {
            // @ts-ignore: types might require number, but null works for current window, or we can omit.
            // Using callback to ensure compatibility and strict type safety with promise wrapper.
            chrome.tabs.captureVisibleTab(null, { format: 'jpeg', quality: 60 }, (dataUrl) => {
                if (chrome.runtime.lastError) {
                    reject(chrome.runtime.lastError);
                } else if (!dataUrl) {
                    reject(new Error('Failed to capture tab'));
                } else {
                    resolve(dataUrl);
                }
            });
        });

        // 2. Get Text from Content Script
        // We use a promise wrapper to handle message response
        const textExchanged: any = await new Promise((resolve, reject) => {
            chrome.tabs.sendMessage(tabId, { type: 'GET_TRANSCRIPT' }, (response) => {
                // If the content script is not ready or tab is refreshed, this might fail silently or with lastError.
                // We shouldn't crash the loop, just return empty text.
                if (chrome.runtime.lastError) {
                    // Content script might be unloaded or error
                    console.warn('Content script error:', chrome.runtime.lastError.message);
                    resolve({ text: '' });
                } else {
                    resolve(response || { text: '' });
                }
            });
        });

        const text = textExchanged.text || '';

        console.log('Capturing:', { textLength: text.length, hasImage: !!dataUrl });
        if (!text) {
            console.warn('Warning: No speech text captured. Microphone might be muted, denied, or no speech detected.');
        }

        // 3. Send to GAS
        if (recordingState.gasUrl && recordingState.slideId && recordingState.geminiKey && dataUrl) {
            await sendToGas(recordingState.gasUrl, {
                image: dataUrl.split(',')[1], // Remove data:image/jpeg;base64, prefix
                text: text,
                slideId: recordingState.slideId,
                geminiKey: recordingState.geminiKey
            });
        }

    } catch (e) {
        console.error('Capture failed:', e);
        // If tab is closed, stop recording
        if ((e as Error).message.includes('No active tab') || (e as Error).message.includes('Tabs cannot be edited')) { // check specific errors
            stopRecording();
        }
    }
}
