/**
 * Visual Meeting Recorder - GAS Backend
 *
 * Instructions:
 * 1. Create a new Google Aps Script project.
 * 2. Paste this code into Code.gs.
 * 3. Deploy as Web App:
 *    - Execute as: Me
 *    - Who has access: Anyone
 *    (Note: API Key is passed securely from the Chrome Extension).
 */

function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);
    const { image, text, slideId, geminiKey } = data;

    if (!slideId) throw new Error('Missing Slide ID');
    if (!geminiKey) throw new Error('Missing Gemini API Key');

    // 1. Summarize with Gemini
    const narration = callGemini(text, geminiKey);

    // 2. Append to Slide
    appendSlide(slideId, image, narration);

    return ContentService.createTextOutput(JSON.stringify({ status: 'success' }))
      .setMimeType(ContentService.MimeType.JSON);

  } catch (error) {
    return ContentService.createTextOutput(JSON.stringify({ status: 'error', message: error.toString() }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function callGemini(transcript, apiKey) {
  if (!transcript || transcript.trim().length === 0) {
    return "（音声なし）";
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;
  
  const prompt = `
以下の文字起こしテキストを、Google Vids（Beamer）用のナレーション原稿として要約してください。
制約事項:
1. 30〜60秒程度で話せる分量にまとめること。
2. 自然な口語体（ナレーション調）にすること。
3. "スピーカーノート"としてそのまま使える形式で出力すること。

テキスト:
${transcript}
  `;

  const payload = {
    contents: [{
      parts: [{
        text: prompt
      }]
    }]
  };

  const options = {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify(payload)
  };

  try {
    const response = UrlFetchApp.fetch(url, options);
    const json = JSON.parse(response.getContentText());
    if (json.candidates && json.candidates[0] && json.candidates[0].content) {
      return json.candidates[0].content.parts[0].text;
    }
    return "Gemini Error: No content generated";
  } catch (e) {
    console.error("Gemini API Error: " + e.toString());
    return "Gemini API Error: " + e.toString();
  }
}

function appendSlide(presentationId, imageBase64, speakerNotes) {
  const presentation = SlidesApp.openById(presentationId);
  
  // Create a new slide at the end
  const slide = presentation.appendSlide(SlidesApp.PredefinedLayout.BLANK);
  
  // Insert Image
  if (imageBase64) {
    const imageBlob = Utilities.newBlob(Utilities.base64Decode(imageBase64), 'image/jpeg', 'capture.jpg');
    slide.insertImage(imageBlob);
  }

  // Insert Speaker Notes
  // SlidesApp does not natively support setting speaker notes via simple API in all contexts,
  // but it usually works via setting the notes page shape.
  // Actually, Slide.getNotesPage().getSpeakerNotesShape().getText().setText(...) is available.
  const notesPage = slide.getNotesPage();
  const speakerShape = notesPage.getSpeakerNotesShape();
  if (speakerShape) {
    speakerShape.getText().setText(speakerNotes);
  }
}
