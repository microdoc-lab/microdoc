// Api
Explorer.prototype.overlay = function () { return this.element.querySelector(".overlay"); }
Explorer.prototype.toolbar = function () { return this.element.querySelector(".overlay .toolbar"); }
Explorer.prototype.docElement = function (domain, documentId) { return this.element.querySelector(`.overlay > .doc[data-domain="${domain}"][data-id="${documentId}"]`); }
Explorer.prototype.docElementByIndex = function (index) { return this.element.querySelector(`.overlay > .doc[data-docindex="${index}"]`); }
Explorer.prototype.docSelected = function () { return this.element.querySelector(".overlay .doc.selected"); }

// Api

// #region Document Open/Close

Explorer.prototype.LoadAndOpenDocument = async function (domain, documentId, headingIndex, silentError) {
    this.log(`LoadAndOpenDocument domain: ${domain}, documentId: ${documentId}, headingIndex: ${headingIndex}, silentError: ${silentError}`);

    const docPath = DocParser.DocPath(documentId);

    const docType = DocParser.DocType(documentId);
    if (docType == ".changes")
        documentId = DocParser.DocIdWithoutExtension(documentId);

    const version = DocParser.DocVersion(docType);
    if (version)
        documentId = DocParser.DocIdWithoutExtension(documentId);

    // load document content
    switch (true) {
        case docType === ".changes":
            var response = await this.service.LoadDocumentChanges(domain, documentId);
            var readOnly = true;
            break;

        case typeof version === "number":
            var response = await this.service.LoadDocumentVersion(domain, documentId, version);
            var readOnly = true;
            break;

        default:
            var response = await this.service.LoadDocument(domain, documentId);
            break;
    }

    if (!response.ok) {
        if (silentError)
            return false;

        this.error(format(Loc.Document_LoadFailed, docPath), await response.text());
        return false;
    }

    const doc = await response.json();

    documentId = doc.id;
    const documentVersion = doc.version;
    const documentContent = doc.content;
    const documentHtml = doc.html;

    // open document in overlay
    this.OpenDocument(domain, documentId, documentVersion, documentContent, documentHtml, headingIndex, !documentContent && isInRole("w", domain, documentId) && !readOnly ? "edit" : "view");
    return true;
}

Explorer.prototype.OpenDocument = function (domain, documentId, documentVersion, documentContent, documentHtml, headingIndex, mode) {
    this.log(`OpenDocument domain: ${domain}, documentId: ${documentId}, version: ${documentVersion}, headingIndex: ${headingIndex}, mode: ${mode}`);

    const overlay = this.overlay();

    // if document already opened - just focus it
    var docElement = this.docElement(domain, documentId);
    if (docElement) {
        // select and scroll viewer/editor depending on current mode
        var currentMode = docElement.getAttribute("mode");
        if (currentMode == "view")
            docElement.doc.docViewer().SelectAndScroll(headingIndex);

        if (currentMode == "edit")
            docElement.doc.txtEditor().SelectAndScroll(headingIndex);

        // switch view to edit
        if (currentMode == "view" && mode == "edit")
            this.ToggleMode(docElement);
        return false;
    }

    // clone doc element from template
    var template = document.getElementById(this.templateDocId);
    docElement = template.cloneNode(true);
    docElement.id = "";

    // bind doc properties
    docElement.setAttribute("mode", mode);
    docElement.dataset.domain = domain;
    docElement.dataset.id = documentId;
    docElement.dataset.version = documentVersion;
    docElement.dataset.tagpath = DocParser.DocTagPath(documentId);
    docElement.dataset.document = DocParser.DocName(documentId);
    docElement.dataset.content = documentContent;

    docElement.querySelector(".label").textContent = DocParser.DocPath(documentId);
    docElement.querySelector(".viewer").innerHTML = documentHtml;
    docElement.querySelector(".editor").value = documentContent;

    // remove hover style
    docElement.querySelector(".viewer").querySelectorAll(".hover").forEach(el => el.classList.remove("hover"));

    // remove selected style
    docElement.querySelector(".viewer").querySelectorAll(".selected").forEach(el => el.classList.remove("selected"));

    // setup client component
    var options = {};
    const doc = new Doc(docElement, options);
    doc.domain = domain;
    doc.documentId = documentId;

    // add component to DOM
    this.NumberNewDocument(docElement);
    overlay.appendChild(docElement);
    this.SetOverlayChildCount();

    // init component behaviors
    doc.InitBehaviors();

    // select and scroll viewer/editor depending on specified mode
    if (mode == "view") {
        var docViewer = docElement.doc.docViewer();
        docViewer.SelectAndScroll(headingIndex);
        AdjustImageGalleryPositionAndVisibility(docViewer);
        docElement.doc.TurnCodeBlocksContentEditable();
    }

    if (mode == "edit") {
        var txtEditor = docElement.doc.txtEditor();
        txtEditor.SelectAndScroll(headingIndex);
    }
}

