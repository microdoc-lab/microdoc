// HandleTagChanges
Explorer.prototype.HandleTagChanges = async function (change) {
    var selectedTag = this.selectedTag;

    switch (change.op) {
        case "RenameTag":
        case "MoveTag":
            const tag = change.selectedTag;
            const newTag = change.newTag;

            // update overlay documents
            this.element.querySelectorAll(".overlay .doc")
                .filter(docElement => docElement.doc.documentId.startsWith(tag + "/"))
                .forEach(docElement => {
                    docElement.doc.documentId = docElement.doc.documentId.replace(tag, newTag);
                    docElement.dataset.id = docElement.dataset.id.replace(tag, newTag);
                    docElement.dataset.tagpath = DocParser.DocTagPath(docElement.dataset.id);
                });

            // update cookie state
            this.cookieState.documents
                .filter(d => d.id.startsWith(tag + "/"))
                .forEach(d => d.id = d.id.replace(tag, newTag));

            this.cookieState.activationHistory = this.cookieState.activationHistory.map(id =>
                id.startsWith(tag + "/")
                    ? id.replace(tag, newTag)
                    : id
            );

            break;
    }
}

Explorer.prototype.changeHandlers.push(Explorer.prototype.HandleTagChanges);