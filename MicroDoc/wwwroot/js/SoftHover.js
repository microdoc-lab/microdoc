// soft hover
function enableSoftHover(code, container, overselector, outselector, overDelay = 500, outDelay = 300, overCallback = null, outCallback = null, testOverCallback = null, testOutCallback = null) {
    let enterTimer = null;
    let pendingEnter = null;
    let activeElement = null;

    if (!outselector)
        outselector = overselector;

    const leaveTimers = new WeakMap();

    function cancelEnter() {
        clearTimeout(enterTimer);
        enterTimer = null;
        pendingEnter = null;
    }

    function cancelLeave(element) {
        const timer = leaveTimers.get(element);

        if (timer !== undefined) {
            clearTimeout(timer);
            leaveTimers.delete(element);
        }
    }

    function activate(element, target) {
        if (overCallback && overCallback(element, target))
            return;

        element.classList.add("hover");
        activeElement = element;
    }

    function deactivate(element, target) {
        if (outCallback && outCallback(element, target))
            return;

        element.classList.remove("hover");
    }

    // hover element when mouse pointer over overselector
    container.addEventListener("pointerover", event => {
        if (!(event.target instanceof Element))
            return;

        const overelement = event.target.closest(overselector);
        if (!overelement)
            return;

        const element = event.target.closest(outselector);
        if (!element)
            return;

        if (testOverCallback && testOverCallback(element, event.target))
            return;

        // console.log(code + " pointerover " + element + " " + overDelay);

        cancelLeave(element);

        // Cancel a pending activation if we enter another element.
        if (pendingEnter !== element) {
            cancelEnter();
            pendingEnter = element;

            if (event.custom) {
                activate(element, event.target);
                pendingEnter = null;
                return;
            }

            enterTimer = setTimeout(() => {
                activate(element, event.target);
                pendingEnter = null;
                enterTimer = null;
            }, overDelay);
        }
    });

    // unhover element when mouse pointer leave outselector
    container.addEventListener("pointerout", event => {
        if (!(event.target instanceof Element))
            return;

        const element = event.target.closest(outselector);
        if (!element)
            return;

        if (testOutCallback && testOutCallback(element, event.target))
            return;

        // console.log(code + " pointerout " + element + " " + outDelay + " " + event.custom);

        if (pendingEnter === element)
            cancelEnter();

        // Only active elements need delayed removal.
        if (activeElement !== element)
            return;

        cancelLeave(element);

        if (event.custom) {
            deactivate(element, event.target);

            if (activeElement === element)
                activeElement = null;

            return;
        }

        const timer = setTimeout(() => {
            deactivate(element, event.target);

            if (activeElement === element)
                activeElement = null;

            leaveTimers.delete(element);
        }, outDelay);

        leaveTimers.set(element, timer);
    });

    if (overselector == outselector)
        return;

    // don't hover element if mouse pointer leave overselector
    container.addEventListener("pointerout", event => {
        if (!(event.target instanceof Element))
            return;

        const overelement = event.target.closest(overselector);
        if (!overelement)
            return;

        const element = overelement.closest(outselector);

        // skip if element already hovered
        if (element.classList.contains("hover"))
            return;

        // console.log(code + " pointerout2 " + element + " " + outDelay);

        if (pendingEnter === element)
            cancelEnter();

        // Only active elements need delayed removal.
        if (activeElement !== element)
            return;

        cancelLeave(element);

        if (event.custom) {
            deactivate(element, event.target);

            if (activeElement === element)
                activeElement = null;

            return;
        }

        const timer = setTimeout(() => {
            deactivate(element, event.target);

            if (activeElement === element)
                activeElement = null;

            leaveTimers.delete(element);
        }, outDelay);

        leaveTimers.set(element, timer);
    });
}

function pointeroverRaise(element) {
    var arg = new PointerEvent("pointerover", {
        bubbles: true,
        cancelable: true,
        pointerType: "mouse"
    });
    arg.custom = true;
    element.dispatchEvent(arg);
}

function pointeroutRaise(element) {
    var arg = new PointerEvent("pointerout", {
        bubbles: true,
        cancelable: true,
        pointerType: "mouse"
    });
    arg.custom = true;
    element.dispatchEvent(arg);
}