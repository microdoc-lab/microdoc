Doc.prototype.InitViewEditor = function (options) {
    this.debug('InitViewEditor');

    const explorer = this.explorer();
    const docViewer = this.docViewer();

    // accept Tab in contentEditable
    docViewer.addEventListener("keydown", e => {
        if (e.key !== "Tab" || !e.target.isContentEditable ||
            e.ctrlKey || e.altKey || e.metaKey)
            return;

        e.preventDefault();

        if (!e.shiftKey) {
            document.execCommand("insertText", false, "\t");
            return;
        }

        const selection = window.getSelection();

        if (!selection.isCollapsed || !selection.rangeCount)
            return;

        const range = selection.getRangeAt(0);
        const node = range.startContainer;

        if (node.nodeType !== Node.TEXT_NODE || range.startOffset === 0)
            return;

        const offset = range.startOffset;
        const text = node.textContent;

        if (text[offset - 1] === "\t") {
            range.setStart(node, offset - 1);
            range.deleteContents();
        }
        else if (text.substring(Math.max(0, offset - 2), offset) === "  ") {
            range.setStart(node, offset - 2);
            range.deleteContents();
        }
    });

    docViewer.addEventListener("focusin", e => {
        if (e.target.isContentEditable) {
            if (e.target.cancelSave)
                return;

            explorer.OnDocumentActivated(this, null, "docViewer.focusin");
            explorer.SelectDocument(this.element);
        }
    });

    docViewer.addEventListener("focusout", async e => {
        if (e.target.isContentEditable) {
            const p = e.target;
            const newSection = p.innerText;

            if (newSection == p.dataset.content)
                return;

            if (p.saveTimer)
                clearTimeout(p.saveTimer);
            p.saveTimer = setTimeout(() => this.SaveContentEditable(p), 200);
            p.cancelSave = false;
        }
    });
}

Doc.prototype.behaviors.push(Doc.prototype.InitViewEditor);

Doc.prototype.TurnCodeBlocksContentEditable = function () {
    const domain = this.element.dataset.domain;
    const documentId = this.element.dataset.id;

    if (!isInRole("w", domain, documentId))
        return;

    const docViewer = this.docViewer();
    docViewer.querySelectorAll("section content p.code").forEach(p => {
        p.contentEditable = "plaintext-only";
        const content = p.closest(".doc").dataset.content;
        const linestart = Number(p.getAttribute("linestart"));
        const lineend = Number(p.getAttribute("lineend"));
        const paragraph = DocParser.GetDocumentPart(content, linestart, lineend);
        p.dataset.content = paragraph.startsWith("/code:") ? paragraph.slice("/code:".length).trimStart() : paragraph;
    });
}

Doc.prototype.SaveContentEditable = async function (p) {
    // cancel Save on external signal
    p.saveTimer = null;
    if (p.cancelSave)
        return;

    const newSection = p.innerText;

    if (newSection == p.dataset.content)
        return;

    const linestart = Number(p.getAttribute("linestart"));
    const lineend = Number(p.getAttribute("lineend"));

    // obtain document context
    const domain = this.element.dataset.domain;
    const documentId = this.element.dataset.id;
    const version = this.element.dataset.version;
    var content = this.element.dataset.content;

    this.log(`UpdateEditableSection domain: ${domain}, documentId: ${documentId}, version: ${version}, linestart: ${linestart}, lineend: ${lineend}`);

    // replace document section
    const prefix = p.closest("section.code") ? "" : "/code: ";
    content = DocParser.ReplaceDocumentPart(content, linestart, lineend, prefix + newSection);

    var docPath = DocParser.DocPath(documentId);

    // save document on server
    const response = await this.service.SaveDocument(domain, documentId, version, content);
    if (!response.ok) {
        this.error(format(Loc.Document_SaveFailed, docPath), await response.text());
        return;
    }

    // PublishChanges
    var data = await response.json();
    // mark change contentEditable
    data.changes.forEach(change => change.contentEditable = true);
    await window.domain.PublishChanges(data.changes);

    // update documentElement
    p.dataset.content = newSection;
}