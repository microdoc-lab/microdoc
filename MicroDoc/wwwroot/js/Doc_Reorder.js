Doc.prototype.InitReorder = function (options) {
    this.debug('InitReorder');

    var explorer = this.explorer();
    if (!explorer)
        return;

    var overlay = explorer.overlay();
    var toolbar = explorer.toolbar();

    var docElement = this.element;

    docElement.addEventListener("dragover", e => {
        if (!overlay.draggedDoc)
            return;

        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
    });

    docElement.addEventListener("drop", e => {
        if (!overlay.draggedDoc)
            return;

        e.preventDefault();

        overlay.draggedDoc.doc.SwapDocs(docElement, true);
    });

    var grip = this.element.querySelector(".label");
    grip.draggable = true;

    grip.addEventListener("dragstart", e => {
        if (window.dragging) {
            e.preventDefault();
            return;
        }

        // obtain document context
        var domain = toolbar.dataset.domain;
        var documentId = toolbar.dataset.id;

        var docElement = explorer.docElement(domain, documentId);
        if (!docElement) {
            e.preventDefault();
            return;
        }

        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", documentId);
        e.dataTransfer.setData("application/x-drag-type", "Doc");

        overlay.draggedDoc = docElement;
    });

    grip.addEventListener("dragend", () => {
        overlay.draggedDoc = null;
    });
}

Doc.prototype.behaviors.push(Doc.prototype.InitReorder);

Doc.prototype.SwapDocs = function (target, restoreActiveDocument) {
    const sender = this.element;

    var explorer = this.explorer();
    var overlay = explorer.overlay();

    const selectedDocElement = explorer.docSelected();

    // Reorder DOM
    const parentList = overlay;
    const nodes = Array.from(parentList.children);
    const draggedIndex = nodes.indexOf(sender);
    const targetIndex = nodes.indexOf(target);

    if (draggedIndex === -1 || targetIndex === -1) return;

    if (draggedIndex >= targetIndex) {      // Insert before target                    
        parentList.insertBefore(sender, target);
    } else if (target.nextElementSibling) { // Insert after target                    
        parentList.insertBefore(sender, target.nextElementSibling);
    } else {                                // Insert last                    
        parentList.appendChild(sender);
    }

    explorer.RenumberDocuments();

    if (restoreActiveDocument && selectedDocElement) {
        var selectedHeadingIndex = explorer.state.GetCookieDocumentHeadingIndex(selectedDocElement.dataset.id);
        const mode = selectedDocElement.getAttribute("mode");

        // restore active document
        if (mode == "view")
            selectedDocElement.doc.docViewer().SelectAndScroll(selectedHeadingIndex);
        if (mode == "edit")
            selectedDocElement.doc.txtEditor().focus();
    }
}