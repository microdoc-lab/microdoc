DocMatrix.prototype.InitPreview = function (options) {
    this.debug('InitPreview');

    var grid = this.grid();

    // capture mousedown coordinates to distinguish mouse selection from click
    let mouseDownX = 0;
    let mouseDownY = 0;

    grid.addEventListener("mousedown", event => {
        mouseDownX = event.clientX;
        mouseDownY = event.clientY;
    });

    // open document by click in grid
    grid.addEventListener("click", async event => {
        const dx = event.clientX - mouseDownX;
        const dy = event.clientY - mouseDownY;
        const distance = Math.sqrt(dx * dx + dy * dy);
        // treat as selection/drag, not a click
        if (distance > 5)
            return;

        if (await this.explorer().HandleDocumentClick(event))
            return;

        // don't open document if user select some text in the cell
        const selection = window.getSelection();
        if (selection && !selection.isCollapsed)
            return;

        // check click was on doc
        var docInCell = event.target.closest("doc");

        // if clicked not on doc - check table cell
        if (!docInCell) {
            // find & check cell
            const docCell = event.target.closest("td");
            if (!docCell || !grid.contains(docCell))
                return;

            // obtain first doc in cell
            if (!docCell.classList.contains("misc"))
                docInCell = docCell.querySelector("doc");
            else {
                if (!isInRole("w", this.domain))
                    return;

                // click was made on MISC cell - create MISC document with custom name
                var docName = prompt(Loc.DocMatrix_NewPrompt);

                if (docName == null)
                    return;

                if (!docName.trim())
                    return;

                if (!DocParser.IsValidDocName(docName)) {
                    alert(Loc.DocMatrix_InvalidDocumentName);
                    return;
                }

                docInCell = docCell.querySelector(`doc[data-document="${docName}"]`);
                if (!docInCell) {
                    let domain = this.domain;
                    let documentId = DocParser.DocId(docCell.closest("tr").dataset.id, docName + ".txt");

                    let docPath = DocParser.DocPath(documentId);

                    // Save NEW empty document
                    const response = await this.explorer().service.SaveDocument(domain, documentId, 0, "", true);
                    if (!response.ok) {
                        this.error(format(Loc.Document_SaveFailed, docPath), await response.text());
                        return;
                    }

                    // PublishChanges
                    var data = await response.json();
                    await window.domain.PublishChanges(data.changes);

                    docInCell = docCell.querySelector(`doc[data-document="${docName}"]`);

                    var saveNewMisc = true;
                }
            }
        }

        if (!docInCell)
            return;

        // obtain document context
        const domain = docInCell.dataset.domain;
        const documentId = docInCell.dataset.id;
        var documentVersion = docInCell.dataset.version;
        const documentContent = docInCell.dataset.content;
        const documentHtml = docInCell.innerHTML;

        if (saveNewMisc)
            documentVersion--; // re-save on first version for blank Misc document

        // find clicked heading index
        var headingIndex = -1;
        const section = event.target.closest("section");
        if (section) {
            // obtain section heading
            var heading = section.querySelector("h1, h2, h3");

            // detect clicked heading index
            const headings = docInCell.querySelectorAll("h1, h2, h3");
            headingIndex = [...headings].indexOf(heading);

            // notify SoftHover to collapse section preview
            pointeroutRaise(section);
        }

        // open document in overlay
        this.explorer().OpenDocument(domain, documentId, documentVersion, documentContent, documentHtml, headingIndex, (event.ctrlKey || !documentContent) && isInRole("w", domain, documentId) ? "edit" : "view");

        // notify SoftHover to collapse grid preview
        pointeroutRaise(grid);
    });
}

DocMatrix.prototype.behaviors.push(DocMatrix.prototype.InitPreview);

DocMatrix.prototype.SelectDocument = function (docElement) {
    // obtain document context
    const domain = docElement.dataset.domain;
    const documentId = docElement.dataset.id;

    // Highlight selected document in grid
    var docInCell = this.docInCell(domain, documentId);
    if (docInCell) {
        const cell = docInCell.closest("td");
        this.grid().querySelectorAll("td").forEach(td => td.classList.remove('selected'));
        cell.classList.add('selected');
    }
}

DocMatrix.prototype.UnselectDocument = function (docElement) {
    // obtain document context
    const domain = docElement.dataset.domain;
    const documentId = docElement.dataset.id;

    // Remove selected document in grid
    var docInCell = this.docInCell(domain, documentId);
    if (docInCell) {
        const cell = docInCell.closest("td");
        cell.classList.remove('selected');
    }
}

