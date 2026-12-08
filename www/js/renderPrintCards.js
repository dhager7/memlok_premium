/**
 * The Print Cards screen. The card data, layout and PDF code is in printCards.js.
 */

var printCardsState = {
    cards: [],
    layouts: {},       // card id -> layoutPrintCard() result for the chosen size
    selected: {},      // card id -> true
    groupBy: 'bucket',
    options: _.clone(printCardsConfig.defaults),
    previewId: null,
    images: {},        // image id -> data URL, kept while the screen is open
    run: 0,            // goes up whenever a PDF in progress should be dropped
    busy: false
};

function hasPrintCardsLicense() {
    return !_.isEmpty(app.license) && app.license.expired !== true && app.license.expired !== 'true';
}

function showPrintCardsPage() {
    if (!hasPrintCardsLicense()) {
        closeNav();
        subscribeAlert(_.isEmpty(app.license) ? property.foreverFeature : property.subscriptionFeatureExpiredForever);
        return;
    }
    printCardsState.run++;
    printCardsState.busy = false;
    printCardsState.images = {};
    printCardsState.cards = getPrintCardList();
    printCardsState.previewId = null;
    printCardsState.selected = {};
    _.forEach(printCardsState.cards, function (card) {
        printCardsState.selected[card.id] = true;
    });
    loadPrintPreviewFonts();
    layoutAllPrintCards();
    renderPrintCards();
    mlShowPage('printCards');
}

function layoutAllPrintCards() {
    var config = buildPrintLayoutConfig(printCardsState.options);
    printCardsState.layouts = {};
    _.forEach(printCardsState.cards, function (card) {
        printCardsState.layouts[card.id] = layoutPrintCard(card, config);
    });
}

// Selected cards in the order they are listed, which is also the order they print.
function selectedPrintCards() {
    var groups = groupPrintCards(printCardsState.cards, printCardsState.groupBy);
    return _.filter(_.flatten(_.map(groups, 'cards')), function (card) {
        return printCardsState.selected[card.id];
    });
}

function printCardLabel(card) {
    return card.reference + (card.translation ? ' (' + card.translation + ')' : '');
}

function printChoices(values, chosen) {
    return _.map(values, function (value, key) {
        return {key: key, label: value.label || value, chosen: key === chosen};
    });
}

/* ---------------------------------------------------------------- Drawing the screen */

function renderPrintCards() {
    var options = printCardsState.options;
    renderNavHeader({
        title: 'PRINT CARDS',
        template: '#nav-header-simple-template',
        location: '#printCards-header'
    });
    $('#printCardsContent').html(Handlebars.compile($('#print-cards-template').html())({
        hasCards: printCardsState.cards.length > 0,
        groupings: printChoices(printCardsConfig.groupings, printCardsState.groupBy),
        presets: printChoices(printCardsConfig.presets, options.preset),
        modes: printChoices(printCardsConfig.modes, options.mode),
        turns: printChoices(printCardsConfig.turns, options.turn),
        sides: printChoices(printCardsConfig.sides, options.sides),
        cropMarks: options.cropMarks
    }));
    setFontSizeInHTML();
    if (printCardsState.cards.length > 0) {
        renderPrintCardList();
        updatePrintCards();
    }
}

function renderPrintCardList() {
    var groups = groupPrintCards(printCardsState.cards, printCardsState.groupBy);
    $('#printCardsList').html(Handlebars.compile($('#print-cards-list-template').html())({
        groups: _.map(groups, function (group, index) {
            return {
                index: index,
                label: group.label,
                count: group.cards.length,
                cards: _.map(group.cards, function (card) {
                    return {id: card.id, label: printCardLabel(card)};
                })
            };
        })
    }));
}

// Refreshes everything that depends on the selection or the options.
function updatePrintCards() {
    var state = printCardsState;
    var options = state.options;
    var cards = selectedPrintCards();
    var home = options.mode === 'home';

    _.forEach(groupPrintCards(state.cards, state.groupBy), function (group, index) {
        var count = _.filter(group.cards, function (card) {
            return state.selected[card.id];
        }).length;
        $('#printGroup' + index).prop({
            checked: count === group.cards.length,
            indeterminate: count > 0 && count < group.cards.length
        });
    });
    _.forEach(state.cards, function (card) {
        $('#printCard' + card.id).prop('checked', state.selected[card.id] === true);
        $('#printCardProblem' + card.id).toggle(state.layouts[card.id].problem !== '');
    });

    $('#printCardsCount').text(cards.length + ' of ' + state.cards.length);
    $('.jsPrintHome').toggle(home);
    $('.jsPrintShop').toggle(!home);
    $('#printCardsPerSheet').text(printSheetLayout(buildPrintLayoutConfig(options)).perSheet);

    showPrintCardsWarnings(cards);
    renderPrintPreview(cards);
    setPrintCardsBusy(state.busy);
}

