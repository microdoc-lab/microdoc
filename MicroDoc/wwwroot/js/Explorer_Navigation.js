Explorer.prototype.InitNavigation = function (options) {
    this.debug('InitNavigation');

    var tagTree = this.tagTree();
    var docMatrix = this.docMatrix();

    this.disableTagTreeDocMatrixSync = false;
    this.restoreOpenedDocuments = false;

    // synchronize DocMatrix with selected tag in TagTree
    // store selectedTag in cookie
    tagTree.options.OnTagSelected = tagTree.OnTagSelected = tagId => {
        this.selectedTag = tagId;
        this.state.SetCookieTag(this.selectedTag, this.search, this.loadDeepLevels);

        if (this.disableTagTreeDocMatrixSync)
            docMatrix.selectedTag = tagId;
        else {
            if (this.loadDeepLevels)
                docMatrix.ScrollToSelectedRow(tagId);
            else
                docMatrix.Load(tagId, this.loadDeepLevels);
        }
    };

    // store search in cookie
    tagTree.options.OnSearchChanged = tagTree.OnSearchChanged = value => {
        this.search = value;
        this.state.SetCookieTag(this.selectedTag, this.search, this.loadDeepLevels);
    };

    // store loadDeepLevels in cookie
    docMatrix.options.OnLoadDeepLevelsChanged = docMatrix.OnLoadDeepLevelsChanged = value => {
        this.loadDeepLevels = value;
        this.state.SetCookieTag(this.selectedTag, this.search, this.loadDeepLevels);
    };

    // store loadDeepLevels in cookie
    docMatrix.options.OnSearchChanged = docMatrix.OnSearchChanged = value => {
        this.state.SetCookieGridFilter(value);
    };

    // scroll docMatrix to selected tag
    setTimeout(() => docMatrix.ScrollToSelectedRow(), 0);
}

Explorer.prototype.behaviors.push(Explorer.prototype.InitNavigation);

Explorer.prototype.ActivateRecentDocument = async function () {
    var activeDocumentId = this.state.GetCookieRecentDocument();
    await this.ActivateDocumentOrLoadAndOpen(activeDocumentId);
}

Explorer.prototype.ActivateDocumentOrLoadAndOpen = async function (documentId) {
    this.log(`ActivateDocumentOrLoadAndOpen documentId: ${documentId}`);

    var docMatrix = this.docMatrix();
    var docPrint = this.docPrint();
    var imgPreview = this.imgPreview();

    if (docPrint.isPrintModalOpened() && !docPrint.isPrintModalBackground())
        docPrint.ClosePrint();

    if (!documentId) {
        if (!this.docSelected()) {
            // update domain title
            document.title = `${this.domain}`;

            // put domain URL in history
            window.domain.HistoryNavigate(`/${this.domain}`);
        }

        return;
    }

    ({ documentId, isDeep, isPrint } = DocParser.IsDocPrint(documentId));

    // try open column print dialog
    if (isPrint && !DocParser.DocType(documentId)) {
        const docTag = DocParser.TagParent(documentId);
        const document = DocParser.DocName(documentId);
        const { tag, search } = DocParser.ParseTagAndFilter(docTag);

        // navigate docMatrix to tag
        if (this.selectedTag != tag || this.loadDeepLevels != isDeep)
            await docMatrix.Load(tag, isDeep);

        // setup docMatrix filters
        if (search) {
            var filter = DocParser.ParseCookieGridFilterUrl(search);
            docMatrix.Search(filter);
        }

        docPrint.OpenPrintColumn(document);
        return;
    }

    ({ documentId, isPreview } = DocParser.IsImagePreview(documentId));

    // try open image preview dialog
    if (isPreview) {
        const imgw = this.element.querySelector(`.overlay > .doc .viewer imgw[data-imageid="${documentId}"]`);
        if (imgw) {
            // select image
            imgw.click();

            // unhover image
            imgw.cancelHover = true;
            pointeroutRaise(imgw);

            // OpenImagePreview
            imgPreview.OpenImagePreview(imgw);
            return;
        }
    }

    var selectedHeadingIndex = this.state.GetCookieDocumentHeadingIndex(documentId);

    // activate document or load document and open
    var docElement = this.docElement(this.domain, documentId);
    if (docElement) {
        const mode = docElement.getAttribute("mode");

        // restore active document
        if (mode == "view")
            docElement.doc.docViewer().SelectAndScroll(selectedHeadingIndex);
        if (mode == "edit")
            docElement.doc.txtEditor().focus();
    }
    else {
        const result = await this.LoadAndOpenDocument(this.domain, documentId, selectedHeadingIndex, true);
        if (!result) { 
            this.state.RemoveCookieDocument(documentId);

            if (!this.docSelected()) {
                // update domain title
                document.title = `${this.domain}`;

                // put domain URL in history
                window.domain.HistoryNavigate(`/${this.domain}`);
            }
        }
    }

    if (isPrint) {
        docElement = this.docElement(this.domain, documentId);
        if (docElement)
            docPrint.OpenPrintDocument(docElement);
    }
}

