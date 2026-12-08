/**
 * Print Cards: turns the user's memory cards into a printable PDF. No UI here, see renderPrintCards.js.
 *
 * 1. Data gathering: getPrintCardList, loadPrintCardImages
 * 2. Layout:         printCardsConfig, buildPrintLayoutConfig, layoutPrintCard, printCardFace
 * 3. PDF rendering:  renderPrintCardsPdf(cards, layoutConfig, onProgress) -> Promise of a PDF Blob
 *
 * Part 3 only uses what it is passed (plain JSON data), so a server endpoint can replace it later.
 * The layout values match the web app (lib/printCards/config.js there); keep the two in step.
 */

// Lengths are inches and font sizes are points, unless noted.
var printCardsConfig = {
    ptPerInch: 72,

    // Landscape (width x height), to suit the 3:2 card images. fileTag is used in the filename.
    presets: {
        business: {
            label: 'Business card (3.5 × 2 in)', fileTag: '3.5x2', width: 3.5, height: 2, padding: 0.06,
            refSize: {max: 16, min: 10}, verseSize: {max: 14, min: 9}, backRefSize: 10
        },
        index: {
            label: 'Index card (3 × 5 in)', fileTag: '3x5', width: 5, height: 3, padding: 0.12,
            refSize: {max: 24, min: 14}, verseSize: {max: 24, min: 12}, backRefSize: 13
        },
        postcard: {
            label: 'Postcard (4 × 6 in)', fileTag: '4x6', width: 6, height: 4, padding: 0.15,
            refSize: {max: 30, min: 16}, verseSize: {max: 30, min: 12}, backRefSize: 15
        },
        quarterLetter: {
            label: 'Quarter letter (4.25 × 5.5 in)', fileTag: '4.25x5.5', width: 5.5, height: 4.25, padding: 0.15,
            refSize: {max: 28, min: 16}, verseSize: {max: 28, min: 12}, backRefSize: 14,
            homeSheetMargin: 0 // four of these fill a Letter sheet exactly
        },
        largePostcard: {
            label: 'Large postcard (5 × 7 in)', fileTag: '5x7', width: 7, height: 5, padding: 0.18,
            refSize: {max: 36, min: 18}, verseSize: {max: 36, min: 12}, backRefSize: 17
        }
    },
    modes: {
        home: 'Home printer (Letter sheets with cut lines)',
        printShop: 'Print shop (one card per page, with bleed)'
    },
    // How the reader turns a card over. The printer's own setting is always "flip on long edge".
    turns: {
        sideways: 'Sideways, like a page',
        topToBottom: 'Top to bottom'
    },
    sides: {
        both: {label: 'Both sides', faces: ['front', 'back'], fileSuffix: ''},
        fronts: {label: 'Fronts only', faces: ['front'], fileSuffix: '-fronts'},
        backs: {label: 'Backs only', faces: ['back'], fileSuffix: '-backs'}
    },
    defaults: {preset: 'postcard', mode: 'home', turn: 'sideways', sides: 'both', cropMarks: false},

    bleed: 0.125,    // added outside the trim edge on print shop pages
    safeZone: 0.125, // kept clear inside the trim edge on every card
    cropMark: {gap: 0.03, strokePt: 0.5, color: '#000000'},
    sheet: {width: 8.5, height: 11, margin: 0.25}, // US Letter, portrait
    cutLine: {strokePt: 0.5, color: '#bbbbbb', dashPt: [4, 3]},

    // capHeight is a fraction of the font size, used to center text on its line.
    fonts: {
        verse: {family: 'PrintVerse', lineHeight: 1.25, capHeight: 0.65},
        reference: {family: 'PrintReference', lineHeight: 1.15, capHeight: 0.72}
    },
    front: {maxRefLines: 2, imageGap: 0.12, imageSideGap: 0.12},
    back: {footerGap: 0.08, footerLineHeight: 1.2, footerMinSize: 5},

    // Card images are only about 300 x 200 pixels, so don't enlarge them past this resolution.
    minImageDpi: 60,

    // Text shrinks by step until it fits a box slightly smaller than the real one.
    fit: {step: 0.5, widthSafety: 0.98, heightSafety: 0.95},
    colors: {text: '#000000', placeholderFill: '#eeeeee', placeholderText: '#777777'},

    buckets: {daily: 'Daily', frequent: 'Frequent', occasional: 'Occasional', seldom: 'Seldom'},
    groupings: {bucket: 'Review group', topic: 'Topic'},
    translations: {1: 'KJV', 2: 'NASB1995', 3: 'NIV', 4: 'NKJV', 5: 'ESV', 6: 'NLT'},

    manyCards: 100,          // warn above this many
    maxImagePixels: 1600,    // longest side; larger user photos are scaled down
    jpegQuality: 0.92,
    imageTimeoutMs: 20000
};