function printCardsWithProblem(cards, problem) {
    return _.filter(cards, function (card) {
        return printCardsState.layouts[card.id].problem === problem;
    });
}

function printCardNames(cards) {
    return _.map(cards, printCardLabel).join(', ');
}

function showPrintCardsWarnings(cards) {
    var tooLong = printCardsWithProblem(cards, 'tooLong');
    var characters = printCardsWithProblem(cards, 'characters');
    $('#printCardsTooLong').toggle(tooLong.length > 0).text(
        'Too long for this card size, even with the smallest text: ' + printCardNames(tooLong) +
        '. Choose a larger size or deselect to continue.');
    $('#printCardsCharacters').toggle(characters.length > 0).text(
        'These cards use letters or symbols that can\'t be printed: ' + printCardNames(characters) +
        '. Deselect to continue.');
    $('#printCardsMany').toggle(cards.length > printCardsConfig.manyCards).text(
        'You have selected ' + cards.length + ' cards. This may take a while and use a lot of paper.');
}

function showPrintCardsMessage(text) {
    $('#printCardsMessage').toggle(!!text).text(text || '');
}

function setPrintCardsBusy(busy, status) {
    var cards = selectedPrintCards();
    var blocked = cards.length === 0 || _.some(cards, function (card) {
        return printCardsState.layouts[card.id].problem !== '';
    });
    printCardsState.busy = busy;
    $('#printCardsForm').prop('disabled', busy);
    $('#printCardsButton').prop('disabled', busy || blocked).text(busy ? 'Preparing…' : 'Print / Share');
    $('#printCardsStatus').text(busy ? status || '' : '');
}

/* ---------------------------------------------------------------- Preview */

var printPreviewFontsLoaded = false;

// The preview uses the fonts that go in the PDF.
function loadPrintPreviewFonts() {
    if (printPreviewFontsLoaded || !window.FontFace) {
        return;
    }
    printPreviewFontsLoaded = true;
    _.forEach(printCardsConfig.fonts, function (font, key) {
        var binary = atob(printCardsFontData[key]);
        var bytes = new Uint8Array(binary.length);
        for (var i = 0; i < binary.length; i++) {
            bytes[i] = binary.charCodeAt(i);
        }
        document.fonts.add(new FontFace(font.family, bytes.buffer));
    });
}

function printFaceSvg(side, card, images, config) {
    var width = config.preset.width * config.ptPerInch;
    var height = config.preset.height * config.ptPerInch;
    var sizes = _.map(images, function (image) {
        return image ? {width: image.width, height: image.height} : null;
    });
    var items = printCardFace(side, printCardsState.layouts[card.id], config, sizes);
    return '<svg class="print-preview-card" viewBox="0 0 ' + width + ' ' + height + '">' +
        _.map(items, function (item) {
            var box = 'x="' + item.x + '" y="' + item.y + '" ';
            if (item.type === 'text') {
                return '<text ' + box + 'textLength="' + item.width + '" fill="' + item.color + '" style="font-family: ' +
                    config.fonts[item.font].family + '; font-size: ' + item.size + 'px">' +
                    _.escape(item.text) + '</text>';
            }
            box += 'width="' + item.width + '" height="' + item.height + '" ';
            return item.type === 'rect' ? '<rect ' + box + 'fill="' + item.color + '"/>' :
                '<image ' + box + 'href="' + images[item.index].src + '"/>';
        }).join('') + '</svg>';
}

function measurePrintImage(dataURL) {
    return new Promise(function (resolve) {
        var img = new Image();
        if (!dataURL) {
            resolve(null);
            return;
        }
        img.onload = function () {
            resolve({src: dataURL, width: img.naturalWidth, height: img.naturalHeight});
        };
        img.onerror = function () {
            resolve(null);
        };
        img.src = dataURL;
    });
}

function renderPrintPreview(cards) {
    var state = printCardsState;
    var card = _.find(cards, {id: state.previewId}) || cards[0];
    var config = buildPrintLayoutConfig(state.options);
    var request = state.previewRequest = {}; // a newer preview replaces this one
    var select = $('#printPreviewSelect').empty();

    $('#printPreview').toggle(!!card);
    $('#printPreviewNone').toggle(!card);
    if (!card) {
        return;
    }
    _.forEach(cards, function (other) {
        select.append($('<option>').val(other.id).text(printCardLabel(other)).prop('selected', other.id === card.id));
    });
    loadPrintCardImages([card], null, state.images).then(function (loaded) {
        return Promise.all(_.map(loaded[0].images, measurePrintImage));
    }).then(function (images) {
        if (state.previewRequest === request) {
            $('#printPreviewFront').html(printFaceSvg('front', card, images, config));
            $('#printPreviewBack').html(printFaceSvg('back', card, images, config));
        }
    });
}

