// HandleDocChangesPrint
DocMatrix.prototype.HandleDocChangesPrint = async function (change) {

    var modal = this.modal();
    var docContainer = this.docContainer();
    var container = this.printContainer();

    switch (change.op) {

        case "SaveDocument":
            // handle only own changes
            if (!change.external) {
                // locate doc in modal
                var docInReport = this.docInReport(change.domain, change.documentId);
                if (!docInReport)
                    return;

                // update doc HTML
                docInReport.innerHTML = change.html;

                // refresh docInReport
                docInReport = this.docInReport(change.domain, change.documentId);

                // remove hover style
                container.querySelectorAll(".hover").forEach(el => el.classList.remove("hover"));

                // remove selected style
                container.querySelectorAll(".selected").forEach(el => el.classList.remove("selected"));

                // number Headings
                this.NumberPrintHeadings();

                // locate heading to select
                const headingIndex = modal.restoreInfo.headingIndex;
                const headings = docInReport.querySelectorAll("h1, h2, h3");
                const heading = headingIndex < headings.length ? headings[headingIndex] : headings[0];

                // select heading
                if (heading) {
                    SelectElement(heading);
                    heading.classList.add('selected');
                }
            }

            break;

        case "DeleteDocument":
            // handle only own changes
            if (!change.external) {
                // locate doc in modal
                var docInReport = this.docInReport(change.domain, change.documentId);
                if (!docInReport)
                    return;

                // remove document element
                docInReport.remove();

                // reset docInReport
                docInReport = null;

                // number Headings
                this.NumberPrintHeadings();
            }

            break;
    }
}

DocMatrix.prototype.changeHandlers.push(DocMatrix.prototype.HandleDocChangesPrint);