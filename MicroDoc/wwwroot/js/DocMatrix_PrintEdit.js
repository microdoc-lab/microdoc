DocMatrix.prototype.InitPrintEdit = function (options) {
    this.debug('InitPrintEdit');

    var modal = this.printModal();

    if (modal.RestorePrintModalFromBackgroundInited)
        return;

    // restore modal from background on click
    modal.addEventListener("click", async event => await this.RestorePrintModalFromBackground());

    modal.RestorePrintModalFromBackgroundInited = true;
}

DocMatrix.prototype.behaviors.push(DocMatrix.prototype.InitPrintEdit);

DocMatrix.prototype.EditPrintDocument = async function () {
    this.log("EditPrintDocument");

    if (!this.isPrintModalOpened())
        return;

    var container = this.printContainer();

    var selectedHeading = container.querySelector("doc :is(h1, h2, h3).selected");

    if (!selectedHeading)
        return;

    var docInReport = selectedHeading.closest("doc");

    // obtain document context
    const domain = docInReport.dataset.domain;
    const documentId = docInReport.dataset.id;

    // find selected heading index
    const headings = docInReport.querySelectorAll("h1, h2, h3");
    const headingIndex = [...headings].indexOf(selectedHeading);

    // open document
    var result = await this.explorer().LoadAndOpenDocument(domain, documentId, headingIndex);
    if (!result)
        return;

    var modal = this.printModal();

    // init modal restore info (domain, documentId, headingIndex)
    modal.restoreInfo = { domain: domain, documentId: documentId, headingIndex: headingIndex };

    // send modal to background
    modal.classList.add("background");

    // locate opened document
    const docElement = this.explorer().docElement(domain, documentId);
    if (!docElement)
        return;

    // switch to edit mode
    const mode = docElement.getAttribute("mode");
    if (mode == "view")
        this.explorer().ToggleMode(docElement);
}

DocMatrix.prototype.RestorePrintModalFromBackground = async function () {
    if (!this.isPrintModalOpened())
        return;

    if (!this.isPrintModalBackground())
        return;

    var modal = this.printModal();
    var container = this.printContainer();

    // obtain restore context
    const domain = modal.restoreInfo.domain;
    const documentId = modal.restoreInfo.documentId;
    const headingIndex = modal.restoreInfo.headingIndex;

    // save editing document
    const docElement = this.explorer().docElement(domain, documentId);
    if (docElement) {
        const mode = docElement.getAttribute("mode");
        if (mode == "edit")
            await this.explorer().ToggleMode(docElement);
    }

    // restore modal from background
    modal.classList.remove("background");

    // locate doc in modal
    const docInReport = this.docInReport(domain, documentId);
    if (!docInReport)
        return;

    // locate heading to select
    const headings = docInReport.querySelectorAll("h1, h2, h3");
    const heading = headingIndex < headings.length ? headings[headingIndex] : headings[0];

    if (!heading)
        return;

    // select heading
    SelectElement(heading);

    // scroll to clicked heading (print preview TOC)
    if (!IsFullyVisibleAndAboveMiddle(heading, container))
        heading.scrollIntoView({ behavior: "auto", block: "start" });

    modal.scrollTo({ behavior: 'auto', top: 0 });

    // add selected class to heading
    container.querySelectorAll("h1, h2, h3").forEach(heading => heading.classList.remove('selected'));
    heading.classList.add('selected');

    // update browser URL
    modal.restoreCallback();
}