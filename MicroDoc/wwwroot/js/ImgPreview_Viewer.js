ImgPreview.prototype.InitViewer = function (options) {
    this.debug('InitViewer');

    

}

ImgPreview.prototype.behaviors.push(ImgPreview.prototype.InitViewer);

ImgPreview.prototype.OpenImagePreview = function (imgw) {
    if (this.isImagePreviewModalOpened())
        return;

    const img = imgw.querySelector("img");

    const domain = this.domain;
    const imagePath = imgw.dataset.imagepath;
    const imageId = imgw.dataset.imageid;
    const imageSrc = img.src;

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

    this.imgw = imgw;
}

ImgPreview.prototype.TryCloseImagePreview = function (e) {
    if (!this.isImagePreviewModalOpened())
        return false;

    e.preventDefault();
    e.stopImmediatePropagation();

    this.ClosePreview();

    return true;
}

ImgPreview.prototype.ClosePreview = async function () {
    this.log("ClosePreview");

    if (!this.isImagePreviewModalOpened())
        return;

    var modal = this.imagePreviewModal();
    const previewImage = this.previewImage();

    previewImage.src = "";
    modal.style.display = "none";

    // activate recent document
    await this.explorer().ActivateRecentDocument();

    // restore selection on image wrapper
    const imgw = this.imgw;

    this.explorer().HandleDocumentClick({ target: imgw }, true);
    // unhover image
    imgw.cancelHover = true;
    pointeroutRaise(imgw);

    this.imgw = null;
}