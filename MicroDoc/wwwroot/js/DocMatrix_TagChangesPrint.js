// HandleTagChangesPrint
DocMatrix.prototype.HandleTagChangesPrint = async function (change) {
    var modal = this.modal();
    var docContainer = this.docContainer();
    var container = this.printContainer();

    switch (change.op) {
        case "RenameTag":
        case "MoveTag":
            const domain = change.domain;
            const tag = change.selectedTag;
            const newTag = change.newTag;

            modal.querySelectorAll(`doc[data-domain="${domain}"][data-id^="${tag}/"]`)
                .forEach(docElement => {
                    docElement.dataset.id = docElement.dataset.id.replace(tag, newTag);
                    docElement.dataset.tagpath = DocParser.DocTagPath(docElement.dataset.id);
                });

            break;
    }
}

DocMatrix.prototype.changeHandlers.push(DocMatrix.prototype.HandleTagChangesPrint);