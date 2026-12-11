DocMatrix.prototype.InitScrolling = function (options) {
    this.debug('InitScrolling');

    this.scrollPosition = 0;
    this.disableRowScrolling = false;
}

DocMatrix.prototype.behaviors.push(DocMatrix.prototype.InitScrolling);

// Api
DocMatrix.prototype.ScrollToTop = function () {
    this.ScrollTo(0);
}

DocMatrix.prototype.ScrollTo = function (position) {
    const explorer = this.explorer();
    const docPanel = explorer.docPanel();
    const grid = this.grid();
    const header = this.gridHeader();
    const overlayPreview = explorer.overlayPreview();

    const maxScroll = grid.offsetHeight - docPanel.offsetHeight / 2;

    this.scrollPosition = Math.max(0, Math.min(maxScroll, position));

    grid.style.transform = `translateY(${-this.scrollPosition}px)`;

    // remove section preview on scrolling
    overlayPreview.replaceChildren();

    header.querySelectorAll("th").forEach(th => th.style.transform = `translateY(${this.scrollPosition}px)`);
}

DocMatrix.prototype.ScrollToSelectedRow = function (tagId) {
    if (tagId != null)
        this.selectedTag = tagId;

    const grid = this.grid();
    const header = this.gridHeader();
    const row = this.tagRow(this.selectedTag);

    grid.querySelectorAll("tr").forEach(tr => tr.classList.remove("selected"));

    if (!row) return;

    row.classList.add("selected");

    if (!this.disableRowScrolling) {
        const rowTop = row.offsetTop - header.offsetHeight - 100;
        this.ScrollTo(rowTop);
    }
}