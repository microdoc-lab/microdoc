function InitEmoji() {
    const emojiPicker = document.getElementById("emojiPicker");

    // load Emoji from cookie
    const saved = document.cookie.split("; ")
        .find(x => x.startsWith("MicroDocEmojis="));

    if (saved)
        emojiPicker.value =
            decodeURIComponent(saved.substring("MicroDocEmojis=".length));

    let lastEditor = null;
    let lastSelection = null;

    const segmenter = new Intl.Segmenter(undefined, {
        granularity: "grapheme"
    });

    // Remember the active editor and its selection.
    document.addEventListener("focusin", e => {
        if (e.target.matches("textarea, input, [contenteditable=true], [contenteditable=plaintext-only]") && e.target !== emojiPicker) {
            lastEditor = e.target;
            setTimeout(() => SaveSelection(), 0);
        }
    });

    document.addEventListener("selectionchange", SaveSelection);

    function SaveSelection() {
        if (!lastEditor) return;

        if (lastEditor instanceof HTMLTextAreaElement ||
            lastEditor instanceof HTMLInputElement) {
            lastSelection = {
                start: lastEditor.selectionStart,
                end: lastEditor.selectionEnd
            };
        }
        else {
            const selection = window.getSelection();

            if (selection.rangeCount &&
                lastEditor.contains(selection.anchorNode))
                lastSelection = selection.getRangeAt(0).cloneRange();
        }
    }

    // capture mousedown coordinates to distinguish mouse selection from click
    let mouseDownX = 0;
    let mouseDownY = 0;

    emojiPicker.addEventListener("mousedown", event => {
        mouseDownX = event.clientX;
        mouseDownY = event.clientY;
    });

    // Find the emoji at the mouse position.
    emojiPicker.addEventListener("click", e => {
        const dx = event.clientX - mouseDownX;
        const dy = event.clientY - mouseDownY;
        const distance = Math.sqrt(dx * dx + dy * dy);
        // treat as selection/drag, not a click
        if (distance > 5)
            return;

        const emoji = GetClickedEmoji(e.target);

        if (!emoji)
            return;

        e.preventDefault();
        InsertIntoEditor(emoji);
    });

    // Save the complete emoji collection.
    emojiPicker.addEventListener("blur", () => {
        document.cookie =
            "MicroDocEmojis=" +
            encodeURIComponent(emojiPicker.value) +
            "; max-age=31536000; path=/; SameSite=Lax";
    });

    function GetClickedEmoji(input) {
        const segments = [...segmenter.segment(input.value)];
        const position = input.selectionStart;

        // Emoji immediately after cursor.
        let emoji = segments.find(s => s.index === position);

        if (emoji && !/^\s+$/u.test(emoji.segment))
            return emoji.segment;

        // Otherwise, find the previous non-whitespace character.
        const previous = segments.findLast(s => s.index < position);

        return previous && !/^\s+$/u.test(previous.segment)
            ? previous.segment
            : null;
    }

    function InsertIntoEditor(text) {
        if (!lastEditor?.isConnected) return;

        if (lastEditor instanceof HTMLTextAreaElement ||
            lastEditor instanceof HTMLInputElement) {

            const start = lastSelection?.start ?? lastEditor.value.length;
            const end = lastSelection?.end ?? start;

            lastEditor.focus();
            document.execCommand("insertText", false, text);
        }
        else {
            const selection = window.getSelection();

            if (!lastSelection ||
                !lastEditor.contains(lastSelection.startContainer))
                return;

            if (typeof lastEditor.cancelSave !== 'undefined')
                lastEditor.cancelSave = true;

            selection.removeAllRanges();
            selection.addRange(lastSelection);

            lastEditor.focus();
            document.execCommand("insertText", false, text);

            lastSelection = selection.rangeCount
                ? selection.getRangeAt(0).cloneRange()
                : null;
        }

        lastEditor.dispatchEvent(new Event("input", {
            bubbles: true
        }));
    }
}