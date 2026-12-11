Explorer.prototype.InitState = function (options) {
    this.debug('InitState');

    this.state = new ExplorerState();
    this.state.explorer = this;
    this.state.domain = this.domain;

    this.state.ReadCookie();
}

Explorer.prototype.behaviors.push(Explorer.prototype.InitState);

function ExplorerState() { }

ExplorerState.prototype.GetCookieName = function () { return `${this.domain}ActiveDocuments`; }

ExplorerState.prototype.ReadCookie = function () {
    const name = this.GetCookieName();
    const prefix = `${name}=`;

    const value = document.cookie
        .split("; ")
        .find(cookie => cookie.startsWith(prefix))
        ?.substring(prefix.length);

    var state;

    try {
        state = value ? JSON.parse(decodeURIComponent(value)) : {};
    }
    catch {
        state = {};
    }

    // init default values for missing properties
    if (!state.tag)
        state.tag = ""; 

    if (!state.deep)
        state.deep = false;

    if (!state.documents)
        state.documents = [];

    if (!state.activationHistory)
        state.activationHistory = [];

    if (!state.gridFilters)
        state.gridFilters = [];

    this.cookieState = state;
};

ExplorerState.prototype.WriteCookie = function () {
    const name = this.GetCookieName();
    const value = encodeURIComponent(JSON.stringify(this.cookieState));

    document.cookie = `${name}=${value}; path=/; max-age=31536000; SameSite=Lax`;
}

/* Tree */
ExplorerState.prototype.SetCookieTag = function (tag, search, deep) {
    this.cookieState.tag = tag;
    this.cookieState.search = search;
    this.cookieState.deep = deep;

    this.WriteCookie();
}

/* Grid */
ExplorerState.prototype.SetCookieGridFilter = function (value) {
    this.cookieState.gridFilters = value;

    this.WriteCookie();
}

/* Document */
ExplorerState.prototype.AddCookieDocument = function (documentId, headingIndex) {
    var doc = this.cookieState.documents.find(doc => doc.id === documentId);
    if (doc)
        doc.ind = headingIndex;
    else
        this.cookieState.documents.push({ id: documentId, ind: headingIndex });

    this.cookieState.activationHistory = this.cookieState.activationHistory.filter(id => id !== documentId);

    this.cookieState.activationHistory.unshift(documentId);

    this.WriteCookie();
}

ExplorerState.prototype.RemoveCookieDocument = function(documentId) {
    this.cookieState.documents = this.cookieState.documents.filter(doc => doc.id !== documentId);

    this.cookieState.activationHistory = this.cookieState.activationHistory.filter(id => id !== documentId);

    this.WriteCookie();

    return this.GetCookieRecentDocument();
}

ExplorerState.prototype.RenumberCookieDocuments = function() {
    const docMatrix = this.explorer.docMatrix();
    this.cookieState.documents.sort((a, b) => {
        const aDoc = docMatrix.docElement(this.domain, a.id);
        const bDoc = docMatrix.docElement(this.domain, b.id);
        return aDoc.dataset.docindex - bDoc.dataset.docindex;
    });
    this.WriteCookie();
}

ExplorerState.prototype.GetCookieRecentDocument = function () { return this.cookieState.activationHistory[0] ?? null; }

ExplorerState.prototype.GetCookieDocumentHeadingIndex = function (documentId) { return this.cookieState.documents.find(doc => doc.id === documentId)?.ind ?? null; }