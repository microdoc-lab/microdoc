// HandleTagChanges
TagTree.prototype.HandleTagChanges = async function (change) {
    var selectedTag = this.selectedTag;
    var expandedTag = this.ExpandedTag();

    switch (change.op) {
        case "NewTag":
            this.NewItem(change.newTag);
            if (!change.external)
                this.ExpandTag(change.selectedTag);
            break;

        case "RenameTag":
            this.RenameItem(change.selectedTag, change.newTag);
            break;

        case "MoveTag":
            this.MoveItem(change.selectedTag, change.newTag);

            const isSelectedTagMoved = selectedTag == change.selectedTag || selectedTag.startsWith(change.selectedTag + "/");
            const newSelectedTag = isSelectedTagMoved ? selectedTag.replace(change.selectedTag, change.newTag) : selectedTag;
            const isExpandedTagMoved = expandedTag == change.selectedTag || expandedTag != null && expandedTag.startsWith(change.selectedTag + "/");
            const newExpandedTag = isExpandedTagMoved ? expandedTag.replace(change.selectedTag, change.newTag) : expandedTag;

            // select moved tag if it was previously selected; otherwise leave selection
            if (isSelectedTagMoved)
                this.SelectTag(newSelectedTag);

            // collapse moving tag
            this.CollapseTag(change.newTag);

            // expand target node for local moves; do nothing for external moves
            if (!change.external)
                this.ExpandTag(DocParser.TagParent(change.newTag));

            // expand new tag if it was previously selected
            if (isSelectedTagMoved)
                this.ExpandTag(DocParser.TagParent(newSelectedTag));

            // expand new tag if it was previously expanded
            if (isExpandedTagMoved)
                this.ExpandTag(newExpandedTag);
            break;

        case "DeleteTag":

            this.RemoveItem(change.selectedTag);

            // if selected tag is deleting tag - select and expand parent tag
            if (selectedTag == change.selectedTag) {
                this.SelectTag(change.parentTag);
                this.ExpandTag(change.parentTag);
            }

            break;
    }
}

TagTree.prototype.changeHandlers.push(TagTree.prototype.HandleTagChanges);

TagTree.prototype.NewItem = function (newTag) {
    const parentTag = DocParser.TagParent(newTag);
    const tagName = DocParser.TagName(newTag);

    // clone tag element from template
    var template = this.tagItem("*template*");
    const tagItem = template.cloneNode(true);

    // update item dataset
    tagItem.dataset.domain = this.domain;
    tagItem.dataset.id = newTag;
    tagItem.dataset.tagid = parentTag;
    tagItem.dataset.tag = tagName;

    // update item title
    const title = tagItem.querySelector(".title");
    title.textContent = `[${tagName}]`;

    this.AddItem(parentTag, tagItem);

    // init behaviors for new tag
    this.InitNodeSelection(tagItem);
    this.InitNodeToggle(tagItem);

    // init DragNDrop behaviors
    tagItem.querySelectorAll(".title").forEach(node =>
        this.InitNodeDragNDrop(node));

    tagItem.querySelectorAll("summary").forEach(summary =>
        this.InitSummaryDragNDrop(summary));

    tagItem.querySelectorAll(".tag-list").forEach(list =>
        this.InitListDragNDrop(list));
}

TagTree.prototype.AddItem = function (parentTag, tagItem) {
    const parentItem = this.tagItem(parentTag);
    if (!parentItem)
        return;

    const details = parentItem.querySelector("details");
    var list = parentItem.querySelector(".tag-list");

    if (!list && parentTag == "")
        list = this.element.querySelector(".tag-list"); 

    list.appendChild(tagItem);

    // mark parent tag as non-empty
    if (details)
        details.classList.remove("empty");

    // update tag classes
    const tagLevel = DocParser.TagLevel(tagItem.dataset.id);
    switch (tagLevel) {
        case 0:
            // mark tag as module
            tagItem.classList.remove("part");
            tagItem.classList.add("module");
            break;
        default:
            // mark tag as part
            tagItem.classList.remove("module");
            tagItem.classList.add("part");
            break;
    }
}

TagTree.prototype.MoveItem = function (tag, newTag) {
    const tagItem = this.tagItem(tag);
    if (!tagItem)
        return;

    // remove tag from old position in tree
    this.RemoveItem(tag);

    // update item dataset
    const newParentTag = DocParser.TagParent(newTag);

    tagItem.dataset.id = newTag;
    tagItem.dataset.tagid = newParentTag;

    // update nested items dataset
    const nestedItems = tagItem.querySelectorAll(".tag");
    nestedItems.forEach(item => {
        item.dataset.id = item.dataset.id.replace(tag, newTag);
        item.dataset.tagid = item.dataset.tagid.replace(tag, newTag);
    });

    // add item to new parent
    this.AddItem(newParentTag, tagItem);
}

TagTree.prototype.RenameItem = function (tag, newTag) {
    const tagItem = this.tagItem(tag);
    if (!tagItem)
        return;

    const newTagName = DocParser.TagName(newTag);

    // update item dataset
    tagItem.dataset.id = newTag;
    tagItem.dataset.tag = newTagName;

    // update nested items dataset
    const nestedItems = tagItem.querySelectorAll(".tag");
    nestedItems.forEach(item => {
        item.dataset.id = item.dataset.id.replace(tag, newTag);
        item.dataset.tagid = item.dataset.tagid.replace(tag, newTag);
    });

    // update item title
    const title = tagItem.querySelector(".title");
    title.textContent = `[${newTagName}]`;
}

TagTree.prototype.RemoveItem = function (tag, expand) {
    const tagItem = this.tagItem(tag);
    if (!tagItem)
        return;

    const details = tagItem.closest("details");
    const list = tagItem.closest(".tag-list");

    // remove deleted tag from tree
    tagItem.remove();

    // hide toolbar if it was on deleted tag
    const toolbar = this.toolbar();
    if (toolbar.dataset.id == tag) {
        // hide toolbar
        toolbar.style.visibility = "hidden";
        // reset toolbar context
        toolbar.dataset.id = null;
    }

    if (!details)
        return;

    // if no more children - mark parent tag as empty
    if (list.querySelectorAll('li').length === 0) {
        details.classList.add("empty");
        details.open = false;
    }
}