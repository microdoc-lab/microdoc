TagTree.prototype.InitSearch = function (options) {
    this.debug('InitSearch');

    this.searchStyle = this.element.querySelector(".search-style");
    this.searchInput = this.element.querySelector(".search");

    // Default event handler
    options.OnSearchChanged ??= function (value) {
        this.log(`OnSearchChanged '${value}'`);
    };

    this.OnSearchChanged = options.OnSearchChanged;

    this.searchInput.addEventListener("focus", () => this.searchInput.select());
    this.searchInput.addEventListener("click", e => e.stopPropagation());
    this.searchInput.addEventListener("input", () => this.Search());

    // handle Esc key to clear search
    this.searchInput.addEventListener("keydown", e => {
        if (e.key == "Escape") {
            var initialValue = this.searchInput.value;
            this.searchInput.value = "";
            this.Search();

            if (!initialValue) {
                this.searchInput.blur();

                // activate recent document
                this.explorer().ActivateRecentDocument();
            }

            e.stopPropagation();
        }
    });
}

TagTree.prototype.behaviors.push(TagTree.prototype.InitSearch);

TagTree.prototype.Search = function (text) {
    if (text)
        this.searchInput.value = text;

    const sheet = this.searchStyle.sheet;

    // Delete all existing rules
    while (sheet.cssRules.length > 0)
        sheet.deleteRule(0);

    // Clear previous highlights
    CSS.highlights.delete('tag-tree-search-results');

    var searchText = this.searchInput.value.trim();

    this.OnSearchChanged(searchText);

    if (!searchText)
        return;

    // Hide all tags
    sheet.insertRule(`.tag-tree#${this.id} .tag { display: none; }`, sheet.cssRules.length);
    // Show matched tags
    sheet.insertRule(`.tag-tree#${this.id} .tag[data-tag*=${JSON.stringify(searchText)} i] { display: list-item; }`, sheet.cssRules.length);
    sheet.insertRule(`.tag-tree#${this.id} .tag:has(.tag[data-tag*=${JSON.stringify(searchText)} i]) { display: list-item; }`, sheet.cssRules.length);

    // Smooth all titles
    sheet.insertRule(`.tag-tree#${this.id} .tag .title { opacity: 0.5; }`, sheet.cssRules.length);
    // Highlight matched titles
    sheet.insertRule(`.tag-tree#${this.id} .tag[data-tag*=${JSON.stringify(searchText)} i] > details > .title-bar > .title { opacity: 1; }`, sheet.cssRules.length);

    const ranges = [];
    this.HighlightSearchText(`.tag-tree#${this.id} .tag > details > .title-bar > .title`, searchText, ranges);

    // Register the Highlight object with the CSS identifier
    if (ranges.length > 0) {
        const searchHighlight = new Highlight(...ranges);
        CSS.highlights.set('tag-tree-search-results', searchHighlight);
    }
}

TagTree.prototype.HighlightSearchText = function (predicate, searchText, ranges) {
    const tagTitles = this.element.querySelectorAll(predicate);
    tagTitles.forEach(title => {
        this.HighlightSearchTextInTagNode(title, searchText, ranges);
    });
}

TagTree.prototype.HighlightSearchTextInTagNode = function (title, searchText, ranges) {
    const query = searchText.trim().toLowerCase();
    const treeWalker = document.createTreeWalker(title, NodeFilter.SHOW_TEXT);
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
        }
    }
}