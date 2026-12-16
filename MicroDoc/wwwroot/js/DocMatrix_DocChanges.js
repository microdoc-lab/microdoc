// HandleDocChanges
DocMatrix.prototype.HandleDocChanges = async function (change) {

    switch (change.op) {

        case "SaveDocument":
            var docInCell = this.docInCell(change.domain, change.documentId);

            if (docInCell)
                this.UpdateDocumentInCell(docInCell, change);
            else
                this.CreateDocumentInCellMisc(change);

            break;

        case "DeleteDocument":
            var docInCell = this.docInCell(change.domain, change.documentId);

            if (docInCell)
                this.DeleteDocumentInCell(docInCell, change);

            break;
    }
}

DocMatrix.prototype.changeHandlers.push(DocMatrix.prototype.HandleDocChanges);

DocMatrix.prototype.CreateDocumentInCellMisc = function (doc) {
    var tag = DocParser.TagParent(doc.documentId);
    var row = this.tagRow(tag);
    if (!row)
        return;

    var docCell = row.querySelector("td.misc");
    if (!docCell)
        return;

    var docInCell = document.createElement("doc");
    docInCell.classList.add("doc");
    docInCell.dataset.domain = doc.domain;
    docInCell.dataset.tagpath = DocParser.DocTagPath(doc.documentId);
    docInCell.dataset.id = doc.documentId;
    docInCell.dataset.version = doc.version;
    docInCell.dataset.document = DocParser.DocName(doc.documentId);
    docInCell.dataset.name = docInCell.dataset.document + ".txt";

    docInCell.dataset.content = doc.content;
    docInCell.innerHTML = doc.html;

    docCell.querySelector("clip").appendChild(docInCell);
}

DocMatrix.prototype.UpdateDocumentInCell = function (docInCell, doc) {
    docInCell.dataset.version = doc.version;
    docInCell.dataset.content = doc.content;
    docInCell.innerHTML = doc.html;
}

DocMatrix.prototype.DeleteDocumentInCell = function(docInCell, doc) {
    // remove document from MISC column
    if (docInCell.closest("td").classList.contains("misc")) {
        docInCell.remove();
    }
    else {
        // clear single-document cell
        docInCell.dataset.version = doc.version;
        docInCell.dataset.content = "";
        docInCell.innerHTML = "";
    }
}