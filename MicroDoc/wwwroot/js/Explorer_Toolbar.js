Explorer.prototype.InitToolbar = function (options) {
    this.debug('InitToolbar');

    var overlay = this.overlay();
    var toolbar = this.toolbar();
    var docPrint = this.docPrint();

    // show toolbar on mouseover
    overlay.addEventListener("mouseover", event => {
        // find & check docElement
        const docElement = event.target.closest(".doc");
        if (!docElement || !overlay.contains(docElement))
            return;

        // obtain document context
        const domain = docElement.dataset.domain;
        const documentId = docElement.dataset.id;

        // show toolbar
        toolbar.style.visibility = "visible";
        // set toolbar context
        toolbar.dataset.domain = domain;
        toolbar.dataset.id = documentId;
        toolbar.dataset.document = DocParser.DocName(documentId);

        this.PositionToolbar(docElement);
    });

    // hide toolbar on mouseout
    overlay.addEventListener("mouseout", event => {
        // find & check docElement
        const docElement = event.target.closest(".doc");
        if (!docElement)
            return;

        // Don't hide when moving between elements inside the same item.
        if (docElement.contains(event.relatedTarget))
            return;

        // Don't hide when moving over toolbar itself.
        if (toolbar.contains(event.relatedTarget))
            return;

        // hide toolbar
        toolbar.style.visibility = "hidden";
        // reset toolbar context
        toolbar.dataset.id = null;
        toolbar.dataset.document = null;
    });

    // open print document dialog
    toolbar.querySelector(".print").addEventListener("click", async event => {
        // obtain document context
        var domain = toolbar.dataset.domain;
        var documentId = toolbar.dataset.id;

        // find & check docElement
        var docElement = this.docElement(domain, documentId);
        if (!docElement)
            return;

        // activate document
        if (!docElement.doc.IsDocumentSelected())
            await this.ActivateDocumentOrLoadAndOpen(documentId);

        var txtEditor = docElement.doc.txtEditor();

        var mode = docElement.getAttribute("mode")
        if (mode == "edit" && isInRole("w", domain, documentId) && txtEditor.value != docElement.dataset.content)
            await docElement.doc.SaveDocument();

        await docPrint.OpenPrintDocument(docElement);
    });

    // open print document dialog
    toolbar.querySelector(".print-image").addEventListener("click", async event => {
        // obtain document context
        var domain = toolbar.dataset.domain;
        var documentId = toolbar.dataset.id;

        // find & check docElement
        var docElement = this.docElement(domain, documentId);
        if (!docElement)
            return;

        // activate document
        if (!docElement.doc.IsDocumentSelected())
            await this.ActivateDocumentOrLoadAndOpen(documentId);

        var span = docElement.querySelector("gallery imgw.selected span");
        if (!span)
            return;

        var docGallery = CreateSingleImageGallery(span);
        var clone = TransformGalleriesToImagePages(docGallery);

        const imageName = span.textContent;

        this.log(`PrintImage domain: ${domain}, documentId: ${documentId}, imageName: ${imageName}`);
        PrintElement(clone, imageName, event.altKey);
    });

    // toggle view/edit mode
    toolbar.querySelector(".view").addEventListener("click", async event => {
        // obtain document context
        var domain = toolbar.dataset.domain;
        var documentId = toolbar.dataset.id;

        // find & check docElement
        var docElement = this.docElement(domain, documentId);
        if (!docElement)
            return;

        // activate document
        if (!docElement.doc.IsDocumentSelected())
            await this.ActivateDocumentOrLoadAndOpen(documentId);

        await this.ToggleMode(docElement);
    });

    // delete document
    toolbar.querySelector(".delete").addEventListener("click", async event => {
        // obtain document context
        var domain = toolbar.dataset.domain;
        var documentId = toolbar.dataset.id;

        var docPath = DocParser.DocPath(documentId);

        // find & check docElement
        var docElement = this.docElement(domain, documentId);
        if (!docElement)
            return;

        // activate document
        if (!docElement.doc.IsDocumentSelected())
            await this.ActivateDocumentOrLoadAndOpen(documentId);

        if (!confirm(format(Loc.Document_DeletePrompt, docPath)))
            return;

        await docElement.doc.DeleteDocument();
    });

    // view document changes
    toolbar.querySelector(".changes").addEventListener("click", async event => {
        // obtain document context
        var domain = toolbar.dataset.domain;
        var documentId = toolbar.dataset.id;

        var docPath = DocParser.DocPath(documentId);

        // find & check docElement
        var docElement = this.docElement(domain, documentId);
        if (!docElement)
            return;

        // activate document
        if (!docElement.doc.IsDocumentSelected())
            await this.ActivateDocumentOrLoadAndOpen(documentId);

        await this.ActivateDocumentOrLoadAndOpen(documentId + ".changes");
    });

    // view document changes
    toolbar.querySelector(".diff").addEventListener("click", async event => {
        // obtain document context
        const domain = toolbar.dataset.domain;
        const documentId = toolbar.dataset.id;
        const docType = DocParser.DocType(documentId);

        // find & check docElement
        var docElement = this.docElement(domain, documentId);
        if (!docElement)
            return;

        // activate document
        if (!docElement.doc.IsDocumentSelected())
            await this.ActivateDocumentOrLoadAndOpen(documentId);

        switch (true) {
            case docType === ".changes":
                await docElement.doc.CreateDocCompareTicketVersions();
                break;

            default:
                await docElement.doc.CreateDocCompareTicket();
                break;
        }
    });

    // save document on close
    toolbar.querySelector(".close").addEventListener("click", async event => {
        // obtain document context
        var domain = toolbar.dataset.domain;
        var documentId = toolbar.dataset.id;

        // find & check docElement
        var docElement = this.docElement(domain, documentId);
        if (!docElement)
            return;

        // activate document
        if (!docElement.doc.IsDocumentSelected())
            await this.ActivateDocumentOrLoadAndOpen(documentId);

        var txtEditor = docElement.doc.txtEditor();

        var mode = docElement.getAttribute("mode")
        if (mode == "edit" && isInRole("w", domain, documentId) && txtEditor.value != docElement.dataset.content)
            await docElement.doc.SaveDocument();

        this.CloseDocument(docElement);
    });
}

