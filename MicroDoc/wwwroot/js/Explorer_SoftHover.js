Explorer.prototype.InitSoftHover = function (options) {
    this.debug('InitSoftHover');

    const overlayPreview = this.overlayPreview();
    const element = this.element;

    enableSoftHover("tree",
        `#${this.id} .tree-panel .tag-tree .domain .title`, `#${this.id} .tree-panel .tag-tree`, 700, 500);

    let sectionPreview = null;
    enableSoftHover("grid",
        `#${this.id} .docmatrix .grid tr:nth-child(1)`, `#${this.id} .docmatrix .grid`, 700, 500,
        null,
        null,
        element => sectionPreview != null && sectionPreview.matches(':hover')   // don't unhover if section preview shown
    );

    enableSoftHover("grid cell",
        `#${this.id} .docmatrix .grid td`, null, 300, 600,
        null,
        null,
        element => sectionPreview != null && sectionPreview.matches(':hover')   // don't unhover if section preview shown
    );

    enableSoftHover("doc section",
        `#${this.id} .docmatrix .grid td:not(.misc) doc section`, null, 600, 600,
        element => showSectionPreview(element),                                 // on hover - clone section into overlayPreview layer
        element => clearSectionPreview(),                                       // on unhover - remove section preview
        element => sectionPreview != null && sectionPreview.matches(':hover')   // don't unhover if section preview shown
    );

    enableSoftHover("preview doc",
        `#${this.id} .overlay-preview.doc section`, null, 0, 600,
        null,
        element => {
            const section = element.original;
            const cell = section.closest("td");
            const grid = cell.closest(".grid");

            // remove .hover from grid if not hovered
            if (!grid.matches(':hover'))
                grid.classList.remove("hover");

            // remove .hover from cell if not hovered
            if (!cell.matches(':hover'))
                cell.classList.remove("hover");

            // remove .hover from section if not hovered
            if (!section.matches(':hover'))
                section.classList.remove("hover");

            if (!section.matches(':hover')) {
                // remove section preview if section not hovered
                clearSectionPreview();
                return false;
            }

            // preserve .hover on original element if section hovered
            return true;
        }
    );

    enableSoftHover("imgw",
        `#${this.id} .overlay-preview.doc gallery imgw, ` +
        // `#${this.id} .docmatrix .grid td:not(.misc) doc gallery imgw, ` +
        `#${this.id} .overlay .doc gallery imgw.selected, ` +
        `#${this.id} .modal doc gallery imgw.selected`, null, 700, 500
    );

    function showSectionPreview(element) {
        if (sectionPreview && sectionPreview.original == element)
            return;

        clearSectionPreview();
        // Capture original position and dimensions
        const rect = element.getBoundingClientRect();
        const containerRect = overlayPreview.getBoundingClientRect();

        // Clone element
        const clone = element.cloneNode(true);

        // Position relative to destination container
        clone.style.position = 'absolute';
        clone.style.top = `${rect.top - containerRect.top + overlayPreview.scrollTop}px`;
        clone.style.left = `${rect.left - containerRect.left + overlayPreview.scrollLeft}px`;
        clone.style.width = `${rect.width}px`;
        clone.style.height = `${rect.height}px`;

        // Store reference to the original element
        clone.original = element;

        overlayPreview.appendChild(clone);

        sectionPreview = clone;
    }

    function clearSectionPreview() {
        overlayPreview.replaceChildren();
        sectionPreview = null;
    }

    function clearGridCellHover() {
        element.querySelectorAll(".docmatrix .grid td").forEach(td => td.classList.remove("hover"));
    }
}

Explorer.prototype.behaviors.push(Explorer.prototype.InitSoftHover);

Explorer.prototype.TryCloseSoftHover = function (event) {
    const docMatrix = this.docMatrix();

    // skip if modal window opened
    if (docMatrix.isModalOpened()) {
        // try close Image preview
        const imageWrapper = docMatrix.modal().querySelector("gallery imgw.selected.hover");
        if (imageWrapper) {
            // notify SoftHover to collapse image preview
            pointeroutRaise(imageWrapper);

            event.stopImmediatePropagation();
            return true;
        }

        return true;
    }

    // try close Grid
    const grid = this.element.querySelector(".grid.hover");
    if (grid) {
        // notify SoftHover to collapse grid preview
        pointeroutRaise(grid);
        return true;
    }

    // try close Tree
    const tree = this.element.querySelector(".tag-tree.hover");
    if (tree) {
        // notify SoftHover to collapse tree preview
        pointeroutRaise(tree);

        return true;
    }

    var docElement = this.GetSelectedDocumentViewer();
    if (docElement != null) {
        // try close Image preview
        const imageWrapper = docElement.querySelector("gallery imgw.selected.hover");
        if (imageWrapper) {
            // notify SoftHover to collapse image preview
            pointeroutRaise(imageWrapper);

            event.stopImmediatePropagation();
            return true;
        }
    }

    return false;
}

Explorer.prototype.GetSelectedDocumentViewer = function () {
    // current document viewer can be determined by having selection in it
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed)
        return null;

    // locate and check viewer
    const viewer = selection.anchorNode.closest(".viewer");
    if (!viewer)
        return null;

    // locate and check doc
    const docElement = viewer.closest(".doc");
    if (!docElement)
        return null;

    return docElement;
}