/* ---------------------------------------------------------------- 1. Data gathering */

function printCardImageId(id) {
    id = parseInt(id);
    return id > 0 ? id : null;
}

// On built-in cards the second image is the full picture, so it prints alone.
// Custom cards print both images when the user picked two different ones.
function pickPrintCardImages(verse, custom) {
    var first = printCardImageId(verse.picture_id);
    var second = printCardImageId(verse.secondImage);
    if (custom && first && second && first !== second) {
        return [first, second];
    }
    return _.compact([custom ? (first || second) : (second || first)]);
}

function cleanPrintText(text) {
    text = String(text || '').replace(/[​-‍⁠﻿­]/g, '').replace(/\s+/g, ' ').trim();
    return text.normalize ? text.normalize('NFC') : text;
}

function toPrintCard(verseIn, id, bucket) {
    var verse = _.clone(verseIn); // the stored verse must not change
    var custom = id >= mlConstants.userVersesStartingIndex;
    // generateReference compares these as numbers, but some verses store them as text
    verse.verse = parseInt(verse.verse);
    if (verse.verseEnd) {
        verse.verseEnd = parseInt(verse.verseEnd);
    }
    return {
        id: id,
        bucket: bucket,
        topic: cleanPrintText(verse.topic),
        reference: cleanPrintText(generateReference(verse)),
        verseText: cleanPrintText(verse.scripture),
        translation: printCardsConfig.translations[parseInt(verse.bible_id)] || '',
        imageIds: pickPrintCardImages(verse, custom)
    };
}

// The user's review cards, without image data.
function getPrintCardList() {
    var verseBucket = app.userPreferences.verseBucket || {};
    var seen = {};
    var cards = [];
    setupUpSearchArray(); // once here; getVerseById would rebuild it for every card
    _.forEach(_.keys(printCardsConfig.buckets), function (bucket) {
        _.forEach(verseBucket[bucket] || [], function (verseId) {
            var id = parseInt(verseId);
            var verse = allVerses[sortedVerses[id]];
            if (verse && !seen[id]) {
                seen[id] = true;
                cards.push(toPrintCard(verse, id, bucket));
            }
        });
    });
    return cards;
}

// [{key, label, cards}] in the order the cards are listed and printed.
function groupPrintCards(cards, groupBy) {
    var groups = {};
    if (groupBy !== 'topic') {
        return _.filter(_.map(_.keys(printCardsConfig.buckets), function (bucket) {
            return {
                key: bucket,
                label: printCardsConfig.buckets[bucket],
                cards: _.filter(cards, function (card) {
                    return card.bucket === bucket;
                })
            };
        }), function (group) {
            return group.cards.length > 0;
        });
    }
    // Users can type their own topics, so ones that differ only in case are combined.
    _.forEach(cards, function (card) {
        var key = 'topic:' + card.topic.toLowerCase();
        groups[key] = groups[key] || {key: key, label: card.topic || 'No topic', cards: []};
        groups[key].cards.push(card);
    });
    return _.values(groups).sort(function (a, b) {
        if ((a.key === 'topic:') !== (b.key === 'topic:')) {
            return a.key === 'topic:' ? 1 : -1; // "No topic" goes last
        }
        return a.label.localeCompare(b.label);
    });
}

function printTimeout(promise, message) {
    return new Promise(function (resolve, reject) {
        var timer = setTimeout(function () {
            reject(new Error(message + ' timed out'));
        }, printCardsConfig.imageTimeoutMs);
        promise.then(function (value) {
            clearTimeout(timer);
            resolve(value);
        }, function (err) {
            clearTimeout(timer);
            reject(err);
        });
    });
}

