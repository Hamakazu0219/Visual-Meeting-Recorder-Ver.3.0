interface Settings {
    gasUrl: string;
    geminiKey: string;
    slideId: string;
    interval: number;
}

document.addEventListener('DOMContentLoaded', () => {
    const gasUrlInput = document.getElementById('gasUrl') as HTMLInputElement;
    const geminiKeyInput = document.getElementById('geminiKey') as HTMLInputElement;
    const slideIdInput = document.getElementById('slideId') as HTMLInputElement;
    const intervalInput = document.getElementById('interval') as HTMLInputElement;
    const saveBtn = document.getElementById('saveSettings') as HTMLButtonElement;
    const startBtn = document.getElementById('startBtn') as HTMLButtonElement;
    const stopBtn = document.getElementById('stopBtn') as HTMLButtonElement;
    const captureBtn = document.getElementById('captureBtn') as HTMLButtonElement;
    const statusEl = document.getElementById('statusMessage') as HTMLDivElement;

    // Load settings
    chrome.storage.local.get(['gasUrl', 'geminiKey', 'slideId', 'interval'], (result) => {
        if (result.gasUrl) gasUrlInput.value = result.gasUrl;
        if (result.geminiKey) geminiKeyInput.value = result.geminiKey;
        if (result.slideId) slideIdInput.value = result.slideId;
        if (result.interval) intervalInput.value = result.interval;
    });

    // Check recording state
    chrome.runtime.sendMessage({ type: 'GET_STATUS' }, (response) => {
        if (chrome.runtime.lastError) {
            console.log('Background not ready yet');
            return;
        }
        if (response && response.isRecording) {
            showRecordingState(true);
        }
    });

    saveBtn.addEventListener('click', () => {
        const settings: Settings = {
            gasUrl: gasUrlInput.value.trim(),
            geminiKey: geminiKeyInput.value.trim(),
            slideId: slideIdInput.value.trim(),
            interval: parseInt(intervalInput.value) || 30
        };
        chrome.storage.local.set(settings, () => {
            showStatus('Settings saved!', 2000);
        });
    });

    startBtn.addEventListener('click', async () => {
        if (!gasUrlInput.value || !slideIdInput.value || !geminiKeyInput.value) {
            showStatus('Please save GAS URL, Gemini Key, and Slide ID first.', 3000);
            return;
        }

        // Check if we can access the active tab
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (!tab || !tab.id) {
            showStatus('No active tab found.');
            return;
        }

        const interval = parseInt(intervalInput.value) || 30;
        chrome.runtime.sendMessage(
            { type: 'START_RECORDING', interval, tabId: tab.id },
            (response) => {
                if (response && response.success) {
                    showRecordingState(true);
                    showStatus('Recording started...');
                } else {
                    showStatus('Failed to start: ' + (response?.error || 'Unknown error'));
                }
            }
        );
    });

    stopBtn.addEventListener('click', () => {
        chrome.runtime.sendMessage({ type: 'STOP_RECORDING' }, () => {
            showRecordingState(false);
            showStatus('Recording stopped.');
        });
    });

    captureBtn.addEventListener('click', async () => {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (!tab || !tab.id) {
            showStatus('No active tab found.');
            return;
        }

        showStatus('Capturing...');
        chrome.runtime.sendMessage({ type: 'MANUAL_CAPTURE', tabId: tab.id }, (response) => {
            if (response && response.success) {
                showStatus('Capture sent to GAS!');
            } else {
                showStatus('Capture failed: ' + (response?.error || 'Unknown error'));
            }
        });
    });

    function showRecordingState(isRecording: boolean) {
        if (isRecording) {
            startBtn.classList.add('hidden');
            stopBtn.classList.remove('hidden');
        } else {
            startBtn.classList.remove('hidden');
            stopBtn.classList.add('hidden');
        }
    }

    function showStatus(msg: string, duration = 0) {
        statusEl.textContent = msg;
        if (duration > 0) {
            setTimeout(() => {
                statusEl.textContent = 'Ready';
            }, duration);
        }
    }
});
