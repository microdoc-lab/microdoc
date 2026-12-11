var docPrintInstanceId = 0;

function DocPrint(element, options = {}) {
    if (!element) return;

    if (!options) options = {};

    this.instanceId = ++docPrintInstanceId;
    this.options = options;

    this.UpdateElement(element);

    this.debug(`new instance #${this.instanceId}`);
}

DocPrint.prototype.UpdateElement = function (element) {
    this.id = element.id;
    this.element = element;
    this.element.docPrint = this;
    if (this.options.style)
        this.element.setAttribute('style', this.options.style);
}

// Logging
DocPrint.prototype.debug = function (text) { console.debug(`DocPrint #${this.id}: ${text}`); }
DocPrint.prototype.info = function (text) { console.info(`DocPrint #${this.id}: ${text}`); }
DocPrint.prototype.log = function (text) { console.log(`DocPrint #${this.id}: ${text}`); }
DocPrint.prototype.warn = function (text) { console.warn(`DocPrint #${this.id}: ${text}`); }
DocPrint.prototype.error = function (text, error) { console.error(`DocPrint #${this.id}: ${text}`, error); alert(text + "\n\n" + LocalizeError(error)); }

DocPrint.prototype.behaviors = [];
DocPrint.prototype.InitBehaviors = function () {
    // Run initialization
    for (const init of this.behaviors) {
        init.call(this, this.options);
    }
}

DocPrint.prototype.changeHandlers = [];
DocPrint.prototype.ApplyChanges = async function (change) {
    for (const handler of this.changeHandlers) {
        await handler.call(this, change);
    }
}

// Api
DocPrint.prototype.explorer = function () { return this.element.closest(".explorer").explorer; }
DocPrint.prototype.docMatrix = function () { return this.element.closest(".explorer").querySelector(".docmatrix").docMatrix; }
DocPrint.prototype.printModal = function () { return this.element.closest(".explorer").querySelector(".print-modal"); }
DocPrint.prototype.isPrintModalOpened = function () { return this.element.closest(".explorer").querySelector(".print-modal").style.display == "block"; }
DocPrint.prototype.isPrintModalBackground = function () { return this.element.closest(".explorer").querySelector(".print-modal").classList.contains("background"); }
DocPrint.prototype.printArea = function () { return this.element.closest(".explorer").querySelector(".docPrint .print-area"); }
DocPrint.prototype.printTitle = function () { return this.element.closest(".explorer").querySelector(".docPrint .toolbar .title"); }
DocPrint.prototype.docInReport = function (domain, documentId) { return this.element.closest(".explorer").querySelector(`.print-modal doc[data-domain="${domain}"][data-id="${documentId}"]`); }