// iOS serves the app from file://, where a canvas that has drawn an image may refuse to export it.
// Reading the file as a data URL avoids that.
function readBundledPrintImage(path) {
    return new Promise(function (resolve, reject) {
        window.resolveLocalFileSystemURL(cordova.file.applicationDirectory + 'www/' + path, function (entry) {
            entry.file(function (file) {
                var reader = new FileReader();
                reader.onloadend = function () {
                    var result = String(reader.result || '');
                    if (result.indexOf(',') < 0) {
                        reject(new Error('could not read ' + path));
                        return;
                    }
                    resolve('data:image/webp;base64,' + result.substring(result.indexOf(',') + 1));
                };
                reader.readAsDataURL(file);
            }, reject);
        }, reject);
    });
}

function userPrintImageSource(content) {
    content = String(content || '').trim();
    return content.indexOf('data:') === 0 ? content : 'data:image/png;base64,' + content;
}

function getPrintImageSource(id) {
    var path = 'img/' + id + '.webp';
    if (id < mlConstants.userImagesStartingIndex) {
        if (app.os === 'ios' && window.cordova && cordova.file && window.resolveLocalFileSystemURL) {
            return readBundledPrintImage(path).catch(function () {
                return path;
            });
        }
        return Promise.resolve(path);
    }
    if (app.userImages[id]) {
        return Promise.resolve(userPrintImageSource(app.userImages[id]));
    }
    // Offline, getImage shows a dialog and never calls back.
    if (app.online !== true || !app.userPreferences.userId) {
        return Promise.reject(new Error('image ' + id + ' is not on this device'));
    }
    return new Promise(function (resolve, reject) {
        memlokServer.getImage(id, function (image) {
            resolve(userPrintImageSource(image));
        }, function () {
            reject(new Error('image ' + id + ' could not be downloaded'));
        });
    });
}

// Draws any image the device can show (WebP, transparent PNG...) onto white and returns a JPEG data URL.
function flattenPrintImage(src) {
    return new Promise(function (resolve, reject) {
        var img = new Image();
        img.onload = function () {
            var scale, canvas, context;
            try {
                scale = Math.min(1, printCardsConfig.maxImagePixels / Math.max(img.naturalWidth, img.naturalHeight));
                canvas = document.createElement('canvas');
                canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
                canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
                context = canvas.getContext('2d');
                context.fillStyle = '#ffffff';
                context.fillRect(0, 0, canvas.width, canvas.height);
                context.drawImage(img, 0, 0, canvas.width, canvas.height);
                resolve(canvas.toDataURL('image/jpeg', printCardsConfig.jpegQuality));
            } catch (err) {
                reject(err);
            }
        };
        img.onerror = function () {
            reject(new Error('image could not be decoded'));
        };
        img.src = src;
    });
}

// Resolves to copies of the cards with images: [dataURL], using null for an image that failed.
// cache ({id: dataURL}) is optional. Failures aren't cached, so they are tried again next time.
function loadPrintCardImages(cards, onProgress, cache) {
    var ids = _.uniq(_.flatten(_.map(cards, 'imageIds')));
    var loaded = cache || {};
    var chain = Promise.resolve();
    // One at a time: getImage shares a single loading spinner, and this keeps memory use low.
    _.forEach(ids, function (id, index) {
        chain = chain.then(function () {
            if (onProgress) {
                onProgress(index + 1, ids.length);
            }
            if (loaded[id]) {
                return;
            }
            return printTimeout(getPrintImageSource(id).then(flattenPrintImage), 'image ' + id)
                .then(function (dataURL) {
                    loaded[id] = dataURL;
                })
                .catch(function (err) {
                    mlConsoleLog('print image failed: ' + (err.message || JSON.stringify(err)));
                });
        });
    });
    return chain.then(function () {
        return _.map(cards, function (card) {
            return _.assign({}, card, {
                images: _.map(card.imageIds, function (id) {
                    return loaded[id] || null;
                })
            });
        });
    });
}

/* ---------------------------------------------------------------- 2. Layout */

