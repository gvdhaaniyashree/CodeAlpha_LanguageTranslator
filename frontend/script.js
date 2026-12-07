
const API_URL = "https://linguaai-backend-4yub.onrender.com/translate";

// Get HTML elements
const sourceLanguage = document.getElementById("sourceLanguage");
const targetLanguage = document.getElementById("targetLanguage");
const inputText = document.getElementById("inputText");
const translatedText = document.getElementById("translatedText");
const translateButton = document.getElementById("translateButton");
const buttonText = document.getElementById("buttonText");
const charCount = document.getElementById("charCount");
const clearButton = document.getElementById("clearButton");
const swapButton = document.getElementById("swapButton");
const copyButton = document.getElementById("copyButton");
const resultStatus = document.getElementById("resultStatus");

// Create floating particles
function createParticles() {
    const container = document.getElementById("particles");

    if (!container) return;

    container.innerHTML = "";

    for (let i = 0; i < 35; i++) {
        const particle = document.createElement("div");

        particle.classList.add("particle");

        particle.style.left = Math.random() * 100 + "%";
        particle.style.top = Math.random() * 100 + "%";

        particle.style.animationDelay =
            Math.random() * 5 + "s";

        particle.style.animationDuration =
            (5 + Math.random() * 10) + "s";

        container.appendChild(particle);
    }
}

createParticles();


// Update character count
inputText.addEventListener("input", () => {
    charCount.textContent = inputText.value.length;
});


// Clear input and output
clearButton.addEventListener("click", () => {
    inputText.value = "";
    translatedText.textContent = "Your translation will appear here...";
    charCount.textContent = "0";

    resultStatus.textContent = "Ready to translate";

    translatedText.classList.remove("translation-reveal");
});


// Swap languages
swapButton.addEventListener("click", () => {

    const sourceValue = sourceLanguage.value;

    sourceLanguage.value = targetLanguage.value;
    targetLanguage.value = sourceValue;

    const sourceText = inputText.value;
    const resultText = translatedText.textContent;

    inputText.value = resultText;

    if (
        resultText === "Your translation will appear here..." ||
        !resultText.trim()
    ) {
        inputText.value = sourceText;
    } else {
        translatedText.textContent = sourceText;
    }

    charCount.textContent = inputText.value.length;
});


// Translate text
translateButton.addEventListener("click", async () => {

    const text = inputText.value.trim();

    const source = sourceLanguage.value;
    const target = targetLanguage.value;

    if (!text) {
        alert("Please enter some text to translate.");
        return;
    }

    if (source === target) {
        translatedText.textContent = text;
        resultStatus.textContent = "Translation complete";
        return;
    }

    // Loading state
    translateButton.disabled = true;
    buttonText.textContent = "Translating...";
    resultStatus.textContent = "Connecting to LinguaAI...";

    translatedText.textContent = "Translating your text...";

    translatedText.classList.remove("translation-reveal");

    try {

        const response = await fetch(API_URL, {
            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                text: text,
                source_language: source,
                target_language: target
            })
        });

        const data = await response.json();

        // Handle API errors safely
        if (!response.ok) {

            let errorMessage = data.detail || "Translation failed.";

            if (typeof errorMessage === "object") {
                errorMessage = JSON.stringify(errorMessage, null, 2);
            }

            throw new Error(errorMessage);
        }

        // Validate translation response
        if (
            !data.translated_text ||
            typeof data.translated_text !== "string"
        ) {
            throw new Error("Invalid translation response received.");
        }

        // Display translation
        translatedText.textContent = data.translated_text;

        resultStatus.textContent = "Translation successful";

        translatedText.classList.add("translation-reveal");

    } catch (error) {

        console.error("Translation error:", error);

        translatedText.textContent =
            error.message || "Something went wrong. Please try again.";

        resultStatus.textContent = "Translation failed";

    } finally {

        translateButton.disabled = false;
        buttonText.textContent = "Translate";
    }
});


// Copy translated text
copyButton.addEventListener("click", async () => {

    const text = translatedText.textContent;

    if (
        !text.trim() ||
        text === "Your translation will appear here..." ||
        text === "Translating your text..."
    ) {
        alert("There is no translation to copy.");
        return;
    }

    try {

        await navigator.clipboard.writeText(text);

        copyButton.textContent = "Copied!";

        setTimeout(() => {
            copyButton.textContent = "Copy";
        }, 1500);

    } catch (error) {

        console.error("Copy error:", error);

        alert("Unable to copy text.");
    }
});
