// HandleDocChanges
Explorer.prototype.HandleDocChanges = async function (change) {

    switch (change.op) {

        case "SaveDocument":
            var docElement = this.docElement(change.domain, change.documentId);

            if (docElement) {
                const docViewer = docElement.doc.docViewer();
                const txtEditor = docElement.doc.txtEditor();
                const mode = docElement.getAttribute("mode");
                const isFocusedEditor = txtEditor == document.activeElement;

                const headingIndexView = GetSelectedHeadingIndex(docViewer);
                const headingIndexEdit = GetHeadingIndexAtCursor(txtEditor);

                const domain = change.domain;
                const docPath = DocParser.DocPath(change.documentId);

                if (change.external) {
                    docElement.dataset.version = change.version;
                    docElement.dataset.content = change.content;
                    docViewer.innerHTML = change.html;

                    if (mode == "edit") {   // external edit
                        if (confirm(format(Loc.Document_OverridePrompt, domain, docPath))) {
                            // confirmed - update editor, focus if was focused
                            txtEditor.value = change.content;

                            txtEditor.AdjustHeight(txtEditor);
                            txtEditor.SelectAndScroll(headingIndexEdit, isFocusedEditor);
                        }
                        else {
                            // not confirmed - continue edit own version, can be re-saved
                        }
                    } else {                // external view
                        txtEditor.value = change.content;

                        docViewer.SelectAndScroll(headingIndexView);
                        AdjustImageGalleryPositionAndVisibility(docViewer);
                        docElement.doc.TurnCodeBlocksContentEditable();
                    }
                } else {
                    docElement.dataset.version = change.originalVersion; // allow re-save on same version
                    docElement.dataset.content = change.content;
                    if (!change.contentEditable)
                        docViewer.innerHTML = change.html;
                    txtEditor.value = change.content;

                    if (mode == "edit") {   // local edit (no focus logic - in ToggleMode)
                        txtEditor.AdjustHeight(txtEditor);
                    } else {                // local view (no focus logic - in ToggleMode)
                        if (change.contentEditable)
                            docElement.doc.TurnCodeBlocksContentEditable();
                    }
                }
            }

            break;

        case "DeleteDocument":
            var docElement = this.docElement(change.domain, change.documentId);

            const domain = change.domain;
            const docPath = DocParser.DocPath(change.documentId);

            if (docElement) {
                var mode = docElement.getAttribute("mode");
                if (mode == "edit" && change.external) {
                    if (confirm(format(Loc.Document_DiscardPrompt, domain, docPath)))
                        this.CloseDocument(docElement);     // confirmed delete - close document
                    else {
                        docElement.dataset.version = change.version;
                        docElement.dataset.content = "";    // not confirmed - remain opened, reset content, can be re-saved
                    }
                }
                else
                    this.CloseDocument(docElement);
            }

            break;
    }
}

Explorer.prototype.changeHandlers.push(Explorer.prototype.HandleDocChanges);