/* ---------------------------------------------------------------- Actions, called from the templates */

function selectAllPrintCards(on) {
    _.forEach(printCardsState.cards, function (card) {
        printCardsState.selected[card.id] = on;
    });
    updatePrintCards();
}

function selectPrintGroup(index, on) {
    _.forEach(groupPrintCards(printCardsState.cards, printCardsState.groupBy)[index].cards, function (card) {
        printCardsState.selected[card.id] = on;
    });
    updatePrintCards();
}

function selectPrintCard(id, on) {
    printCardsState.selected[id] = on;
    updatePrintCards();
}

function setPrintGrouping(groupBy) {
    printCardsState.groupBy = groupBy;
    renderPrintCardList();
    updatePrintCards();
}

function setPrintOption(name, value) {
    printCardsState.options[name] = value;
    if (name === 'preset') {
        layoutAllPrintCards();
    }
    updatePrintCards();
}

function setPrintPreview(id) {
    printCardsState.previewId = parseInt(id);
    renderPrintPreview(selectedPrintCards());
}

function printOrShareCards() {
    var state = printCardsState;
    var options = _.clone(state.options);
    var cards = selectedPrintCards();
    var run;

    // False once the user has left the screen or opened it again.
    function current() {
        return state.run === run && app.currentPage === 'printCards';
    }

    function stopIfLeft() {
        if (!current()) {
            throw new Error('cancelled');
        }
    }

    if (state.busy) {
        return;
    }
    run = ++state.run;
    showPrintCardsMessage('');
    setPrintCardsBusy(true, 'Loading images…');
    loadPrintCardImages(cards, function (done, total) {
        if (current()) {
            $('#printCardsStatus').text('Loading image ' + done + ' of ' + total + '…');
        }
    }, state.images).then(function (loaded) {
        var missing = _.filter(loaded, function (card) {
            return _.some(card.images, function (image) {
                return !image;
            });
        });
        stopIfLeft();
        if (missing.length) {
            showPrintCardsMessage('Some images couldn\'t be loaded, so a gray box will print instead: ' +
                printCardNames(missing) + '.');
        }
        return renderPrintCardsPdf(loaded, buildPrintLayoutConfig(options), function (done, total) {
            if (current()) {
                $('#printCardsStatus').text('Creating PDF: ' + Math.round(100 * done / total) + '%');
            }
            return current();
        });
    }).then(function (blob) {
        stopIfLeft();
        $('#printCardsStatus').text('Opening…');
        return sharePrintPdf(blob, printFileName(options));
    }).catch(function (err) {
        mlConsoleLog('print cards: ' + ((err && err.message) || JSON.stringify(err)));
        if (current()) {
            showPrintCardsMessage('Something went wrong while preparing your cards. Please try again.');
        }
    }).then(function () {
        if (state.run === run) {
            setPrintCardsBusy(false);
        }
    });
}

/* ---------------------------------------------------------------- Sharing */

// The iOS and Android builds use different sharing plugins, which register under different names.
function getPrintSharePlugin() {
    return (window.plugins && window.plugins.socialsharing) || window.SocialSharingPlugin || null;
}

// Saves to a folder in the app's cache, replacing the last PDF. Resolves to its file:// URL.
function savePrintPdf(blob, name) {
    var folder = 'print-cards';
    return new Promise(function (resolve, reject) {
        window.resolveLocalFileSystemURL(cordova.file.cacheDirectory, function (cache) {
            function save() {
                cache.getDirectory(folder, {create: true}, function (directory) {
                    directory.getFile(name, {create: true}, function (file) {
                        file.createWriter(function (writer) {
                            writer.onwrite = function () {
                                resolve(file.nativeURL || file.toURL());
                            };
                            writer.onerror = reject;
                            writer.write(blob);
                        }, reject);
                    }, reject);
                }, reject);
            }

            cache.getDirectory(folder, {create: false}, function (directory) {
                directory.removeRecursively(save, save);
            }, save);
        }, reject);
    });
}

// Opens the share sheet. Closing it without choosing anything also resolves.
function sharePrintPdf(blob, name) {
    var plugin = getPrintSharePlugin();
    if (!plugin || !window.cordova || !cordova.file || !cordova.file.cacheDirectory) {
        downloadPrintPdf(blob, name);
        return Promise.resolve();
    }
    return savePrintPdf(blob, name).then(function (url) {
        return new Promise(function (resolve, reject) {
            // Only the file: on iOS a message would be shared as a second item.
            plugin.shareWithOptions({files: [url]}, resolve, reject);
        });
    });
}

// For running the app in a browser, where there is no share sheet.
function downloadPrintPdf(blob, name) {
    var url = URL.createObjectURL(blob);
    var link = document.createElement('a');
    link.href = url;
    link.download = name;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(function () {
        URL.revokeObjectURL(url);
    }, 10000);
}