// Everything the renderer needs to know, as plain data that could be sent to a server.
// options: {preset, mode, turn, sides, cropMarks}, all optional.
function buildPrintLayoutConfig(options) {
    var chosen = _.assign({}, printCardsConfig.defaults, options);
    return _.assign({}, _.pick(printCardsConfig, ['ptPerInch', 'bleed', 'safeZone', 'cropMark', 'sheet', 'cutLine',
        'fonts', 'front', 'back', 'minImageDpi', 'fit', 'colors']), {
        preset: printCardsConfig.presets[chosen.preset],
        mode: chosen.mode,
        turn: chosen.turn,
        // Print shops need both faces, in front/back order.
        faces: chosen.mode === 'home' ? printCardsConfig.sides[chosen.sides].faces : ['front', 'back'],
        cropMarks: chosen.mode === 'printShop' && chosen.cropMarks === true
    });
}

function newPrintDocument(options) {
    var doc = new window.jspdf.jsPDF(_.assign({unit: 'pt', compress: true}, options));
    _.forEach(printCardsConfig.fonts, function (font, key) {
        doc.addFileToVFS(font.family + '.ttf', printCardsFontData[key]);
        doc.addFont(font.family + '.ttf', font.family, 'normal');
    });
    return doc;
}

var printMeasurer = null;

// Measures with the same fonts the PDF embeds. fontKey is 'verse' or 'reference'.
function getPrintMeasurer() {
    var doc, metrics = {}, widths = {};
    if (!printMeasurer) {
        doc = newPrintDocument();
        _.forEach(printCardsConfig.fonts, function (font, key) {
            metrics[key] = doc.setFont(font.family, 'normal').getFont().metadata;
            widths[key] = {};
        });
        printMeasurer = {
            width: function (text, fontKey, size) {
                var cacheKey = '_' + text;
                if (widths[fontKey][cacheKey] === undefined) {
                    widths[fontKey][cacheKey] = metrics[fontKey].widthOfString(text, 1000, 0) / 1000;
                }
                return widths[fontKey][cacheKey] * size;
            },
            // Characters the font can't draw, such as Korean, Hebrew or emoji.
            missing: function (text, fontKey) {
                return _.uniq(_.filter(Array.from(text), function (character) {
                    return character.length > 1 || !metrics[fontKey].characterToGlyph(character.charCodeAt(0));
                }));
            }
        };
    }
    return printMeasurer;
}

// Wraps between words only. Returns null if one word is wider than the box.
function wrapPrintText(text, fontKey, size, maxWidth) {
    var measurer = getPrintMeasurer();
    var space = measurer.width(' ', fontKey, size);
    var lines = [], line = '', lineWidth = 0, tooWide = false;
    _.forEach(_.compact(text.split(' ')), function (word) {
        var width = measurer.width(word, fontKey, size);
        if (width > maxWidth) {
            tooWide = true;
        }
        if (line && lineWidth + space + width <= maxWidth) {
            line += ' ' + word;
            lineWidth += space + width;
        } else {
            if (line) {
                lines.push(line);
            }
            line = word;
            lineWidth = width;
        }
    });
    if (line) {
        lines.push(line);
    }
    return tooWide ? null : lines;
}

// Largest size from max down to min that fits. fits is false if even min is too big.
function fitPrintText(text, fontKey, box, range, config, maxLines) {
    var lineHeight = config.fonts[fontKey].lineHeight;
    var maxWidth = box.width * config.fit.widthSafety;
    var maxHeight = box.height * config.fit.heightSafety;
    var size, lines;
    for (size = range.max; size >= range.min; size -= config.fit.step) {
        lines = wrapPrintText(text, fontKey, size, maxWidth);
        if (lines && lines.length <= (maxLines || Infinity) && lines.length * size * lineHeight <= maxHeight) {
            return {size: size, lines: lines, fits: true};
        }
    }
    return {size: range.min, lines: wrapPrintText(text, fontKey, range.min, maxWidth) || [text], fits: false};
}

