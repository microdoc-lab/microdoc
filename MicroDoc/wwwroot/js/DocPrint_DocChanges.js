// HandleDocChanges
DocPrint.prototype.HandleDocChanges = async function (change) {

    var modal = this.printModal();
    var printArea = this.printArea();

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
                printArea.querySelectorAll(".hover").forEach(el => el.classList.remove("hover"));

                // remove selected style
                printArea.querySelectorAll(".selected").forEach(el => el.classList.remove("selected"));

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

DocPrint.prototype.changeHandlers.push(DocPrint.prototype.HandleDocChanges);