
export interface Payload {
    image: string; // Base64
    text: string;
    slideId: string;
    geminiKey: string;
}

export async function sendToGas(gasUrl: string, payload: Payload): Promise<boolean> {
    try {
        const response = await fetch(gasUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json', // GAS requires specific handling for CORS often, or text/plain
            },
            // specific mode typically 'no-cors' if GAS doesn't handle OPTIONS, but 'cors' is needed for response.
            // Usually GAS web app with `ContentService.createTextOutput` handles this if configured correctly.
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            console.error('GAS Error:', response.statusText);
            return false;
        }

        // Attempt to parse JSON if returned
        try {
            const data = await response.json();
            return data.status === 'success';
        } catch (e) {
            // If no json returned but 200 OK, assume success?
            return true;
        }
    } catch (error) {
        console.error('Failed to send to GAS:', error);
        return false;
    }
}
