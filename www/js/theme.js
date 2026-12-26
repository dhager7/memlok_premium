/**
 * Light and dark mode.
 *
 * index.html loads this in <head>, before the page is drawn, so the app never flashes the wrong
 * colors when it opens. It must not use jQuery, lodash or app at load time.
 *
 * The app follows the phone's light or dark setting until the user picks one on the Preferences
 * page. The choice belongs to the phone, not to the account, so it stays in localStorage and is
 * not synced.
 */
var mlTheme = {
    storageKey: 'appearance',
    systemDark: window.matchMedia('(prefers-color-scheme: dark)'),

    // 'auto', 'light' or 'dark'
    getChoice: function () {
        var choice = window.localStorage.getItem(mlTheme.storageKey);
        return choice === 'light' || choice === 'dark' ? choice : 'auto';
    },

    setChoice: function (choice) {
        window.localStorage.setItem(mlTheme.storageKey, choice);
        mlTheme.apply();
    },

    isDark: function () {
        var choice = mlTheme.getChoice();
        return choice === 'dark' || (choice === 'auto' && mlTheme.systemDark.matches);
    },

    apply: function () {
        document.documentElement.classList.toggle('ml-dark', mlTheme.isDark());
    }
};

mlTheme.apply();
mlTheme.systemDark.addEventListener('change', mlTheme.apply);