// Text sizes and line breaks for one card, in points. Images are not needed.
// problem is '' when the card can be printed, otherwise 'tooLong' or 'characters'.
function layoutPrintCard(card, config) {
    var measurer = getPrintMeasurer();
    var preset = config.preset;
    var inset = (config.safeZone + preset.padding) * config.ptPerInch;
    var box = {
        x: inset,
        y: inset,
        width: preset.width * config.ptPerInch - 2 * inset,
        height: preset.height * config.ptPerInch - 2 * inset
    };
    var footer = {text: card.reference + (card.translation ? ' · ' + card.translation : ''), size: preset.backRefSize};
    var ref = fitPrintText(card.reference, 'reference', box, preset.refSize, config, config.front.maxRefLines);
    var verse, verseHeight, missing, footerFits;

    while (footer.size > config.back.footerMinSize &&
        measurer.width(footer.text, 'reference', footer.size) > box.width * config.fit.widthSafety) {
        footer.size -= config.fit.step;
    }
    footerFits = measurer.width(footer.text, 'reference', footer.size) <= box.width;
    verseHeight = box.height - footer.size * config.back.footerLineHeight - config.back.footerGap * config.ptPerInch;
    verse = fitPrintText(card.verseText, 'verse', {width: box.width, height: verseHeight}, preset.verseSize, config);

    missing = _.union(measurer.missing(card.verseText, 'verse'), measurer.missing(footer.text, 'reference'));
    return {
        box: box,
        ref: ref,
        verse: verse,
        verseHeight: verseHeight,
        footer: footer,
        missing: missing,
        problem: missing.length ? 'characters' : (ref.fits && verse.fits && footerFits ? '' : 'tooLong')
    };
}

// Drawing instructions for one side of a card, in points from the card's top left corner.
// The PDF and the on-screen preview both draw these, so they always match.
// imageSizes: [{width, height} in pixels, or null for a missing image].
function printCardFace(side, layout, config, imageSizes) {
    var measurer = getPrintMeasurer();
    var box = layout.box;
    var items = [];

    function addLines(lines, fontKey, size, top, lineHeight, color) {
        _.forEach(lines, function (text, i) {
            var width = measurer.width(text, fontKey, size);
            items.push({
                type: 'text', text: text, font: fontKey, size: size, width: width,
                color: color || config.colors.text,
                x: box.x + (box.width - width) / 2,
                y: top + (i + 0.5) * size * lineHeight + size * config.fonts[fontKey].capHeight / 2 // baseline
            });
        });
    }

    function addFront() {
        var lineHeight = config.fonts.reference.lineHeight;
        var refHeight = layout.ref.lines.length * layout.ref.size * lineHeight;
        var gap = imageSizes.length ? config.front.imageGap * config.ptPerInch : 0;
        var sideGap = config.front.imageSideGap * config.ptPerInch;
        var maxWidth = (box.width - sideGap * (imageSizes.length - 1)) / imageSizes.length;
        var maxHeight = box.height - refHeight - gap;
        var drawn = _.map(imageSizes, function (size) {
            var pixels = size || {width: 300, height: 200};
            var scale = Math.min(maxWidth / pixels.width, maxHeight / pixels.height,
                config.ptPerInch / config.minImageDpi);
            return {width: pixels.width * scale, height: pixels.height * scale, missing: !size};
        });
        var rowHeight = _.reduce(drawn, function (max, image) {
            return Math.max(max, image.height);
        }, 0);
        var rowWidth = _.reduce(drawn, function (sum, image) {
            return sum + image.width;
        }, sideGap * Math.max(0, drawn.length - 1));
        var top = box.y + (box.height - rowHeight - gap - refHeight) / 2;
        var x = box.x + (box.width - rowWidth) / 2;

        _.forEach(drawn, function (image, i) {
            var y = top + (rowHeight - image.height) / 2;
            var label = 'Image unavailable', labelSize = 8, labelWidth;
            if (image.missing) {
                labelWidth = measurer.width(label, 'reference', labelSize);
                items.push({
                    type: 'rect', x: x, y: y, width: image.width, height: image.height,
                    color: config.colors.placeholderFill
                });
                items.push({
                    type: 'text', text: label, font: 'reference', size: labelSize, width: labelWidth,
                    color: config.colors.placeholderText,
                    x: x + (image.width - labelWidth) / 2, y: y + image.height / 2 + 3
                });
            } else {
                items.push({type: 'image', index: i, x: x, y: y, width: image.width, height: image.height});
            }
            x += image.width + sideGap;
        });
        addLines(layout.ref.lines, 'reference', layout.ref.size, top + rowHeight + gap, lineHeight);
    }

    function addBack() {
        var lineHeight = config.fonts.verse.lineHeight;
        var verseTop = box.y + (layout.verseHeight - layout.verse.lines.length * layout.verse.size * lineHeight) / 2;
        var footerHeight = layout.footer.size * config.back.footerLineHeight;
        addLines(layout.verse.lines, 'verse', layout.verse.size, verseTop, lineHeight);
        addLines([layout.footer.text], 'reference', layout.footer.size, box.y + box.height - footerHeight,
            config.back.footerLineHeight);
    }

    if (side === 'front') {
        addFront();
    } else {
        addBack();
    }
    return items;
}

