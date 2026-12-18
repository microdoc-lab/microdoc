var DocParser = {};

DocParser.IsValidDocName = function (name) {
    if (name == null)
        return false;

    return /^[\p{L}\p{N}_\- ]+$/u.test(name);
}

DocParser.IsValidImageName = function (name) {
    if (name == null)
        return false;

    return /^[\p{L}\p{N}_\- ]+$/u.test(name);
}

DocParser.IsValidTagName = function (name) {
    if (name == null)
        return false;

    return /^[\p{L}\p{N}_\- ]+$/u.test(name);
}

DocParser.IsValidTagId = function (tag) {
    if (tag == null)
        return false;

    if (tag.trim() == "")   // root tag
        return true;

    return tag.split('/').every(part =>
        /^[\p{L}\p{N}_\- ]+$/u.test(part)
    );
}

DocParser.TagParent = function (tag) {
    var tags = tag.split('/');
    tags.pop();
    var parentTag = tags.join('/');
    return parentTag;
}

DocParser.TagName = function (tag) {
    var tags = tag.split('/');
    return tags.pop();
}

DocParser.TagLevel = function (tag) {
    var tags = tag.split('/');
    return tags.length - 1;
}

DocParser.DocTagPath = function (documentId) {
    var tags = documentId.split('/');
    tags.pop();
    var tagPath = tags.map(t => `[${t}]`).join(' ');
    return (tagPath ? tagPath : "");
}

DocParser.TagPath = function (domain, tag) {
    var tags = tag.split('/');
    var tagPath = tags.map(t => `[${t}]`).join(' ');
    return tagPath && tagPath != "[]" ? tagPath : domain;
}

DocParser.DocId = function (tagId, document) {
    return tagId ? tagId + "/" + document : document;
}

DocParser.DocPath = function (documentId) {
    var tags = documentId.split('/');
    var docName = tags.pop();
    var tagPath = tags.map(t => `[${t}]`).join(' ');
    return tagPath ? tagPath + " " + docName : docName;
}

DocParser.DocName = function (documentId) {
    var tags = documentId.split('/');
    var docName = tags.pop();
    const index = docName.lastIndexOf(".");
    return index > 0 ? docName.substring(0, index) : docName;
}

DocParser.DocType = function (documentId) {
    var tags = documentId.split('/');
    var docName = tags.pop();
    const index = docName.lastIndexOf(".");
    return index > 0 ? docName.substring(index) : "";
}

DocParser.DocIdWithoutExtension = function (documentId) {
    const docType = DocParser.DocType(documentId);
    return documentId.substring(0, documentId.length - docType.length);
}

DocParser.DocVersion = function (extension) {
    const match = extension.match(/^\.#(\d+)$/);

    if (match)
        return Number(match[1]);

    return null;
}

DocParser.IsDocPrint = function (documentId) {
    const isPrint = documentId.endsWith(".print");
    if (isPrint)
        documentId = documentId.slice(0, -".print".length);

    const isDeep = documentId.endsWith(".deep");
    if (isDeep)
        documentId = documentId.slice(0, -".deep".length);

    return { documentId, isDeep, isPrint };
}

DocParser.IsImagePreview = function (documentId) {
    const isPreview = documentId.endsWith(".preview");
    if (isPreview)
        documentId = documentId.slice(0, -".preview".length);

    return { documentId, isPreview };
}

DocParser.ParseLinkHref = function (href) {
    var parts = href.split('/');
    if (href.startsWith("/")) {
        const domain = parts[1];
        const documentId = parts.slice(2).join('/');
        return { domain, documentId };
    } else {
        return { domain: null, documentId: href };
    }
}

DocParser.ParseTagAndFilter = function(value) {
    const index = value.indexOf('[');

    if (index < 0)
        return { tag: value, search: null };

    return {
        tag: value.substring(0, index),
        search: value.substring(index + 1).replace(/\]$/, '')
    };
}

DocParser.GetCookieGridFilterUrl = function(gridFilters) {
    return gridFilters.length
        ? "[" + gridFilters.map(t => `${t.id}=${t.search}`).join('&') + "]"
        : "";
}

DocParser.ParseCookieGridFilterUrl = function (value) {
    return decodeURIComponent(value).split("&").map(t => {
        const index = t.indexOf('=');
        if (index < 0)
            return { id: "", search: t };

        return {
            id: t.substring(0, index),
            search: t.substring(index + 1)
        };
    });
}

DocParser.GetDocumentPart = function (document, linestart, lineend) {
    const lines = document.split("\n");
    const part = lines.slice(linestart, lineend + 1);
    return part.join("\n");
}

DocParser.ReplaceDocumentPart = function(document, linestart, lineend, replacement) {
    const lines = document.split("\n");
    const newLines = replacement.split("\n");

    const escapedNewLines = newLines.map(line => {
        if (/^#/.test(line))
            return "/" + line;

        if (/^\s*-/.test(line))
            return "/" + line;

        if (/^\s*\|/.test(line))
            return "/" + line;

        return line;
    });

    lines.splice(linestart, lineend - linestart + 1, ...escapedNewLines);

    return lines.join("\n");
}

// #region not used

DocParser.SplitDocumentIntoSections = function(document) {
    const lines = document.split('\n');

    const sections = [];
    var section = null;

    lines.forEach(line => {
        if (/^#{1,3}\s/.test(line) || !section) {
            if (section)
                sections.push(section);

            section = [];
        }

        section.push(line);
    });

    if (section)
        sections.push(section);

    return sections;
}

DocParser.EscapeSectionContent = function (content) {
    const lines = content.split('\n');

    return lines.map(line => {
        if (/^#{1,3}\s/.test(line))
            return "/" + line;
        return line;
    }).join('\n');
}

DocParser.ReplaceDocumentSection = function(document, headingIndex, newContent) {
    // split document on sections
    const sections = DocParser.SplitDocumentIntoSections(document);

    newContent = DocParser.EscapeSectionContent(newContent);

    // replace section
    return sections.map((s, i) => {
        if (i == headingIndex && /^#{1,3}\s/.test(s[0]))
            return s[0] + '\n' + newContent;

        if (i == headingIndex)
            return newContent;

        return s.join('\n');
    }).join('\n');
}

// #endregion