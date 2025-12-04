// Run code only after the page is loaded
document.addEventListener("DOMContentLoaded", () => {
    // === Grab elements from HTML ===
    const sourceText = document.getElementById("sourceText");
    const targetText = document.getElementById("targetText");
    const sourceLang = document.getElementById("sourceLang");
    const targetLang = document.getElementById("targetLang");

    const translateBtn = document.getElementById("translateBtn");
    const swapBtn = document.getElementById("swapBtn");

    const clearSource = document.getElementById("clearSource");
    const speakSource = document.getElementById("speakSource");
    const pasteSource = document.getElementById("pasteSource");

    const copyTranslation = document.getElementById("copyTranslation");
    const speakTranslation = document.getElementById("speakTranslation");
    const shareTranslation = document.getElementById("shareTranslation");

    const sourceWordCount = document.getElementById("sourceWordCount");
    const sourceCharCount = document.getElementById("sourceCharCount");
    const targetWordCount = document.getElementById("targetWordCount");
    const targetCharCount = document.getElementById("targetCharCount");

    const statusEl = document.getElementById("translationStatus");

    // === Helper: update word & character counts ===
    function getWordCount(text) {
        const trimmed = text.trim();
        if (!trimmed) return 0;
        return trimmed.split(/\s+/).length;
    }

    function updateCounts() {
        const sText = sourceText.value;
        const tText = targetText.textContent || "";

        sourceWordCount.textContent = getWordCount(sText);
        sourceCharCount.textContent = sText.length;

        targetWordCount.textContent = getWordCount(tText);
        targetCharCount.textContent = tText.length;
    }

    // Update counts when user types
    sourceText.addEventListener("input", updateCounts);
    // Initial counts on page load
    updateCounts();

    // === Helper: set status message with color classes ===
    function setStatus(message, type = "normal") {
        statusEl.textContent = message;
        statusEl.classList.remove("status-success", "status-error", "status-processing");

        if (type === "success") statusEl.classList.add("status-success");
        if (type === "error") statusEl.classList.add("status-error");
        if (type === "processing") statusEl.classList.add("status-processing");
    }

    // === REAL translation using MyMemory API ===
    async function translateText(text, source, target) {
        // MyMemory needs a real language code, not "auto"
        if (source === "auto") {
            // You can change this default if you want
            source = "en";
        }

        const baseUrl = "https://api.mymemory.translated.net/get";
        const url =
            `${baseUrl}?q=${encodeURIComponent(text)}&langpair=${source}|${target}`;

        const response = await fetch(url);

        if (!response.ok) {
            throw new Error("API error: " + response.status);
        }

        const data = await response.json();
        // Translated sentence is here
        return data.responseData.translatedText;
    }

    // === Main: perform translation when button is clicked ===
    translateBtn.addEventListener("click", async () => {
        const text = sourceText.value.trim();
        const from = sourceLang.value;
        const to = targetLang.value;

        if (!text) {
            setStatus("Please enter text to translate.", "error");
            return;
        }

        if (from === to || (from === "auto" && to === "auto")) {
            setStatus("Source and target languages are the same.", "error");
            return;
        }

        try {
            // Show loading state
            document.body.classList.add("loading");
            setStatus("Translating…", "processing");

            const translated = await translateText(text, from, to);

            // Put translation in the target box
            targetText.textContent = translated || "(No translation returned)";
            updateCounts();

            setStatus("Translated successfully ✔", "success");
            // Small success animation if you want (class defined in CSS)
            targetText.classList.add("success-animation");
            setTimeout(() => targetText.classList.remove("success-animation"), 300);
        } catch (err) {
            console.error(err);
            setStatus("Error while translating. Please try again.", "error");
        } finally {
            document.body.classList.remove("loading");
        }
    });

    // === Swap languages and texts ===
    swapBtn.addEventListener("click", () => {
        const oldSourceLang = sourceLang.value;
        const oldTargetLang = targetLang.value;
        const oldSourceText = sourceText.value;
        const oldTargetText = targetText.textContent;

        // Swap languages (ignore "Detect" to avoid weird cases)
        if (oldSourceLang !== "auto") {
            sourceLang.value = oldTargetLang;
        }
        targetLang.value = oldSourceLang === "auto" ? targetLang.value : oldSourceLang;

        // Swap text content
        sourceText.value = oldTargetText || "";
        targetText.textContent = oldSourceText || "";

        updateCounts();
        setStatus("Languages swapped.", "normal");
    });

    // === Source text actions ===
    clearSource.addEventListener("click", () => {
        sourceText.value = "";
        updateCounts();
        setStatus("Source text cleared.", "normal");
    });

    speakSource.addEventListener("click", () => {
        const text = sourceText.value.trim();
        if (!text) return;
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = sourceLang.value === "auto" ? "en" : sourceLang.value;
        speechSynthesis.speak(utterance);
    });

    pasteSource.addEventListener("click", async () => {
        try {
            const text = await navigator.clipboard.readText();
            sourceText.value = text;
            updateCounts();
            setStatus("Pasted from clipboard.", "success");
        } catch (err) {
            console.error(err);
            setStatus("Could not paste from clipboard.", "error");
        }
    });

    // === Target text actions ===
    copyTranslation.addEventListener("click", async () => {
        const text = targetText.textContent.trim();
        if (!text) return;

        try {
            await navigator.clipboard.writeText(text);
            setStatus("Translation copied ✔", "success");
        } catch (err) {
            console.error(err);
            setStatus("Could not copy translation.", "error");
        }
    });

    speakTranslation.addEventListener("click", () => {
        const text = targetText.textContent.trim();
        if (!text) return;
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = targetLang.value;
        speechSynthesis.speak(utterance);
    });

    shareTranslation.addEventListener("click", async () => {
        const text = targetText.textContent.trim();
        if (!text) return;

        if (navigator.share) {
            try {
                await navigator.share({
                    title: "TransLite Translation",
                    text: text
                });
                setStatus("Translation shared.", "success");
            } catch {
                // user cancelled share; no need for error
            }
        } else {
            setStatus("Sharing not supported in this browser.", "error");
        }
    });
});