// How cards tile a Letter sheet, in inches. Cards are turned 90 degrees when that fits more.
function printSheetLayout(config) {
    var preset = config.preset, sheet = config.sheet;
    var margin = preset.homeSheetMargin === undefined ? sheet.margin : preset.homeSheetMargin;
    var options = _.map([false, true], function (rotated) {
        var cellWidth = rotated ? preset.height : preset.width;
        var cellHeight = rotated ? preset.width : preset.height;
        var cols = Math.floor((sheet.width - 2 * margin + 1e-9) / cellWidth);
        var rows = Math.floor((sheet.height - 2 * margin + 1e-9) / cellHeight);
        return {
            rotated: rotated, cellWidth: cellWidth, cellHeight: cellHeight,
            cols: cols, rows: rows, perSheet: cols * rows,
            originX: (sheet.width - cols * cellWidth) / 2,
            originY: (sheet.height - rows * cellHeight) / 2
        };
    });
    return options[1].perSheet > options[0].perSheet ? options[1] : options[0];
}

function printFileName(options, date) {
    var chosen = _.assign({}, printCardsConfig.defaults, options);
    var suffix = chosen.mode === 'home' ? printCardsConfig.sides[chosen.sides].fileSuffix : '';
    return 'memlok-cards-' + printCardsConfig.presets[chosen.preset].fileTag + '-' +
        moment(date).format('YYYY-MM-DD') + suffix + '.pdf';
}

/* ---------------------------------------------------------------- 3. PDF rendering */

