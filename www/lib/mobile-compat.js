(function ($) {
    "use strict";

    const history = [];

    $.mobile = {
        activePage: $(),

        changePage: function (page, options = {}) {

            const $nextPage = $(page).first();
            const $oldPage = this.activePage;

            if (!$nextPage.is('[data-role="page"]')) {
                console.error("Page not found:", page);
                return;
            }

            if ($oldPage[0] === $nextPage[0]) {
                return;
            }

            const eventData = {
                prevPage: $oldPage,
                nextPage: $nextPage
            };

            if ($oldPage.length) {
                $oldPage.trigger("pagebeforehide", eventData);

                if (options.recordHistory !== false) {
                    history.push($oldPage);
                }
            }

            $nextPage.trigger("pagebeforeshow", eventData);

            $('[data-role="page"]')
                .removeClass("ui-page-active");

            $nextPage.addClass("ui-page-active");

            this.activePage = $nextPage;

            window.scrollTo(0, 0);

            if ($oldPage.length) {
                $oldPage.trigger("pagehide", eventData);
            }

            $nextPage.trigger("pageshow", eventData);
        },

        back: function () {
            if (history.length) {
                this.changePage(history.pop(), {
                    recordHistory: false
                });
            }
        },

        getHistory: function () {
            return history.slice();
        },

        clearHistory: function () {
            history.length = 0;
        }
    };

    /*
     * swipeleft and swiperight, only for elements that have a handler for them.
     * The event is sent while the finger is still moving, as soon as it has gone
     * far enough and more sideways than up or down.
     */
    const swipe = {
        distance: 30,       // px sideways
        slant: 1.2,         // sideways must be this many times the up/down movement
        duration: 1000      // ms, less than
    };

    function addSwipeEvent(name, direction) {
        $.event.special[name] = {
            setup: function () {
                const element = this;
                let start = null;
                let sideways = false;

                function touchStart(event) {
                    const touch = event.touches[0];
                    // A second finger means pinch, not swipe.
                    start = event.touches.length === 1 ?
                        {x: touch.clientX, y: touch.clientY, time: Date.now()} : null;
                    sideways = false;
                }

                function touchMove(event) {
                    if (!start) {
                        return;
                    }
                    const across = (event.touches[0].clientX - start.x) * direction;
                    const upDown = Math.abs(event.touches[0].clientY - start.y);
                    sideways = sideways || across > upDown;
                    if (sideways && event.cancelable) {
                        event.preventDefault();     // or the phone takes it as a scroll
                    }
                    if (across > swipe.distance && across > upDown * swipe.slant) {
                        const inTime = Date.now() - start.time < swipe.duration;
                        start = null;
                        if (inTime) {
                            $(element).trigger(name);
                        }
                    }
                }

                function touchStop() {
                    start = null;
                }

                element.addEventListener("touchstart", touchStart, {passive: true});
                element.addEventListener("touchmove", touchMove, {passive: false});
                element.addEventListener("touchend", touchStop, {passive: true});
                element.addEventListener("touchcancel", touchStop, {passive: true});

                $.data(element, name + "Remove", function () {
                    element.removeEventListener("touchstart", touchStart);
                    element.removeEventListener("touchmove", touchMove);
                    element.removeEventListener("touchend", touchStop);
                    element.removeEventListener("touchcancel", touchStop);
                });
            },
            teardown: function () {
                const remove = $.data(this, name + "Remove");
                if (remove) {
                    remove();
                    $.removeData(this, name + "Remove");
                }
            }
        };
    }

    addSwipeEvent("swipeleft", -1);
    addSwipeEvent("swiperight", 1);

})(jQuery);