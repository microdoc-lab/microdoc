Explorer.prototype.InitResize = function (options) {
    this.debug('InitResize');

    const container = this.element;
    const left = this.element.querySelector(".tree-panel");
    const splitter = this.element.querySelector(".splitter");

    let dragging = false;

    splitter.addEventListener("pointerdown", e => {
        window.dragging = true;
        dragging = true;
        document.body.style.cursor = "col-resize";
        document.body.style.userSelect = "none";
        splitter.setPointerCapture(e.pointerId);
    });

    splitter.addEventListener("pointermove", e => {
        if (!dragging)
            return;

        const rect = container.getBoundingClientRect();
        const width = e.clientX - rect.left;

        left.style.width = `${width}px`;
    });

    splitter.addEventListener("pointerup", () => {
        if (!dragging)
            return;

        window.dragging = false;
        dragging = false;
        document.body.style.cursor = "";
        document.body.style.userSelect = "";
    });

    splitter.addEventListener("pointercancel", e => {
        if (!dragging)
            return;

        window.dragging = false;
        dragging = false;
        document.body.style.cursor = "";
        document.body.style.userSelect = "";
    });

    // Grid scrolling
    const docPanel = this.docPanel();
    const docMatrix = this.docMatrix();

    docPanel.addEventListener('wheel', e => {
        e.preventDefault();
        docMatrix.ScrollTo(docMatrix.scrollPosition + e.deltaY);
    }, { passive: false });
}

Explorer.prototype.behaviors.push(Explorer.prototype.InitResize);