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

})(jQuery);