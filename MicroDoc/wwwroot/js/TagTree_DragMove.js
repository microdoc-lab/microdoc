TagTree.prototype.InitDragNDropMove = function (options) {
    this.debug('InitDragNDropMove');

    var expandTimer = null;
    var expandSummary = null;

    this.cancelExpandTimer = function () {
        clearTimeout(expandTimer);
        expandTimer = null;
        expandSummary = null;
    }

    // expand tag on dragenter after 800ms
    this.element.querySelectorAll("summary").forEach(summary => {
        summary.addEventListener('dragenter', e => {
            if (!this.draggedNode) return;

            const details = summary.closest('details');

            if (!details || details.open)
                return;

            this.cancelExpandTimer();

            expandTimer = setTimeout(() => {
                details.open = true;
                expandTimer = null;
                expandSummary = null;
            }, 800);
            expandSummary = summary;
        });

        summary.addEventListener('dragleave', e => {
            if (summary !== expandSummary) return;
            this.cancelExpandTimer();
        });
    });

    this.element.querySelectorAll(".tag-list").forEach(list => {
        // handle dragenter event on tag-list to allow dropping
        list.addEventListener("dragenter", e => {
            e.preventDefault();
        });

        // handle dragover event on tag-list to allow dropping tags into it
        list.addEventListener("dragover", e => {
            e.stopPropagation();

            if (!this.draggedNode) return;

            const sender = this.draggedNode.closest(".tag");
            const target = list.closest(".tag") ?? this.element.querySelector(".domain.tag");

            // Prevent moving tag into itself
            if (sender === target || sender.contains(target))
                return;

            // Deny drop within the same parent
            if (this.draggedNode.closest(".tag-list") === list) return;

            // Deny moving RootTag
            if (sender.dataset.id == "")
                return;

            e.preventDefault();
            e.dataTransfer.dropEffect = "move";
            list.classList.add("drop-target");
        });

        // stop dragover event on tag-list to remove drop-target class
        list.addEventListener("dragleave", e => {
            list.classList.remove('drop-target');
        });

        // handle drop event on tag-list to move the dragged tag into it
        list.addEventListener("drop", async e => {
            e.preventDefault();
            e.stopPropagation();

            // cancel timer to expand summary
            this.cancelExpandTimer();

            list.classList.remove('drop-target');

            if (!this.draggedNode) return;

            const sender = this.draggedNode.closest(".tag");
            const target = list.closest(".tag") ?? this.element.querySelector(".domain.tag");

            // Prevent moving tag into itself
            if (sender === target || sender.contains(target))
                return;

            // Deny drop within the same parent
            if (this.draggedNode.closest(".tag-list") === list) return;

            // Deny moving RootTag
            if (sender.dataset.id == "")
                return;

            // Extract tag context
            const domain = sender.dataset.domain;
            const selectedTag = sender.dataset.id;
            const targetTag = target.dataset.id;

            const tagPath = DocParser.TagPath(domain, selectedTag);

            this.log(`MoveTag selectedTag: ${selectedTag}, targetTag: ${targetTag}`);

            // Move Tag
            const response = await this.service.MoveTag(domain, selectedTag, targetTag);
            if (!response.ok) {
                this.error(format(Loc.TagTree_MoveFailed, tagPath, targetTag), await response.text());
                return;
            }

            // PublishChanges
            var data = await response.json();
            await window.domain.PublishChanges(data.changes);
        });
    });
}

TagTree.prototype.behaviors.push(TagTree.prototype.InitDragNDropMove);