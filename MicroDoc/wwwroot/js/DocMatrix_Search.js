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
        this.HighlightSearchText(`.docmatrix#${this.id} tr[data-tag] ${predicate}`, searchText, ranges)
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
    sheet.insertRule(`.docmatrix#${this.id} tr[data-tag] { display: none; }`, sheet.cssRules.length);
    // Show matched rows
    sheet.insertRule(`.docmatrix#${this.id} tr[data-tag]${predicates.map(p => `:has(${p})`).join("")} { display: table-row; }`, sheet.cssRules.length);

    // Smooth all documents
    sheet.insertRule(`.docmatrix#${this.id} tr[data-tag] doc { opacity: 0.5; }`, sheet.cssRules.length);
    // Highlight matched docs
    for (const p of predicates)
        sheet.insertRule(`.docmatrix#${this.id} tr[data-tag] ${p} { opacity: 1; }`, sheet.cssRules.length);

    // Smooth all headings
    sheet.insertRule(`.docmatrix#${this.id} tr[data-tag] doc :is(h1,h2,h3) { opacity: 0.5; }`, sheet.cssRules.length);
    sheet.insertRule(`.docmatrix#${this.id} tr[data-tag] doc section.has-match :is(h1,h2,h3) { opacity: 1; }`, sheet.cssRules.length);

    // Register the Highlight object with the CSS identifier
    if (ranges.length > 0) {
        const searchHighlight = new Highlight(...ranges);
        CSS.highlights.set('doc-matrix-search-results', searchHighlight);
    }
}

DocMatrix.prototype.HighlightSearchText = function (predicate, searchText, ranges) {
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