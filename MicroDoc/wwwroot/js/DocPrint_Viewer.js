DocPrint.prototype.InitViewer = function (options) {
    this.debug('InitViewer');

    const container = this.element;
    const printArea = this.printArea();

    // intercept Ctrl+C event and perform custom copy logic
    printArea.addEventListener("copy", event => {
        // selection should exist
        const selection = window.getSelection();
        if (!selection || selection.isCollapsed || selection.anchorNode != selection.focusNode)
            return;

        var docElement = selection.anchorNode.closest("doc");
        if (!docElement)
            return;

        docElement.doc.HandleDocumentCopy(event);
    });

    // capture mousedown coordinates to distinguish mouse selection from click
    let mouseDownX = 0;
    let mouseDownY = 0;

    printArea.addEventListener("mousedown", event => {
        mouseDownX = event.clientX;
        mouseDownY = event.clientY;
    });

    // select heading when document section clicked
    printArea.addEventListener("click", async event => {
        const dx = event.clientX - mouseDownX;
        const dy = event.clientY - mouseDownY;
        const distance = Math.sqrt(dx * dx + dy * dy);
        // treat as selection/drag, not a click
        if (distance > 5)
            return;

        await this.explorer().HandleDocumentClick(event, true, printArea, true);
    });

    // remove heading selection when user starts selection
    printArea.addEventListener("pointerdown", event => {
        const selection = window.getSelection();

        if (selection?.rangeCount && IsHeadingSelection(selection))
            selection.removeAllRanges();
    });

    // synchronize absolute positioned <gallery> marginTop with document viewer scrollTop
    // manually clip absolute positioned <gallery> outside document viewer bounds
    printArea.addEventListener("scroll", () => AdjustImageGalleryPositionAndVisibility(printArea));

    // TOC scrolling
    this.scrollPositionPrint = 0;
    const itemHeight = parseFloat(getComputedStyle(container).getPropertyValue('--item-height'));
    container.addEventListener('wheel', e => {
        const rect = container.getBoundingClientRect();

        const withinBounds =
            event.clientX >= rect.left &&
            event.clientX <= rect.left + 300;

        if (!withinBounds)
            return;

        e.preventDefault();

        const tocHeight = itemHeight * (parseFloat(getComputedStyle(container).getPropertyValue('--container-headingCount')) + 1);
        const maxScroll = tocHeight - container.offsetHeight;

        this.scrollPositionPrint += e.deltaY / 2;
        this.scrollPositionPrint = Math.max(0, Math.min(maxScroll, this.scrollPositionPrint));

        container.style.setProperty('--container-offsetY', `${this.scrollPositionPrint}px`);
    }, { passive: false });

}

DocPrint.prototype.behaviors.push(DocPrint.prototype.InitViewer);

DocPrint.prototype.OpenPrintColumn = function (document) {
    if (this.isPrintModalOpened())
        return;

    if (this.isPrintModalBackground())
        return;

    const domain = this.domain;

    this.log(`OpenPrintColumn domain: ${domain}, document: ${document}`);

    const modal = this.printModal();
    const container = this.element;
    const printArea = this.printArea();
    const printTitle = this.printTitle();

    // combine HTML for all doc rows in a specified column
    var html = "";
    this.explorer().docMatrix().grid().querySelectorAll(`tr td[data-document="${document}"] doc`).forEach(doc => {
        const style = getComputedStyle(doc.closest("tr"));
        const isVisible = style.display !== "none";

        if (isVisible && doc.dataset.content)
            html += doc.outerHTML;
    });

    // update title
    printTitle.textContent = document + ".txt";
    printTitle.dataset.document = document;

    // update container HTML
    printArea.innerHTML = html;

    // remove hover style
    printArea.querySelectorAll(".hover").forEach(el => el.classList.remove("hover"));

    // remove selected style
    printArea.querySelectorAll(".selected").forEach(el => el.classList.remove("selected"));

    // remove preview class
    printArea.querySelectorAll("doc").forEach(doc => {
        doc.classList.remove("preview");
        doc.dataset.content = "";
    });

    // number Headings
    this.NumberPrintHeadings();

    // show container
    modal.style.display = "block";

    container.style.setProperty('--container-height', `${container.offsetHeight}px`);

    SelectAndScrollViewer(printArea, 0, printArea);

    AdjustImageGalleryPositionAndVisibility(printArea);

    this.explorer().OnColumnPrintDialogOpened(document);
    modal.restoreCallback = () => this.explorer().OnColumnPrintDialogOpened(document);
}

