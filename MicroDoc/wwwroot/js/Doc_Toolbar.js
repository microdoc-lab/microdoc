Doc.prototype.InitToolbar = function (options) {
    this.debug('InitToolbar');

    var explorer = this.explorer();
    var docMatrix = this.docMatrix();
    var docViewer = this.docViewer();

    // copy document path to clipboard
    this.element.querySelector(".label").addEventListener("click", async event => {
        const documentId = this.element.dataset.id;
        const docPath = DocParser.DocPath(documentId);
        await navigator.clipboard.writeText(docPath);

        // activate document
        if (!this.IsDocumentSelected())
            await explorer.ActivateDocumentOrLoadAndOpen(documentId);
    });
}

Doc.prototype.behaviors.push(Doc.prototype.InitToolbar);

// Api
Doc.prototype.HandleDocumentCopy = function (event) {
    // obtain document context
    const documentId = this.element.dataset.id;

    // selection should exist
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed || selection.anchorNode != selection.focusNode)
        return;

    // copy heading commit: [tag] [tag] heading
    var heading = selection.anchorNode.closest("h1,h2,h3");
    if (heading) {
        var docPath = DocParser.DocTagPath(documentId);
        event.preventDefault();
        event.clipboardData.setData("text/plain", docPath + " " + heading.innerText);
        return;
    }

    // copy image link: [tag] [tag] document+image.png
    var imageContainer = selection.anchorNode.closest("imgw");
    if (imageContainer) {
        var imagePath = imageContainer.dataset.imagepath;
        event.preventDefault();
        event.clipboardData.setData("text/plain", imagePath);
        return;
    }
}