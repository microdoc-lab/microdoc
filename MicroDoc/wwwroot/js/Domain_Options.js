Domain.prototype.InitDomainOptions = function (options) {
    this.debug('InitDomainOptions');

    this.domainLinks = document.querySelector("#domainLinks");
    this.domainOptions = document.querySelector("#domainOptions");
    this.domainOptionsEditor = document.querySelector("#domainOptions .editor");

    this.domainOptionsEditor.addEventListener("keydown", e => {
        // save and close domain options editor on ESC
        if (e.key === "Escape") {
            // skip if modal window opened
            if (document.querySelector('.explorerHost[style*="display: flex"] .explorer .print-modal[style*="display: block"]'))
                return;

            this.ToggleDomainOptions();
        }

        // accept Tab in domain options editor
        if (e.key === "Tab") {
            e.preventDefault();

            const start = this.domainOptionsEditor.selectionStart;
            const end = this.domainOptionsEditor.selectionEnd;

            this.domainOptionsEditor.setRangeText("\t", start, end, "end");
        }
    });
}

Domain.prototype.behaviors.push(Domain.prototype.InitDomainOptions);

Domain.prototype.ToggleDomainOptions = async function () {
    if (!isInRole("a"))
        return;

    if (this.domainOptions.style.display == "none") {
        this.log("LoadDomainOptions");

        // load options YAML from server
        const response = await this.service.LoadDomainOptions();
        if (!response.ok) {
            this.error(Loc.DomainOptions_LoadFailed, await response.text());
            return;
        }

        var yaml = await response.text();

        // update UI
        this.domainOptionsEditor.content = yaml;
        this.domainOptionsEditor.value = yaml;

        // show editor panel
        this.domainOptions.style.display = "block";

        // focus editor
        this.domainOptionsEditor.setSelectionRange(0, 0);
        this.domainOptionsEditor.blur();
        this.domainOptionsEditor.focus();
    }
    else {
        this.log("SaveDomainOptions");

        var yaml = this.domainOptionsEditor.value;

        // save options YAML to server
        const response = await this.service.SaveDomainOptions(yaml);
        if (!response.ok) {
            this.error(Loc.DomainOptions_SaveFailed, await response.text());
            return;
        }

        // PublishChanges
        const data = await response.json();
        await window.domain.PublishChanges(data.changes);
    }
}

// HandleSaveDomainOptions
Domain.prototype.HandleSaveDomainOptions = function (change) {
    if (change.op == "SaveDomainOptions")
        this.UpdateDomainOptions(change);
}

Domain.prototype.changeHandlers.push(Domain.prototype.HandleSaveDomainOptions);

Domain.prototype.UpdateDomainOptions = function (change) {
    // update DomainBackgroundVersions
    this.options.domainBackgroundVersions = change.domainBackgroundVersions;

    // reload all explorer docmatrix
    document.querySelectorAll('.explorerHost').forEach(parent => {
        var domain = parent.domain;

        if (change.missingDomains.includes(domain))
            return;

        // update background
        var backgroundVersion = this.options.domainBackgroundVersions[domain];
        parent.style.backgroundImage = `url("/Home/Background?domain=${domain}&v=${backgroundVersion}")`;

        // reload docmatrix
        parent.querySelector(".explorer").explorer.docMatrix().Reload();
    });

    // hide editor panel
    this.domainOptions.style.display = "none";

    // update UI
    this.domainOptionsEditor.content = null;
    this.domainOptionsEditor.value = null;

    // update domain links
    this.domainLinks.replaceChildren();
    for (const domain of change.domains) {
        if (!isInRole("r", domain))
            continue;

        const link = document.createElement("a");
        link.classList.add("nav-link", "text-dark", "explorer-link");
        link.href = "";
        link.onclick = () => { this.OpenExplorer(domain); return false; };
        link.dataset.domain = domain;
        link.textContent = domain;
        this.domainLinks.appendChild(link);
    }

    // warn about missing domains
    const openedDomains = Array.from(document.querySelectorAll('.explorerHost')).map(parent => parent.domain);
    const missingDomains = change.missingDomains.filter(domain => openedDomains.includes(domain));
    if (missingDomains.length > 0) {
        const message = format(Loc.DomainOptions_MissingDomains, missingDomains.join(", "));
        this.warn(message);
        alert(message);
    }
}
