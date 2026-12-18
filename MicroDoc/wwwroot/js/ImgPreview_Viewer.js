ImgPreview.prototype.InitViewer = function (options) {
    this.debug('InitViewer');

    

}

ImgPreview.prototype.behaviors.push(ImgPreview.prototype.InitViewer);

ImgPreview.prototype.OpenImagePreview = function (imagePath, imageId, imageSrc) {
    if (this.isImagePreviewModalOpened())
        return;

    const domain = this.domain;

    this.log(`OpenImagePreview domain: ${domain}, imagePath: ${imagePath}`);

    const modal = this.imagePreviewModal();
    const previewImage = this.previewImage();
    const previewTitle = this.previewTitle();

    // update title
    previewTitle.textContent = imagePath;

    // update image src
    previewImage.src = imageSrc;

    // show container
    modal.style.display = "flex";

    this.explorer().OnImagePreviewDialogOpened(imagePath, imageId);
}

ImgPreview.prototype.TryCloseImagePreview = function (e) {
    if (!this.isImagePreviewModalOpened())
        return false;

    e.preventDefault();
    e.stopImmediatePropagation();

    this.ClosePreview();

    return true;
}

ImgPreview.prototype.ClosePreview = function () {
    this.log("ClosePreview");

    if (!this.isImagePreviewModalOpened())
        return;

    var modal = this.imagePreviewModal();
    const previewImage = this.previewImage();

    previewImage.src = "";
    modal.style.display = "none";

    // activate recent document
    this.explorer().ActivateRecentDocument();
}