// Api
Explorer.prototype.overlay = function () { return this.element.querySelector(".overlay"); }
Explorer.prototype.toolbar = function () { return this.element.querySelector(".overlay .toolbar"); }
Explorer.prototype.docElement = function (domain, documentId) { return this.element.querySelector(`.overlay > .doc[data-domain="${domain}"][data-id="${documentId}"]`); }
Explorer.prototype.docElementByIndex = function (index) { return this.element.querySelector(`.overlay > .doc[data-docindex="${index}"]`); }
Explorer.prototype.docSelected = function () { return this.element.querySelector(".overlay .doc.selected"); }

Explorer.prototype.CloseDocument = function (docElement) {
    const docMatrix = this.docMatrix();
    const overlay = this.overlay();
    const toolbar = this.toolbar();

    // Obtain document context
    const domain = docElement.dataset.domain;
    const documentId = docElement.dataset.id;

    this.log(`CloseDocument domain: ${domain}, documentId: ${documentId}`);

    // remove docElement
    overlay.removeChild(docElement);
    // hide toolbar
    toolbar.style.visibility = "hidden";
    // reset toolbar context
    toolbar.dataset.domain = null;
    toolbar.dataset.id = null;

    docMatrix.UnselectDocument(docElement);
    this.OnDocumentClosed(docElement.doc);
}