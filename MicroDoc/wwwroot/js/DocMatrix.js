var docMatrixInstanceId = 0;

function DocMatrix(element, options = {}) {
    if (!element) return;

    if (!options) options = {};

    this.instanceId = ++docMatrixInstanceId;
    this.options = options;
    this.service = new DocMatrixService();

    this.UpdateElement(element);

    this.debug(`new instance #${this.instanceId}`);
}

DocMatrix.prototype.UpdateElement = function (element) {
    this.id = element.id;
    this.element = element;
    this.element.docMatrix = this;
    if (this.options.style)
        this.element.setAttribute('style', this.options.style);
}

// Logging
DocMatrix.prototype.debug = function (text) { console.debug(`DocMatrix #${this.id}: ${text}`); }
DocMatrix.prototype.info = function (text) { console.info(`DocMatrix #${this.id}: ${text}`); }
DocMatrix.prototype.log = function (text) { console.log(`DocMatrix #${this.id}: ${text}`); }
DocMatrix.prototype.warn = function (text) { console.warn(`DocMatrix #${this.id}: ${text}`); }
DocMatrix.prototype.error = function (text, error) { console.error(`DocMatrix #${this.id}: ${text}`, error); alert(text + "\n\n" + LocalizeError(error)); }

DocMatrix.prototype.behaviors = [];
DocMatrix.prototype.InitBehaviors = function () {
    // Run initialization
    for (const init of this.behaviors) {
        init.call(this, this.options);
    }
}

DocMatrix.prototype.changeHandlers = [];
DocMatrix.prototype.ApplyChanges = async function (change) {
    for (const handler of this.changeHandlers) {
        await handler.call(this, change);
    }
}

// Api
DocMatrix.prototype.explorer = function () { return this.element.closest(".explorer").explorer; }
DocMatrix.prototype.overlay = function () { return this.element.closest(".explorer").querySelector(".overlay"); }
DocMatrix.prototype.overlayPreview = function () { return this.element.closest(".explorer").querySelector(".overlay-preview"); }
DocMatrix.prototype.modal = function () { return this.element.closest(".explorer").querySelector(".modal"); }
DocMatrix.prototype.isModalOpened = function () { return this.element.closest(".explorer").querySelector(".modal").style.display == "block"; }
DocMatrix.prototype.isModalBackground = function () { return this.element.closest(".explorer").querySelector(".modal").classList.contains("background"); }
DocMatrix.prototype.docContainer = function () { return this.element.closest(".explorer").querySelector(".modal .doc-container"); }
DocMatrix.prototype.printContainer = function () { return this.element.closest(".explorer").querySelector(".modal .doc-container .scroll-area"); }
DocMatrix.prototype.printTitle = function () { return this.element.closest(".explorer").querySelector(".modal .doc-container .toolbar .title"); }
DocMatrix.prototype.grid = function () { return this.element.querySelector(".grid"); }
DocMatrix.prototype.gridHeader = function () { return this.element.querySelector(".grid tr"); }

DocMatrix.prototype.tagRow = function (tag) { return this.element.querySelector(`.grid > tbody > tr[data-id="${tag}"]`); }
DocMatrix.prototype.docElement = function (domain, documentId) { return this.element.closest(".explorer").querySelector(`.overlay > .doc[data-domain="${domain}"][data-id="${documentId}"]`); }
DocMatrix.prototype.docElementByIndex = function (index) { return this.element.closest(".explorer").querySelector(`.overlay > .doc[data-docindex="${index}"]`); }
DocMatrix.prototype.docInCell = function (domain, documentId) { return this.element.querySelector(`.grid > tbody > tr > td doc[data-domain="${domain}"][data-id="${documentId}"]`); }
DocMatrix.prototype.docInReport = function (domain, documentId) { return this.element.closest(".explorer").querySelector(`.modal doc[data-domain="${domain}"][data-id="${documentId}"]`); }
DocMatrix.prototype.docSelected = function () { return this.element.closest(".explorer").querySelector(".overlay .doc.selected"); }

DocMatrix.prototype.Reload = async function () {
    return await this.Load(this.selectedTag, this.loadDeepLevels);
}

DocMatrix.prototype.Load = async function (selectedTag, loadDeepLevels) {
    loadDeepLevels = loadDeepLevels ?? this.loadDeepLevels;
    this.log(`Load selectedTag: ${selectedTag}, loadDeepLevels: ${loadDeepLevels}`);

    // capture state
    const searchStrings = this.GetSearchStrings();
    const selectedDocument = this.GetSelectedDocument();

    // Update model property
    this.selectedTag = selectedTag;
    this.loadDeepLevels = loadDeepLevels;

    // Reload HTML content
    const response = await this.service.DocMatrix(this.id, this.domain, this.selectedTag, this.loadDeepLevels);
    if (!response.ok) {
        this.error(Loc.DocMatrix_LoadFailed, await response.text());
        return false;
    }

    const parentElement = this.element.parentElement;
    ReplaceInnerHtml(parentElement, await response.text());

    // restore state
    this.Search(searchStrings);

    this.ScrollToSelectedRow();

    if (selectedDocument)
        this.SelectDocument(selectedDocument);

    return true;
}

// Service methods
function DocMatrixService() { }

DocMatrixService.prototype.DocMatrix = function (clientId, domain, selectedTag, loadDeepLevels) {
    return apiFetch(`/Home/DocMatrix?clientId=${clientId}&domain=${domain}&selectedTag=${selectedTag}&loadDeepLevels=${loadDeepLevels}`);
}

DocMatrixService.prototype.LoadDocument = function (domain, documentId) {
    return apiFetch(`/Home/LoadDocument?domain=${domain}&documentId=${documentId}`);
}

DocMatrixService.prototype.SaveDocument = function (domain, documentId, content) {
    return apiFetch("/Home/SaveDocument", {
        method: "POST",
        body: new URLSearchParams({
            domain: domain,
            documentId: documentId,
            content: content
        })
    });
}