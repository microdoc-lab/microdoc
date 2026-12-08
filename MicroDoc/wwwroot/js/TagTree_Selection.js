TagTree.prototype.InitSelection = function (options) {
    this.debug('InitSelection');

    // Node click for selection
    this.element.querySelectorAll(".tag").forEach(tagNode =>
        this.InitNodeSelection(tagNode));

    // Default event handler
    options.OnTagSelected ??= function (tagId) {
        this.log(`OnTagSelected '${tagId}'`);
    };

    this.OnTagSelected = options.OnTagSelected;
}

TagTree.prototype.behaviors.push(TagTree.prototype.InitSelection);

// Api
TagTree.prototype.InitNodeSelection = function (tagNode) {
    tagNode.querySelector(".title").addEventListener("click", (event) => {
        event.stopPropagation(); // prevent parent triggers

        this.log(`OnTagSelected tagId: ${tagNode.dataset.id}`);
        this.InternalSelectTag(tagNode);
    });
}

TagTree.prototype.SelectTag = function (tagId) {
    this.log(`SelectTag tagId: ${tagId}`);

    if (tagId != null) {
        var tagNode = this.element.querySelector(`.tag[data-id="${tagId}"]`);
        if (tagNode) {
            // select tag
            this.InternalSelectTag(tagNode);

            // expand details chain up to selected tag (don't expand last node)
            var lastTag = true;
            while (tagNode) {
                var details = tagNode.querySelector("details");
                if (details && !details.classList.contains("empty") && !lastTag)
                    details.open = true;

                tagNode = tagNode.parentElement.closest(".tag");
                lastTag = false;
            }
        }
    }
    else {
        this.InternalSelectTag(null);
    }
}

TagTree.prototype.InternalSelectTag = function (tagNode) {
    const tagId = tagNode ? tagNode.dataset.id : "";

    // Highlight selected node
    this.element.querySelectorAll(".tag.selected").forEach(n => n.classList.remove("selected"));

    if (tagNode)
        tagNode.classList.add("selected");

    // Update model property
    this.selectedTag = tagId;

    // Call user-provided callback
    this.OnTagSelected(tagId);
}