Doc.prototype.InitChanges = function (options) {
    this.debug('InitChanges');

    const docViewer = this.docViewer();

    const documentId = this.element.dataset.id;

    // Localize Document History
    const docType = DocParser.DocType(documentId);
    if (docType == ".changes") {
        LocalizeElement(docViewer);
    }
}

Doc.prototype.behaviors.push(Doc.prototype.InitChanges);