Explorer.prototype.CloseDocument = function (docElement) {
    const overlay = this.overlay();
    const toolbar = this.toolbar();

    // obtain document context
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

    this.UnselectDocument(docElement);
    this.OnDocumentClosed(docElement.doc);
}

// #endregion

// #region Document Click

Explorer.prototype.HandleDocumentClick = async function (event, select, container, scrollOnSelect) {
    // open embeded link
    const link = event.target.closest("a");
    // link should be document-related
    if (link && link.dataset.document) {
        event.preventDefault();

        // select link
        SelectElement(link);

        // obtain document properties
        const href = link.getAttribute("href");
        const data = DocParser.ParseLinkHref(href);
        const domain = data.domain ?? this.domain;
        const documentId = data.documentId;

        this.log(`OpenLink domain: ${domain}, documentId: ${documentId}`);

        if (domain == this.domain)
            this.LoadAndOpenDocument(domain, documentId);
        else
            window.domain.OpenExplorer(domain, documentId);

        return true;
    }

    if (select) {
        // find possible clicked image
        const imageWrapper = event.target.closest("imgw");
        if (imageWrapper) {
            const span = imageWrapper.querySelector("span");

            const docElement = imageWrapper.closest(".doc, doc");
            const domain = docElement.dataset.domain;
            const documentId = docElement.dataset.id;
            const imageName = span.textContent;

            this.log(`SelectImage domain: ${domain}, documentId: ${documentId}, imageName: ${imageName}`);
            // select image
            SelectElement(span);

            // select docElement
            this.SelectDocument(docElement);

            if (container) {
                // add selected class to image
                container.querySelectorAll("imgw").forEach(imgw => imgw.classList.remove('selected'));
                imageWrapper.classList.add('selected');

                // notify SoftHover to show image preview
                imageWrapper.cancelHover = false;
                setTimeout(() => {
                    if (imageWrapper.cancelHover)
                        return;

                    pointeroverRaise(imageWrapper);
                }, 200);
            }
            return false;
        }

        if (event.target.isContentEditable)
            return;

        // find & check the section
        var section = event.target.closest("section");

        if (!section) {
            const docElement = event.target.closest(".doc, doc");
            if (docElement) {
                section = docElement.querySelector("section");
            }
        }

        if (section) {
            // obtain section heading
            var heading = section.querySelector("h1, h2, h3");
            if (heading) {
                const docElement = heading.closest(".doc, doc");
                const domain = docElement.dataset.domain;
                const documentId = docElement.dataset.id;
                const headingText = heading.textContent;

                this.log(`SelectHeading domain: ${domain}, documentId: ${documentId}, headingText: ${headingText}`);

                // unselect all images
                container.querySelectorAll("imgw").forEach(imgw => imgw.classList.remove('selected'));

                // select heading
                SelectElement(heading);

                // select docElement
                this.SelectDocument(docElement);

                if (container) {
                    // scroll to clicked heading (print preview TOC)
                    if (scrollOnSelect && !IsFullyVisibleAndAboveMiddle(heading, container))
                        heading.scrollIntoView({ behavior: "auto", block: "start" });

                    this.docPrint().printModal().scrollTo({ behavior: 'auto', top: 0 });

                    window.scrollTo({ behavior: 'auto', top: 0 });

                    // add selected class to heading
                    container.querySelectorAll("h1, h2, h3").forEach(heading => heading.classList.remove('selected'));
                    heading.classList.add('selected');
                }

                return true;
            }
        }
    }

    return false;
}

// #endregion

// #region Document Selection

Explorer.prototype.SelectDocument = function (docElement) {
    // remove selection from all documents
    // selection should exist
    const selection = window.getSelection();
    if (selection && !selection.isCollapsed) {
        const anchorElement = selection.anchorNode.nodeType === Node.ELEMENT_NODE
            ? selection.anchorNode
            : selection.anchorNode.parentElement;

        const selectionDocElement = anchorElement?.closest(".doc");
        if (selectionDocElement && selectionDocElement !== docElement) {
            selection.removeAllRanges();
        }
    }

    // add selection to the clicked document
    this.overlay().querySelectorAll(".doc").forEach(doc => doc.classList.remove('selected'));
    docElement.classList.add("selected");

    // Select document in DocMatrix
    this.docMatrix().SelectDocument(docElement);
}

Explorer.prototype.UnselectDocument = function (docElement) {
    docElement.classList.remove("selected");

    // Unselect document in DocMatrix
    this.docMatrix().UnselectDocument(docElement);
}

// #endregion