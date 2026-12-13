DocMatrix.prototype.InitSearch = function (options) {
    this.debug('InitSearch');

    this.searchStyle = this.element.querySelector(".search-style");

    var grid = this.grid();

    // Default event handler
    options.OnSearchChanged ??= function (value) {
        this.log(`OnSearchChanged '${value}'`);
    };

    this.OnSearchChanged = options.OnSearchChanged;

    // search 
    grid.querySelectorAll(".search").forEach(input => {
        input.addEventListener("focus", () => input.select());
        input.addEventListener("input", () => this.Search());

        // handle Esc key to clear search
        input.addEventListener("keydown", e => {
            if (e.key == "Escape") {
                var initialValue = input.value;
                input.value = "";
                this.Search();

                if (!initialValue) {
                    input.blur();

                    // activate recent document
                    this.explorer().ActivateRecentDocument();
                }

                e.stopPropagation();
            }
        });
    });
}

DocMatrix.prototype.behaviors.push(DocMatrix.prototype.InitSearch);

DocMatrix.prototype.ClearSearch = function (searchInput) {
    searchInput.value = "";
    this.Search();
}

DocMatrix.prototype.Search = function (value) {
    var grid = this.grid();

    // init search
    if (value) {
        // reset search
        grid.querySelectorAll(".search").forEach(searchInput => searchInput.value = "");

        // init from data
        for (const data of value) {
            if (data.id == "")
                grid.querySelector("tr:nth-child(1) th:nth-child(1) .search").value = data.search;
            else if (data.id == "misc")
                grid.querySelector("tr:nth-child(1) th.misc .search").value = data.search;
            else
                grid.querySelector(`tr:nth-child(1) th[data-document=${data.id}] .search`).value = data.search;
        }
    }

    const sheet = this.searchStyle.sheet;

    this.explorer().clearSectionPreview();

    // Delete all existing rules
    while (sheet.cssRules.length > 0)
        sheet.deleteRule(0);

    // Clear previous highlights
    CSS.highlights.delete('doc-matrix-search-results');

    this.grid().querySelectorAll("doc section").forEach(section => section.classList.remove("has-match"));

    // query predicates from all columns
    const predicates = [];
    const ranges = [];
    grid.querySelectorAll(".search").forEach(searchInput => {
        var searchText = searchInput.value.trim();
        if (!searchText)
            return;

        const cell = searchInput.closest("th");
        const document = cell.dataset.document;

        var predicate;
        if (cell.cellIndex == 0)                        // first column, search all documents
            predicate = `td doc[data-content*=${JSON.stringify(searchText)} i]`;
        else if (cell.classList.contains("misc"))       // last column MISC
            predicate = `td.misc doc[data-content*=${JSON.stringify(searchText)} i]`;
        else                                            // document column
            predicate = `td[data-document="${document}"] doc[data-content*=${JSON.stringify(searchText)} i]`;

        predicates.push(predicate);
        this.HighlightSearchText(`.docmatrix#${this.id} tr[data-id] ${predicate}`, searchText, ranges)
    });

    // raise OnSearchChanged event
    const strings = this.GetSearchStrings();
    this.OnSearchChanged(strings);

    if (predicates.length == 0) {
        this.ScrollToSelectedRow();
        return;
    }

    this.ScrollToTop();
    
    // Hide all rows
    sheet.insertRule(`.docmatrix#${this.id} tr[data-id] { display: none; }`, sheet.cssRules.length);
    // Show matched rows
    sheet.insertRule(`.docmatrix#${this.id} tr[data-id]${predicates.map(p => `:has(${p})`).join("")} { display: table-row; }`, sheet.cssRules.length);

    // Smooth all documents
    sheet.insertRule(`.docmatrix#${this.id} tr[data-id] doc { opacity: 0.5; }`, sheet.cssRules.length);
    // Highlight matched docs
    for (const p of predicates)
        sheet.insertRule(`.docmatrix#${this.id} tr[data-id] ${p} { opacity: 1; }`, sheet.cssRules.length);

    // Smooth all headings
    sheet.insertRule(`.docmatrix#${this.id} tr[data-id] doc :is(h1,h2,h3) { opacity: 0.5; }`, sheet.cssRules.length);
    sheet.insertRule(`.docmatrix#${this.id} tr[data-id] doc section.has-match :is(h1,h2,h3) { opacity: 1; }`, sheet.cssRules.length);

    // Register the Highlight object with the CSS identifier
    if (ranges.length > 0) {
        const searchHighlight = new Highlight(...ranges);
        CSS.highlights.set('doc-matrix-search-results', searchHighlight);
    }
}