DocPrint.prototype.OpenPrintDocument = function (docElement) {
    if (this.isPrintModalOpened())
        return;

    if (this.isPrintModalBackground())
        return;

    const domain = this.domain;
    const documentId = docElement.dataset.id;
    const document = docElement.dataset.document;
    const tagpath = docElement.dataset.tagpath;

    this.log(`OpenPrintDocument domain: ${domain}, documentId: ${documentId}`);

    const modal = this.printModal();
    const container = this.element;
    const printArea = this.printArea();
    const printTitle = this.printTitle();

    // get doc HTML
    var html = docElement.doc.docViewer().innerHTML;

    // update title
    printTitle.textContent = DocParser.DocPath(documentId);
    printTitle.dataset.document = document;

    // clone document
    var docClone = window.document.createElement("doc");
    docClone.classList.add("doc");
    docClone.dataset.domain = domain;
    docClone.dataset.id = documentId;
    docClone.dataset.document = document;
    docClone.dataset.tagpath = tagpath;

    // update container HTML
    docClone.innerHTML = html;
    printArea.replaceChildren();
    printArea.appendChild(docClone);

    // remove hover style
    printArea.querySelectorAll(".hover").forEach(el => el.classList.remove("hover"));

    // remove selected style
    printArea.querySelectorAll(".selected").forEach(el => el.classList.remove("selected"));

    // number Headings
    this.NumberPrintHeadings();

    // show container
    modal.style.display = "block";

    container.style.setProperty('--container-height', `${container.offsetHeight}px`);

    SelectAndScrollViewer(printArea, 0, printArea);

    AdjustImageGalleryPositionAndVisibility(printArea);

    this.explorer().OnDocumentPrintDialogOpened(docElement.doc);
    modal.restoreCallback = () => this.explorer().OnDocumentPrintDialogOpened(docElement.doc);
}

DocPrint.prototype.NumberPrintHeadings = function (e) {
    const container = this.element;
    const printArea = this.printArea();

    // number Headings
    var headingIndex = 0;
    printArea.querySelectorAll("h1, h2, h3").forEach(heading => {
        heading.style.setProperty('--index', headingIndex++);
        heading.setAttribute("content", heading.textContent);
        heading.title = heading.textContent;
    });

    container.style.setProperty('--container-headingCount', headingIndex);
    container.style.setProperty('--container-offsetY', "0px");
}

DocPrint.prototype.TryClosePrintPreview = function (e) {
    if (!this.isPrintModalOpened())
        return false;

    if (this.isPrintModalBackground())
        return false;

    e.preventDefault();
    e.stopImmediatePropagation();

    this.ClosePrint();

    return true;
}

DocPrint.prototype.ClosePrint = function () {
    this.log("ClosePrint");

    if (!this.isPrintModalOpened())
        return;

    var modal = this.printModal();
    var printArea = this.printArea();

    printArea.dataset.document = "";
    printArea.innerHTML = "";
    modal.style.display = "none";

    modal.restoreInfo = null;
    modal.restoreCallback = null;

    // activate recent document
    this.explorer().ActivateRecentDocument();
}

DocPrint.prototype.CopyPrint = async function () {
    this.log("CopyPrint");

    if (!this.isPrintModalOpened())
        return;

    var printArea = this.printArea();

    await CopyFormatted(printArea);
}

DocPrint.prototype.DialogPrint = async function (event) {
    this.log("DialogPrint");

    if (!this.isPrintModalOpened())
        return;

    var printArea = this.printArea();
    var printTitle = this.printTitle();

    PrintElement(printArea, printTitle.textContent, event.altKey);
}

DocPrint.prototype.DialogPrintImages = async function (event) {
    this.log("DialogPrintImages");

    if (!this.isPrintModalOpened())
        return;

    var printArea = this.printArea();
    var printTitle = this.printTitle();

    var clone = TransformGalleriesToImagePages(printArea);

    PrintElement(clone, printTitle.textContent + " images", event.altKey);
}

function DocumentSetDocPrintHeight() {
    document.querySelectorAll(".explorer .docPrint").forEach(docContainer =>
        docContainer.style.setProperty('--container-height', `${docContainer.offsetHeight}px`));
}