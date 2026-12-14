Doc.prototype.SaveDocument = async function () {
    const docElement = this.element;
    const txtEditor = this.txtEditor();

    // obtain document context
    const domain = docElement.dataset.domain;
    const documentId = docElement.dataset.id;
    const version = docElement.dataset.version;
    const content = txtEditor.value;

    const docPath = DocParser.DocPath(documentId);

    this.log(`SaveDocument domain: ${domain}, documentId: ${documentId}, version: ${version}`);

    // save document
    const response = await this.service.SaveDocument(domain, documentId, version, content);
    if (!response.ok) {
        this.error(format(Loc.Document_SaveFailed, docPath), await response.text());
        return;
    }

    // PublishChanges
    var data = await response.json();
    await window.domain.PublishChanges(data.changes);
}

Doc.prototype.DeleteDocument = async function () {
    const docElement = this.element;

    // obtain document context
    const domain = docElement.dataset.domain;
    const documentId = docElement.dataset.id;
    const version = docElement.dataset.version;

    const docPath = DocParser.DocPath(documentId);

    this.log(`DeleteDocument domain: ${domain}, documentId: ${documentId}, version: ${version}`);

    // save document
    const response = await this.service.DeleteDocument(domain, documentId, version);
    if (!response.ok) {
        this.error(format(Loc.Document_DeleteFailed, docPath), await response.text());
        return;
    }

    // PublishChanges
    var data = await response.json();
    await window.domain.PublishChanges(data.changes);
}