DocMatrix.prototype.HighlightSearchText = function (predicate, searchText, ranges) {
    searchText = searchText.replace(/^\/+|\/+$/g, "");      // replace /TODO/ -> TODO
    searchText = searchText.replace(/^\*+|\*+$/g, "");      // replace *bold* -> bold
    searchText = searchText.replace(/^_+|_+$/g, "");        // replace _underline_ -> underline
    searchText = searchText.replace(/^`+|`+$/g, "");        // replace `code` -> code

    if (!searchText)
        return;

    const docs = this.grid().querySelectorAll(predicate);
    docs.forEach(doc => {
        this.HighlightSearchTextInDocument(doc, searchText, ranges);
    });
}

DocMatrix.prototype.HighlightSearchTextInDocument = function (doc, searchText, ranges) {
    const query = searchText.trim().toLowerCase();
    const treeWalker = document.createTreeWalker(doc, NodeFilter.SHOW_TEXT);
    let node;

    while ((node = treeWalker.nextNode())) {
        const text = node.textContent.toLowerCase();

        let startIndex = 0;

        // 3. Create a Range for every occurrence in the text node
        while ((startIndex = text.indexOf(query, startIndex)) !== -1) {
            const range = new Range();
            range.setStart(node, startIndex);
            range.setEnd(node, startIndex + query.length);
            ranges.push(range);
            startIndex += query.length;

            node.parentElement?.closest('section')?.classList.add('has-match');
        }
    }
}

DocMatrix.prototype.CloneHighlightingRanges = function (source, target) {
    const sourceWalker = document.createTreeWalker(
        source,
        NodeFilter.SHOW_TEXT
    );

    const targetWalker = document.createTreeWalker(
        target,
        NodeFilter.SHOW_TEXT
    );

    const sourceNodes = [];
    const targetNodes = [];

    let node;

    while ((node = sourceWalker.nextNode()))
        sourceNodes.push(node);

    while ((node = targetWalker.nextNode()))
        targetNodes.push(node);

    if (sourceNodes.length !== targetNodes.length)
        return;

    const nodeIndexes = new Map();

    sourceNodes.forEach((node, index) => {
        nodeIndexes.set(node, index);
    });

    const clonedRanges = [];

    for (const [name, highlight] of CSS.highlights) {
        // Avoid copying already-created preview highlights.
        if (name != "doc-matrix-search-results")
            continue;

        for (const range of highlight) {
            if (!source.contains(range.startContainer) ||
                !source.contains(range.endContainer))
                continue;

            const startIndex = nodeIndexes.get(range.startContainer);
            const endIndex = nodeIndexes.get(range.endContainer);

            if (startIndex === undefined || endIndex === undefined)
                continue;

            const clonedRange = new Range();

            clonedRange.setStart(
                targetNodes[startIndex],
                range.startOffset
            );

            clonedRange.setEnd(
                targetNodes[endIndex],
                range.endOffset
            );

            clonedRanges.push(clonedRange);
        }
    }

    if (clonedRanges.length) {

        let highlight = CSS.highlights.get("doc-matrix-search-results");

        if (!highlight) {
            highlight = new Highlight();
            CSS.highlights.set("doc-matrix-search-results", highlight);
        }

        for (const range of clonedRanges) {
            highlight.add(range);
        }
    }
};

DocMatrix.prototype.GetSearchStrings = function () {
    var grid = this.grid();
    var strings = [];

    grid.querySelectorAll(".search").forEach(searchInput => {
        var searchText = searchInput.value.trim();
        if (!searchText)
            return;

        const cell = searchInput.closest("th");
        const document = cell.dataset.document;

        // define cookie data
        if (cell.cellIndex == 0)                        // first column, search all documents
            strings.push({ id: "", search: searchText });
        else if (cell.classList.contains("misc"))       // last column MISC
            strings.push({ id: "misc", search: searchText });
        else                                            // document column
            strings.push({ id: document, search: searchText });
    });

    return strings;
}