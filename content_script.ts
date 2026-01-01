
let recognition: any = null;
let transcriptBuffer: string = "";
let isListening = false;

// Initialize SpeechRecognition
if ('webkitSpeechRecognition' in window) {
    // @ts-ignore
    recognition = new webkitSpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'ja-JP'; // Default to Japanese as user query is in Japanese, but could be configurable.

    recognition.onresult = (event: any) => {
        let finalTrans = '';
        for (let i = event.resultIndex; i < event.results.length; ++i) {
            if (event.results[i].isFinal) {
                finalTrans += event.results[i][0].transcript;
            }
        }
        if (finalTrans) {
            transcriptBuffer += finalTrans + " ";
            console.log('Buffer updated:', transcriptBuffer);
        }
    };

    recognition.onerror = (event: any) => {
        console.error('Speech recognition error', event.error);
        if (event.error === 'not-allowed') {
            alert('Visual Meeting Recorder Error: Microphone access denied. Please allow microphone access for this site in browser settings.');
        } else if (event.error === 'no-speech') {
            // Normal if silence, ignore
        } else {
            console.warn('Speech Recog Error:', event.error);
        }
    };

    // Auto restart if it stops unexpectedly while supposed to be listening
    recognition.onend = () => {
        if (isListening) {
            try {
                recognition.start();
            } catch (e) { /* ignore already started */ }
        }
    };
} else {
    console.error('Web Speech API not supported in this browser.');
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === 'START_SPEECH') {
        if (recognition && !isListening) {
            try {
                recognition.start();
                isListening = true;
                transcriptBuffer = ""; // Clear buffer on start
                console.log('Speech recognition started');
                sendResponse({ success: true, message: 'Speech started' });
            } catch (e) {
                console.error('Failed to start recognition:', e);
                sendResponse({ success: false, error: (e as Error).message });
            }
        } else {
            sendResponse({ success: true, message: 'Already listening or not initialized' });
        }
        return true; // Keep channel open
    } else if (message.type === 'STOP_SPEECH') {
        if (recognition && isListening) {
            isListening = false;
            try {
                recognition.stop();
            } catch (e) { console.error(e); }
            console.log('Speech recognition stopped');
            sendResponse({ success: true });
        } else {
            sendResponse({ success: true, message: 'Not listening' });
        }
        return true;
    } else if (message.type === 'GET_TRANSCRIPT') {
        // Return current buffer and clear it (or snapshot it)
        sendResponse({ text: transcriptBuffer });
        transcriptBuffer = ""; // Reset buffer after sending
    }
});