Explorer.prototype.OnDocumentActivated = function (doc, selectedHeadingIndex, source) {
    // capture document context
    const domain = doc.element.dataset.domain;
    const documentId = doc.element.dataset.id;
    const tagpath = DocParser.DocPath(documentId);

    this.log(`OnDocumentActivated documentId: ${documentId}, selectedHeadingIndex: ${selectedHeadingIndex}, source: ${source}`);

    const mode = doc.element.getAttribute("mode");

    if (selectedHeadingIndex == null) {
        if (mode == "view")
            selectedHeadingIndex = GetSelectedHeadingIndex(doc.docViewer());
        if (mode == "edit")
            selectedHeadingIndex = GetHeadingIndexAtCursor(doc.txtEditor());
    }

    // update document title
    document.title = `${domain} ${tagpath}`;

    // put document URL in history
    window.domain.HistoryNavigate(`/${domain}/${documentId}`);

    // swap documents
    if (!this.restoreOpenedDocuments) {
        // store active document
        this.state.AddCookieDocument(documentId, selectedHeadingIndex);

        const docElement = doc.element;
        const docIndex = Number(docElement.dataset.docindex);
        if (docIndex > 1) {
            const secondDocElement = this.docElementByIndex(1);
            doc.SwapDocs(secondDocElement);
        }

        this.RenumberDocuments();
    }
}

Explorer.prototype.OnColumnPrintDialogOpened = function (column) {
    // capture document context
    const domain = this.domain;
    const selectedTag = this.selectedTag;
    const tagpath = DocParser.TagPath("", selectedTag);
    const path = selectedTag + DocParser.GetCookieGridFilterUrl(this.state.cookieState.gridFilters);
    const deep = this.loadDeepLevels ? ".deep" : "";

    // update document title
    document.title = `${domain} ${tagpath} ${column} print`;

    // put document URL in history
    if (path)
        window.domain.HistoryNavigate(`/${domain}/${path}/${column}${deep}.print`);
    else
        window.domain.HistoryNavigate(`/${domain}/${column}${deep}.print`);
}

Explorer.prototype.OnDocumentPrintDialogOpened = function (doc) {
    // capture document context
    const domain = doc.element.dataset.domain;
    const documentId = doc.element.dataset.id;
    const tagpath = DocParser.DocPath(documentId);

    // update document title
    document.title = `${domain} ${tagpath} print`;

    // put document URL in history
    window.domain.HistoryNavigate(`/${domain}/${documentId}.print`);
}

Explorer.prototype.OnImagePreviewDialogOpened = function (imagePath, imageId) {
    // capture document context
    const domain = this.domain;

    // update document title
    document.title = `${domain} ${imagePath} preview`;

    // put document URL in history
    window.domain.HistoryNavigate(`/${domain}/${imageId}.preview`);
}

Explorer.prototype.OnDocumentEditorSelectionChanged = function (doc) {
    // capture document context
    const documentId = doc.element.dataset.id;
    const selectedHeadingIndex = GetHeadingIndexAtCursor(doc.txtEditor());

    // store active document
    this.state.AddCookieDocument(documentId, selectedHeadingIndex);
    this.RenumberDocuments();
}

Explorer.prototype.OnDocumentClosed = async function (doc) {
    // remove active document
    this.state.RemoveCookieDocument(doc.documentId);
    this.RenumberDocuments();

    // activate recent document
    this.ActivateRecentDocument();
}

Explorer.prototype.NumberNewDocument = function (docElement) {
    const docs = [...this.element.querySelectorAll(".overlay > .doc")];

    const maxIndex = docs.length
        ? Math.max(...docs.map(el => Number(el.dataset.docindex)))
        : -1;

    docElement.dataset.docindex = maxIndex + 1;
    docElement.style.setProperty('--index', maxIndex + 1);
}

Explorer.prototype.SetOverlayChildCount = function () {
    const docCount = this.element.querySelectorAll(".overlay > .doc").length;
    this.overlay().style.setProperty('--child-count', docCount);
}

Explorer.prototype.RenumberDocuments = function () {
    // renumber documents in overlay
    var index = 0;
    this.element.querySelectorAll(".overlay > .doc").forEach(docElement => {
        docElement.dataset.docindex = index;
        docElement.style.setProperty('--index', index);
        index++;
    });

    this.overlay().style.setProperty('--child-count', index);

    // renumber documents in cookie
    if (!this.restoreOpenedDocuments)
        this.state.RenumberCookieDocuments();
}