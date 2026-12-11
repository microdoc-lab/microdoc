Explorer.prototype.overlay = function () { return this.element.querySelector(".overlay"); }
Explorer.prototype.toolbar = function () { return this.element.querySelector(".overlay .toolbar"); }
Explorer.prototype.docElement = function (domain, documentId) { return this.element.querySelector(`.overlay > .doc[data-domain="${domain}"][data-id="${documentId}"]`); }
Explorer.prototype.docElementByIndex = function (index) { return this.element.querySelector(`.overlay > .doc[data-docindex="${index}"]`); }
Explorer.prototype.docSelected = function () { return this.element.querySelector(".overlay .doc.selected"); }
