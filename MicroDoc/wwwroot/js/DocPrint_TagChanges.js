// HandleTagChanges
DocPrint.prototype.HandleTagChanges = async function (change) {
    switch (change.op) {
        case "SwapTags":
            this.SwapTagsPrint(change.parentTag, change.tagName, change.targetTagName);
            break;

        case "RenameTag":
            this.RenameTagPrint(change.selectedTag, change.newTag);
            break;

        case "MoveTag":
            if (!change.external)
                this.MoveTagPrint(change.selectedTag, change.newTag);

            this.RenameTagPrint(change.selectedTag, change.newTag);
            break;
    }
}

DocPrint.prototype.changeHandlers.push(DocPrint.prototype.HandleTagChanges);

// Api
DocPrint.prototype.SwapTagsPrint = function (parentTag, tagName, targetTagName) {
    const sender = DocParser.DocId(parentTag, tagName);
    const target = DocParser.DocId(parentTag, targetTagName);

    var modal = this.printModal();
    var printArea = this.printArea();

    // get moving documents
    const documents = modal.querySelectorAll(`doc[data-id^="${sender}/"]`);
    if (!documents.length)
        return;

    // get target documents
    const targetDocuments = modal.querySelectorAll(`doc[data-id^="${target}/"]`);
    if (!targetDocuments.length)
        return;

    if (!target)
        return;

    // Reorder DOM
    const parentList = printArea;
    const nodes = Array.from(parentList.children);
    const draggedIndex = nodes.indexOf(documents[0]);
    const targetIndex = nodes.indexOf(targetDocuments[0]);

    if (draggedIndex === -1 || targetIndex === -1) return;

    if (draggedIndex >= targetIndex) {          // Insert before target                    
        documents.forEach(n => parentList.insertBefore(n, targetDocuments[0]));
    } else {
        var lastTargetRow = targetDocuments[targetDocuments.length - 1];
        if (lastTargetRow.nextElementSibling) {    // Insert after target                    
            const lastTargetSibling = lastTargetRow.nextElementSibling;
            documents.forEach(n => parentList.insertBefore(n, lastTargetSibling));
        } else {                                // Insert last                    
            documents.forEach(n => parentList.appendChild(n));
        }
    }

    // number Headings
    this.NumberPrintHeadings();
}

DocPrint.prototype.RenameTagPrint = function (tag, newTag) {
    var modal = this.printModal();

    // get renaming documents
    const documents = modal.querySelectorAll(`doc[data-id^="${tag}/"]`);

    // update print preview documents
    documents.forEach(docElement => {
        docElement.dataset.id = docElement.dataset.id.replace(tag, newTag);
        docElement.dataset.tagpath = DocParser.DocTagPath(docElement.dataset.id);
    });
}

DocPrint.prototype.MoveTagPrint = function (tag, newTag) {
    var modal = this.printModal();
    var printArea = this.printArea();

    // get moving documents
    const documents = modal.querySelectorAll(`doc[data-id^="${tag}/"]`);

    const newParentTag = DocParser.TagParent(newTag);

    // get documents to moving after
    var targetDocuments = newParentTag == ""
        ? modal.querySelectorAll("doc")
        : modal.querySelectorAll(`doc[data-id^="${newParentTag}/"]`);

    if (targetDocuments.length) {
        // remove moving documents from preview
        documents.forEach(docElement => docElement.remove());

        // re-query documents to moving after
        targetDocuments = newParentTag == ""
            ? modal.querySelectorAll("doc")
            : modal.querySelectorAll(`doc[data-id^="${newParentTag}/"]`);

        const parentList = printArea;
        const lastTargetDoc = targetDocuments[targetDocuments.length - 1];

        // move documents in Preview
        if (lastTargetDoc.nextElementSibling) {     // Insert after target                    
            const lastTargetSibling = lastTargetDoc.nextElementSibling;
            documents.forEach(n => parentList.insertBefore(n, lastTargetSibling));
        } else {                                    // Insert last                    
            documents.forEach(n => parentList.appendChild(n));
        }

        // number Headings
        this.NumberPrintHeadings();
    }
}