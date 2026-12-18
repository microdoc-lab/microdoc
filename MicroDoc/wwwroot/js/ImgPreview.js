var imgPreviewInstanceId = 0;

function ImgPreview(element, options = {}) {
    if (!element) return;

    if (!options) options = {};

    this.instanceId = ++imgPreviewInstanceId;
    this.options = options;

    this.UpdateElement(element);

    this.debug(`new instance #${this.instanceId}`);
}

ImgPreview.prototype.UpdateElement = function (element) {
    this.id = element.id;
    this.element = element;
    this.element.imgPreview = this;
    if (this.options.style)
        this.element.setAttribute('style', this.options.style);
}

// Logging
ImgPreview.prototype.debug = function (text) { console.debug(`ImgPreview #${this.id}: ${text}`); }
ImgPreview.prototype.info = function (text) { console.info(`ImgPreview #${this.id}: ${text}`); }
ImgPreview.prototype.log = function (text) { console.log(`ImgPreview #${this.id}: ${text}`); }
ImgPreview.prototype.warn = function (text) { console.warn(`ImgPreview #${this.id}: ${text}`); }
ImgPreview.prototype.error = function (text, error) { console.error(`ImgPreview #${this.id}: ${text}`, error); alert(text + "\n\n" + LocalizeError(error)); }

ImgPreview.prototype.behaviors = [];
ImgPreview.prototype.InitBehaviors = function () {
    // Run initialization
    for (const init of this.behaviors) {
        init.call(this, this.options);
    }
}

ImgPreview.prototype.changeHandlers = [];
ImgPreview.prototype.ApplyChanges = async function (change) {
    for (const handler of this.changeHandlers) {
        await handler.call(this, change);
    }
}

// Api
ImgPreview.prototype.explorer = function () { return this.element.closest(".explorer").explorer; }
ImgPreview.prototype.imagePreviewModal = function () { return this.element.closest(".explorer").querySelector(".image-preview-modal"); }
ImgPreview.prototype.isImagePreviewModalOpened = function () { return this.element.closest(".explorer").querySelector(".image-preview-modal").style.display == "flex"; }
ImgPreview.prototype.previewImage = function () { return this.element.closest(".explorer").querySelector(".imgPreview .img"); }
ImgPreview.prototype.previewTitle = function () { return this.element.closest(".explorer").querySelector(".imgPreview .toolbar .title"); }