Explorer.prototype.behaviors.push(Explorer.prototype.InitToolbar);

Explorer.prototype.PositionToolbar = function (docElement) {
    var overlay = this.overlay();
    var toolbar = this.toolbar();

    // position toolbar at the top-right corner of docElement
    const rect = docElement.getBoundingClientRect();
    const overlayRect = overlay.getBoundingClientRect();

    toolbar.style.left = `${rect.left - overlayRect.left}px`;
    toolbar.style.top = `${rect.top - overlayRect.top}px`;
    toolbar.style.width = `${rect.width - 18}px`;

    // obtain document context
    const domain = toolbar.dataset.domain;
    const documentId = toolbar.dataset.id;
    const docType = DocParser.DocType(documentId);

    // update view button icon
    var mode = docElement.getAttribute("mode");
    if (mode == "view")
        toolbar.querySelector(".view img").src = "/icons/Edit.png";
    else
        toolbar.querySelector(".view img").src = "/icons/View.png";

    // update toolbar buttons visibility
    toolbar.querySelector(".print").style.removeProperty('display');
    toolbar.querySelector(".print-image").style.removeProperty('display');
    toolbar.querySelector(".view").style.removeProperty('display');
    toolbar.querySelector(".delete").style.removeProperty('display');
    toolbar.querySelector(".changes").style.removeProperty('display');
    toolbar.querySelector(".diff").style.removeProperty('display');

    // don't show toolbar for root tag
    if (docType == ".changes") {
        toolbar.querySelector(".print-image").style.setProperty('display', 'none', 'important');
        toolbar.querySelector(".view").style.setProperty('display', 'none', 'important');
        toolbar.querySelector(".delete").style.setProperty('display', 'none', 'important');
        toolbar.querySelector(".changes").style.setProperty('display', 'none', 'important');
    }

    if (DocParser.DocVersion(docType)) {
        toolbar.querySelector(".view").style.setProperty('display', 'none', 'important');
        toolbar.querySelector(".delete").style.setProperty('display', 'none', 'important');
        toolbar.querySelector(".changes").style.setProperty('display', 'none', 'important');
        toolbar.querySelector(".diff").style.setProperty('display', 'none', 'important');
    }

    if (docType == ".txt" && mode == "view")
        toolbar.querySelector(".diff").style.setProperty('display', 'none', 'important');
}

Explorer.prototype.ToggleMode = async function (docElement) {
    const doc = docElement.doc;
    const domain = docElement.dataset.domain;
    const documentId = docElement.dataset.id;

    if (!isInRole("w", domain, documentId))
        return;

    const toolbar = this.toolbar();
    const docViewer = doc.docViewer();
    const txtEditor = doc.txtEditor();

    const mode = docElement.getAttribute("mode");

    this.log(`ToggleMode domain: ${domain}, documentId: ${documentId}, mode: ${mode}`);

    if (mode == "view") {
        const headingIndex = GetSelectedHeadingIndex(docViewer);

        docElement.setAttribute("mode", "edit");

        txtEditor.AdjustHeight(txtEditor);

        txtEditor.SelectAndScroll(headingIndex);
    }

    if (mode == "edit") {
        const headingIndex = GetHeadingIndexAtCursor(txtEditor);

        docElement.setAttribute("mode", "view");

        if (isInRole("w", domain, documentId) && txtEditor.value != docElement.dataset.content)
            await doc.SaveDocument();

        docViewer.SelectAndScroll(headingIndex);

        AdjustImageGalleryPositionAndVisibility(docViewer);
        docElement.doc.TurnCodeBlocksContentEditable();
    }

    this.PositionToolbar(docElement);
}