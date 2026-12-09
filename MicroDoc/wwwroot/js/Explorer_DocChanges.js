// HandleDocChanges
Explorer.prototype.HandleDocChanges = async function (change) {

    switch (change.op) {

        case "SaveDocument":
            var docElement = this.docMatrix().docElement(change.domain, change.documentId);

            if (docElement) {
                var docViewer = docElement.doc.docViewer();
                var txtEditor = docElement.doc.txtEditor();
                var mode = docElement.getAttribute("mode");
                var isFocusedEditor = txtEditor == document.activeElement;

                const headingIndexView = GetSelectedHeadingIndex(docViewer);
                const headingIndexEdit = GetHeadingIndexAtCursor(txtEditor);

                const domain = change.domain;
                const docPath = DocParser.DocPath(change.documentId);

                if (change.external) {
                    if (mode == "edit") {                                       // external edit
                        if (confirm(format(Loc.Document_OverridePrompt, domain, docPath))) {
                            docElement.dataset.content = change.content;        // confirmed - update document in editor, focus if was focused
                            docViewer.innerHTML = change.html;
                            txtEditor.value = change.content;

                            txtEditor.AdjustHeight(txtEditor);
                            txtEditor.SelectAndScroll(headingIndexEdit, isFocusedEditor);
                        }
                        else {
                            docElement.dataset.content = change.content;        // not confirmed - update content
                            docViewer.innerHTML = change.html;
                        }
                    } else {                // external view
                        docElement.dataset.content = change.content;            // update viewer
                        docViewer.innerHTML = change.html;
                        txtEditor.value = change.content;

                        docViewer.SelectAndScroll(headingIndexView);
                        AdjustImageGalleryPositionAndVisibility(docViewer);
                        docElement.doc.TurnCodeBlocksContentEditable();
                    }
                } else {
                    if (mode == "edit") {   // local edit
                        docElement.dataset.content = change.content;            // update editor, no focus logic (in toggle)
                        docViewer.innerHTML = change.html;
                        txtEditor.value = change.content;

                        txtEditor.AdjustHeight(txtEditor);
                    } else {                // local view
                        docElement.dataset.content = change.content;            // update viewer, no focus logic (in toggle)
                        docViewer.innerHTML = change.html;
                        txtEditor.value = change.content;
                        if (change.contentEditable)
                            docElement.doc.TurnCodeBlocksContentEditable();
                    }
                }
            }

            break;

        case "DeleteDocument":
            var docElement = this.docMatrix().docElement(change.domain, change.documentId);

            const domain = change.domain;
            const docPath = DocParser.DocPath(change.documentId);

            if (docElement) {
                var mode = docElement.getAttribute("mode");
                if (mode == "edit" && change.external) {
                    if (confirm(format(Loc.Document_DiscardPrompt, domain, docPath)))
                        docElement.doc.CloseDocument();     // confirmed delete - close document
                    else
                        docElement.dataset.content = "";    // not confirmed - remain opened, reset content, can be re-saved
                }
                else
                    docElement.doc.CloseDocument();
            }

            break;
    }
}

Explorer.prototype.changeHandlers.push(Explorer.prototype.HandleDocChanges);