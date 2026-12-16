Doc.prototype.InitChanges = function (options) {
    this.debug('InitChanges');

    const docViewer = this.docViewer();

    const documentId = this.element.dataset.id;

    // Localize Document History
    const docType = DocParser.DocType(documentId);
    if (docType == ".changes") {
        LocalizeElement(docViewer);

        // capture mousedown coordinates to distinguish mouse selection from click
        let mouseDownX = 0;
        let mouseDownY = 0;

        const grid = docViewer.querySelector(".table");

        grid.addEventListener("mousedown", event => {
            mouseDownX = event.clientX;
            mouseDownY = event.clientY;
        });

        grid.addEventListener("click", e => {
            const dx = event.clientX - mouseDownX;
            const dy = event.clientY - mouseDownY;
            const distance = Math.sqrt(dx * dx + dy * dy);
            // treat as selection/drag, not a click
            if (distance > 5)
                return;

            if (e.target.closest("a"))
                return;

            const row = e.target.closest("tr");

            if (!row || !e.currentTarget.contains(row) || row.rowIndex === 0)
                return;

            row.classList.toggle("selected");

            e.stopPropagation();
        });
    }
}

Doc.prototype.behaviors.push(Doc.prototype.InitChanges);

// Api
Doc.prototype.CreateDocCompareTicket = async function () {
    // obtain document context
    const domain = this.element.dataset.domain;
    const documentId = this.element.dataset.id;

    const txtEditor = this.txtEditor();
    const oldContent = this.element.dataset.content;
    const newContent = txtEditor.value;

    const docPath = DocParser.DocPath(documentId);

    const response = await this.service.CreateDocCompareTicket(domain, documentId, oldContent, newContent);
    if (!response.ok) {
        this.error(format(Loc.Document_DiffFailed, docPath), await response.text());
        return;
    }

    var data = await response.json();
    const ticket = data.ticket;

    // call microdoc-compare
    const url = `microdoc-compare://compare?serverUrl=${encodeURIComponent(window.location.origin)}&domain=${domain}&ticket=${encodeURIComponent(ticket)}`;
    this.log(url);

    const iframe = document.createElement("iframe");

    iframe.style.display = "none";
    iframe.src = url;

    document.body.appendChild(iframe);

    setTimeout(() => iframe.remove(), 1000);
}

Doc.prototype.CreateDocCompareTicketVersions = async function () {
    // obtain document context
    const domain = this.element.dataset.domain;
    const documentId = DocParser.DocIdWithoutExtension(this.element.dataset.id);

    const docViewer = this.docViewer();
    const grid = docViewer.querySelector(".table");

    const firstSelected = grid.querySelector("tbody tr.selected");

    const selectedRows = grid.querySelectorAll("tbody tr.selected");
    const lastSelected = selectedRows[selectedRows.length - 1] ?? null;

    if (!firstSelected || firstSelected == lastSelected)
        return;
        
    const version1 = lastSelected.cells[0].textContent.trim();
    const version2 = firstSelected.cells[0].textContent.trim();

    const docPath = DocParser.DocPath(documentId);

    const response = await this.service.CreateDocCompareTicketVersions(domain, documentId, version1, version2);
    if (!response.ok) {
        this.error(format(Loc.Document_DiffFailed, docPath), await response.text());
        return;
    }

    var data = await response.json();
    const ticket = data.ticket;

    // call microdoc-compare
    const url = `microdoc-compare://compare?serverUrl=${encodeURIComponent(window.location.origin)}&domain=${domain}&ticket=${encodeURIComponent(ticket)}`;
    this.log(url);

    const iframe = document.createElement("iframe");

    iframe.style.display = "none";
    iframe.src = url;

    document.body.appendChild(iframe);

    setTimeout(() => iframe.remove(), 1000);
}

// Service methods
DocService.prototype.DownloadDocCompareTicket = function (domain, ticket) {
    return apiFetch(`/Home/DownloadDocCompareTicket?domain=${domain}&ticket=${ticket}`);
}

DocService.prototype.CreateDocCompareTicket = function(domain, documentId, oldContent, newContent) {
    return apiFetch("/Home/CreateDocCompareTicket", {
        method: "POST",
        body: new URLSearchParams({
            domain: domain,
            documentId: documentId,
            oldContent: oldContent,
            newContent: newContent
        })
    });
}

DocService.prototype.CreateDocCompareTicketVersions = function (domain, documentId, version1, version2) {
    return apiFetch("/Home/CreateDocCompareTicketVersions", {
        method: "POST",
        body: new URLSearchParams({
            domain: domain,
            documentId: documentId,
            version1: version1,
            version2: version2
        })
    });
}