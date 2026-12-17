Explorer.prototype.InitSoftHover = function (options) {
    this.debug('InitSoftHover');

    const overlayPreview = this.overlayPreview();
    const explorer = this;
    const docMatrix = this.docMatrix();
    const element = this.element;

    enableSoftHover("tree", this.element,
        ".tree-panel .tag-tree .domain .title", ".tree-panel .tag-tree", 700, 500);

    let sectionPreview = null;
    enableSoftHover("grid", this.element,
        ".docmatrix .grid tr:nth-child(1)", ".docmatrix .grid", 700, 500,
        /* overCallback */ null,
        /* outCallback */ null,
        /* testOverCallback */ null,
        /* testOutCallback */ element => sectionPreview != null && sectionPreview.matches(':hover')     // don't unhover if section preview shown and hovered
    );

    enableSoftHover("grid cell", this.element,
        ".docmatrix .grid td", null, 300, 600,
        /* overCallback */ element => {
            if (sectionPreview != null && sectionPreview.matches(':hover'))
                return true;                                                                            // don't hover grid cell if section preview shown and hovered

            clearAllGridCellHover();                                                                    // on hover - remove .hover from all other grid cells
        },
        /* outCallback */ null,
        /* testOverCallback */ null,
        /* testOutCallback */ element => sectionPreview != null && sectionPreview.matches(':hover')     // don't unhover if section preview shown and hovered
    );

    enableSoftHover("doc section", this.element,
        ".docmatrix .grid td:not(.misc) doc section", null, 600, 600,
        /* overCallback */ element => {
            if (sectionPreview != null && sectionPreview.matches(':hover'))
                return true;                                                                            // don't hover doc section if section preview shown and hovered

            clearAllGridDocSectionHover();                                                              // on hover - remove .hover from all other doc sections
            showSectionPreview(element);                                                                // on hover - clone section into overlayPreview layer
        },
        /* outCallback */ element => clearSectionPreview(),                                             // on unhover - remove section preview
        /* testOverCallback */ (element, target) => !["H1", "H2", "H3"].includes(target.tagName),
        /* testOutCallback */ element => sectionPreview != null && sectionPreview.matches(':hover')     // don't unhover if section preview shown and hovered
    );

    enableSoftHover("preview doc", this.element,
        ".overlay-preview.doc section", null, 0, 600,
        /* overCallback */ null,
        /* outCallback */ (element, target) => {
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

            // preserve .hover on Section Preview if section hovered and mouse over Heading
            if (section.matches(':hover') && ["H1", "H2", "H3"].includes(target.tagName))
                return true;

            // otherwise - remove section preview (if section not hovered, or mouse not over Heading)
            clearSectionPreview();
            return false;
        }
    );

    enableSoftHover("imgw", this.element,
        ".overlay-preview.doc gallery imgw, " +
        // `.docmatrix .grid td:not(.misc) doc gallery imgw, ` +
        ".overlay .doc gallery imgw.selected, " +
        ".print-modal doc gallery imgw.selected", null, 700, 500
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

        docMatrix.CloneHighlightingRanges(element, clone);

        // capture mousedown coordinates to distinguish mouse selection from click
        let mouseDownX = 0;
        let mouseDownY = 0;

        clone.addEventListener("mousedown", event => {
            mouseDownX = event.clientX;
            mouseDownY = event.clientY;
        });

        // open document links by click in preview
        clone.addEventListener("click", async event => {
            const dx = event.clientX - mouseDownX;
            const dy = event.clientY - mouseDownY;
            const distance = Math.sqrt(dx * dx + dy * dy);
            // treat as selection/drag, not a click
            if (distance > 5)
                return;

            if (await explorer.HandleDocumentClick(event))
                return;
        });

        sectionPreview = clone;
    }

    function clearSectionPreview() {
        overlayPreview.replaceChildren();
        sectionPreview = null;
    }

    this.clearSectionPreview = clearSectionPreview;

    function clearAllGridCellHover() {
        element.querySelectorAll(".docmatrix .grid td").forEach(td => td.classList.remove("hover"));
    }

    function clearAllGridDocSectionHover() {
        element.querySelectorAll(".docmatrix .grid td:not(.misc) doc section").forEach(section => section.classList.remove("hover"));
    }
}

Explorer.prototype.behaviors.push(Explorer.prototype.InitSoftHover);

Explorer.prototype.TryCloseSoftHover = function (event) {
    const docPrint = this.docPrint();

    // skip if modal window opened
    if (docPrint.isPrintModalOpened()) {
        // try close Image preview
        const imageWrapper = docPrint.element.querySelector("gallery imgw.selected.hover");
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