// cards: [{reference, verseText, translation, images: [dataURL or null]}]
// layoutConfig: from buildPrintLayoutConfig
// onProgress(done, total) is optional. If it returns false, rendering stops and the promise rejects.
function renderPrintCardsPdf(cards, layoutConfig, onProgress) {
    var config = layoutConfig;
    var pt = config.ptPerInch;
    var cardWidth = config.preset.width * pt;
    var cardHeight = config.preset.height * pt;
    var home = config.mode === 'home';
    var sheet = printSheetLayout(config);
    var perPage = home ? sheet.perSheet : 1;
    var bleed = config.bleed * pt;
    var pageWidth = home ? config.sheet.width * pt : cardWidth + 2 * bleed;
    var pageHeight = home ? config.sheet.height * pt : cardHeight + 2 * bleed;
    var format = {format: [pageWidth, pageHeight], orientation: pageWidth > pageHeight ? 'landscape' : 'portrait'};
    var pages = [];
    var total = 0, done = 0, doc;

    // Draws one card side centered on (centerX, centerY), turned clockwise by degrees.
    function drawFace(side, card, centerX, centerY, degrees) {
        var sizes = _.map(card.images, function (image) {
            return image ? _.pick(doc.getImageProperties(image), ['width', 'height']) : null;
        });
        var left = centerX - cardWidth / 2;
        var top = centerY - cardHeight / 2;
        var angle = -degrees * Math.PI / 180;
        var cos = Math.round(Math.cos(angle)), sin = Math.round(Math.sin(angle)); // only multiples of 90
        var pdfY = pageHeight - centerY; // PDF coordinates start at the bottom

        doc.saveGraphicsState();
        if (degrees % 360 !== 0) {
            doc.setCurrentTransformationMatrix(new doc.Matrix(cos, sin, -sin, cos,
                centerX - cos * centerX + sin * pdfY, pdfY - sin * centerX - cos * pdfY));
        }
        _.forEach(printCardFace(side, layoutPrintCard(card, config), config, sizes), function (item) {
            if (item.type === 'text') {
                doc.setFont(config.fonts[item.font].family, 'normal');
                doc.setFontSize(item.size);
                doc.setTextColor(item.color);
                doc.text(item.text, left + item.x, top + item.y);
            } else if (item.type === 'rect') {
                doc.setFillColor(item.color);
                doc.rect(left + item.x, top + item.y, item.width, item.height, 'F');
            } else {
                doc.addImage(card.images[item.index], 'JPEG', left + item.x, top + item.y, item.width, item.height);
            }
        });
        doc.restoreGraphicsState();
    }

    function drawCutLines() {
        var i, position;
        doc.setDrawColor(config.cutLine.color);
        doc.setLineWidth(config.cutLine.strokePt);
        doc.setLineDashPattern(config.cutLine.dashPt, 0);
        for (i = 0; i <= sheet.cols; i++) {
            position = (sheet.originX + i * sheet.cellWidth) * pt;
            doc.line(position, 0, position, pageHeight);
        }
        for (i = 0; i <= sheet.rows; i++) {
            position = (sheet.originY + i * sheet.cellHeight) * pt;
            doc.line(0, position, pageWidth, position);
        }
        doc.setLineDashPattern([], 0);
    }

    // Short marks in the bleed area that stop before the trim edge.
    function drawCropMarks() {
        var length = bleed - config.cropMark.gap * pt;
        doc.setDrawColor(config.cropMark.color);
        doc.setLineWidth(config.cropMark.strokePt);
        _.forEach([bleed, bleed + cardWidth], function (x) {
            doc.line(x, 0, x, length);
            doc.line(x, pageHeight - length, x, pageHeight);
        });
        _.forEach([bleed, bleed + cardHeight], function (y) {
            doc.line(0, y, length, y);
            doc.line(pageWidth - length, y, pageWidth, y);
        });
    }

    function drawCard(page, card, index) {
        var isBack = page.side === 'back';
        var turned = isBack && config.turn === 'topToBottom' ? 180 : 0;
        var row, col;
        if (!home) {
            drawFace(page.side, card, pageWidth / 2, pageHeight / 2, turned);
            return;
        }
        row = Math.floor(index / sheet.cols);
        col = index % sheet.cols;
        if (isBack) {
            col = sheet.cols - 1 - col; // mirrored, so each back lands behind its front
        }
        drawFace(page.side, card,
            (sheet.originX + (col + 0.5) * sheet.cellWidth) * pt,
            (sheet.originY + (row + 0.5) * sheet.cellHeight) * pt,
            (sheet.rotated ? (isBack ? -90 : 90) : 0) + turned);
    }

    // Lets the screen update and respond between cards.
    function pause() {
        return new Promise(function (resolve) {
            setTimeout(resolve, 0);
        });
    }

    _.forEach(_.chunk(cards, perPage), function (group) {
        _.forEach(config.faces, function (side) {
            pages.push({side: side, cards: group});
            total += group.length;
        });
    });

    return pages.reduce(function (chain, page, pageIndex) {
        chain = chain.then(function () {
            if (pageIndex > 0) {
                doc.addPage(format.format, format.orientation);
            }
        });
        _.forEach(page.cards, function (card, index) {
            chain = chain.then(function () {
                drawCard(page, card, index);
                done++;
                if (onProgress && onProgress(done, total) === false) {
                    throw new Error('cancelled');
                }
                return pause();
            });
        });
        return chain.then(function () {
            if (home) {
                drawCutLines();
            } else if (config.cropMarks) {
                drawCropMarks();
            }
        });
    }, pause().then(function () {
        doc = newPrintDocument(format);
        doc.setProperties({title: 'Memory cards', creator: 'MemLok'});
        // Asks PDF viewers not to shrink the page, which would change the card size.
        doc.viewerPreferences({PrintScaling: 'None'});
    })).then(function () {
        return doc.output('blob');
    });
}
