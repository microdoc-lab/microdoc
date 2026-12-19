Doc.prototype.InitPlantUml = function (options) {
    this.debug('InitPlantUml');

    var docElement = this.element;
    var docViewer = this.docViewer();
    var txtEditor = this.txtEditor();
    var service = this.service;

    // paste puml file from clipboard
    txtEditor.addEventListener("paste", async function (e) {

        // obtain document context
        var domain = docElement.dataset.domain;
        var documentId = docElement.dataset.id;

        const files = e.clipboardData.files;

        if (files.length === 0)
            return;

        for (const file of files) {
            if (!file.name.toLowerCase().endsWith(".puml"))
                continue;
            
            e.preventDefault();

            const image = file;

            var imageName = DocParser.DocName(image.name);
            var imageType = DocParser.DocType(image.name);

            // prompt image name
            imageName = prompt(Loc.DocMatrix_NewImagePrompt, imageName);

            if (imageName == null)
                return;

            if (!imageName.trim())
                return;

            if (!DocParser.IsValidImageName(imageName)) {
                alert(Loc.DocMatrix_InvalidImageName);
                return;
            }

            imageName = imageName + imageType;

            var docPath = DocParser.DocPath(documentId);

            docElement.doc.log(`UploadDiagram domain: ${domain}, documentId: ${documentId}, imageName: ${imageName}`);

            // upload image on server
            const response = await service.UploadImage(domain, documentId, imageName, image);
            if (!response.ok) {
                docElement.doc.error(format(Loc.Document_UploadImageFailed, docPath), await response.text());
                return;
            }

            // insert image tag into document editor
            InsertDiagram(txtEditor, imageName);
        }
    });

    function InsertDiagram(editor, diagramPath) {
        const diagramMarkup = "/image:" + diagramPath;

        const start = editor.selectionStart;
        const end = editor.selectionEnd;
        const text = editor.value;

        const before = text.slice(0, start);
        const after = text.slice(end);

        let prefix = "";
        let suffix = "";

        // Diagram must start on a new line.
        if (before.length > 0 && !before.endsWith("\n"))
            prefix = "\n";

        // Diagram must end on a new line.
        if (after.length > 0 && !after.startsWith("\n"))
            suffix = "\n";

        editor.setRangeText(
            prefix + diagramMarkup + suffix,
            start,
            end,
            "end"
        );
    }
}

Doc.prototype.behaviors.push(Doc.prototype.InitPlantUml);
