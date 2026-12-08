// Please see documentation at https://learn.microsoft.com/aspnet/core/client-side/bundling-and-minification
// for details on configuring this project to bundle and minify static web assets.

const instances = new WeakMap();

function GetInstanceOrCreate(key, factory) {
    var instance = instances.get(key);
    if (!instance) {
        instance = factory();
        instances.set(key, instance);
    }

    return instance;
}

// ReplaceInnerHtml
function RecreateScripts(element) {
    element.querySelectorAll("script").forEach(oldScript => {
        const newScript = document.createElement("script");

        [...oldScript.attributes].forEach(attr => {
            newScript.setAttribute(attr.name, attr.value);
        });

        newScript.textContent = oldScript.textContent;

        oldScript.replaceWith(newScript);
    });
}

function ReplaceInnerHtml(element, html) {
    element.innerHTML = html;
    RecreateScripts(element);
}

// setup unique clientId
const clientUID = crypto.randomUUID();

async function apiFetch(url, options = {}) {
    const headers = new Headers(options.headers);

    headers.set("X-Client-UID", clientUID);

    const token = document.querySelector(
        'input[name="__RequestVerificationToken"]'
    )?.value;

    if (token)
        headers.set("RequestVerificationToken", token);

    return fetch(url, {
        ...options,
        headers
    });
}

async function SimpleLogin() {
    const email = prompt(Loc.Auth_Prompt);

    if (email === null || email.trim() === "")
        return;

    const response = await apiFetch("/Home/SimpleLogin", {
        method: "POST",
        body: new URLSearchParams({
            email: email
        })
    });

    if (!response.ok) {
        const text = Loc.Auth_SimpleLoginFailed;
        const error = await response.text();
        console.error(`SimpleLogin: ${text}`, error); 
        alert(text + "\n\n" + LocalizeError(error));
        return;
    }

    location.reload();
}

function InitOverlay() {
    var value = document.cookie
        .split('; ')
        .find(cookie => cookie.startsWith('Overlay='))
        ?.substring('Overlay='.length) ?? 'bottom';

    document.querySelector('body').setAttribute('overlay', value);
}

function ChangeOverlay(value) {
    document.cookie = `Overlay=${value}; path=/; max-age=31536000; SameSite=Lax`;
    document.querySelector('body').setAttribute('overlay', value);
    DocumentAdjustImageGalleryPositionAndVisibility();
}