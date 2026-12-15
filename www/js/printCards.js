/**
 * Print MemLok cards as a double-sided PDF.
 *
 * Odd pages hold the picture sides, even pages the verse sides. Each back page
 * is the mirror of its front page (columns reversed) so the two line up when
 * the PDF is printed double-sided, "flip on long edge". Pages are always
 * portrait; cards are turned 90 degrees when that fits more on a sheet.
 *
 * The PDF is built here (each page drawn on a canvas, JPEG-encoded, wrapped in
 * a small PDF writer), so no plugin is needed. It is handed to the share sheet
 * on iOS, opened in the PDF viewer on Android, and saved and opened on the NW.js desktop.
 */

var printCardSizes = [
    {key: 'business', w: 3.5, h: 2},
    {key: 'index', w: 5, h: 3},
    {key: 'postcard', w: 6, h: 4},
    {key: 'quarter', w: 5.5, h: 4.25},
    {key: 'large', w: 7, h: 5}
];

var printCardPapers = {
    letter: {w: 8.5, h: 11},
    a4: {w: 8.27, h: 11.69}
};

var printCardConst = {
    dpi: 300,
    margin: 0.4,           // inches kept clear at the sheet edge (inkjets often need ~0.3)
    contentInset: 0.15,    // inches kept clear inside each card (printer drift)
    tiledInset: 0.3,       // inset when cards tile the sheet edge to edge
    minFontPt: 7,
    coloringMargin: 0.5,   // inches kept clear at the edge of a coloring page
    coloringPicture: 0.72, // share of a coloring page's height used by the picture
    settingsKey: 'printCardSettings'
};

var printCardState = {
    source: 'all',
    cardId: null,
    topic: null,           // {name, verses} when opened from a topic's verse list
    cardImage: null,       // {id, src}: the picture on screen when one card is printed from a verse list
    selected: {}
};

function printCardsSettings() {
    var settings = null;
    try {
        settings = JSON.parse(localStorage.getItem(printCardConst.settingsKey));
    } catch (e) {
        settings = null;
    }
    settings = settings || {};
    return {
        size: _.find(printCardSizes, {key: settings.size}) ? settings.size : 'business',
        paper: printCardPapers[settings.paper] ? settings.paper : 'letter',
        cropMarks: settings.cropMarks !== false,
        kind: settings.kind === 'coloring' ? 'coloring' : 'cards'
    };
}

function printCardsSaveSettings(settings) {
    localStorage.setItem(printCardConst.settingsKey, JSON.stringify(settings));
}

/**
 * Work out where the cards go on a sheet. Returns the slots in inches for the
 * front page; the back page uses printCardsMirrorSlot on each one.
 */
function printCardsLayout(sizeKey, paperKey) {
    var size = _.find(printCardSizes, {key: sizeKey});
    var paper = printCardPapers[paperKey];
    var eps = 0.001;
    var best = null;

    function tryLayout(rotated, margin) {
        var slotW = rotated ? size.h : size.w;
        var slotH = rotated ? size.w : size.h;
        var cols = Math.floor((paper.w - 2 * margin + eps) / slotW);
        var rows = Math.floor((paper.h - 2 * margin + eps) / slotH);
        var tiled = margin === 0;
        if (tiled && (Math.abs(cols * slotW - paper.w) > eps || Math.abs(rows * slotH - paper.h) > eps)) {
            return; // edge to edge only when the cards exactly tile the sheet
        }
        if (cols < 1 || rows < 1) {
            return;
        }
        var count = cols * rows;
        if (!best || count > best.count || (count === best.count && !rotated && best.rotated)) {
            best = {
                rotated: rotated, tiled: tiled, cols: cols, rows: rows, count: count,
                slotW: slotW, slotH: slotH,
                x0: (paper.w - cols * slotW) / 2,
                y0: (paper.h - rows * slotH) / 2
            };
        }
    }

    [false, true].forEach(function (rotated) {
        tryLayout(rotated, printCardConst.margin);
        tryLayout(rotated, 0);
    });

    best.size = size;
    best.paper = paper;
    best.pageW = paper.w;
    best.pageH = paper.h;
    best.slots = [];
    for (var r = 0; r < best.rows; r++) {
        for (var c = 0; c < best.cols; c++) {
            best.slots.push({x: best.x0 + c * best.slotW, y: best.y0 + r * best.slotH, w: best.slotW, h: best.slotH});
        }
    }
    return best;
}

// Long-edge duplex: the point behind (x, y) on the front is (pageW - x, y).
function printCardsMirrorSlot(slot, layout) {
    return {x: layout.pageW - slot.x - slot.w, y: slot.y, w: slot.w, h: slot.h};
}

// getVerseById rebuilds the whole verse array on every call; build it once and index into it.
function printCardsVerse(id) {
    id = parseInt(id);
    var verse = allVerses[sortedVerses[id]];
    if (!verse && printCardState.topic) {
        verse = _.find(printCardState.topic.verses, function (topicVerse) {
            return parseInt(topicVerse.id) === id;
        });
    }
    // A verse printed from a topic or word search list may only be in that list.
    if (!verse && app.chooseVerseList) {
        verse = _.find(app.chooseVerseList, function (listVerse) {
            return parseInt(listVerse.id) === id;
        });
    }
    return verse;
}

function printCardsBucketIds(source) {
    var bucket = (app.userPreferences && app.userPreferences.verseBucket) || {};
    var ids;
    if (source === 'all') {
        ids = [].concat(bucket.daily || [], bucket.frequent || [], bucket.occasional || [], bucket.seldom || []);
    } else if (source === 'card') {
        ids = printCardState.cardId ? [printCardState.cardId] : [];
    } else if (source === 'topic') {
        ids = printCardState.topic ? _.map(printCardState.topic.verses, 'id') : [];
    } else {
        ids = bucket[source] || [];
    }
    return _.uniq(ids.map(function (id) {
        return parseInt(id);
    })).filter(function (id) {
        return !!printCardsVerse(id);
    });
}

function printCardsVerseVersion(verse) {
    var bibleId = parseInt(verse.bible_id);
    if (bibleId > 0 && mlConstants.bgversions[bibleId]) {
        return mlConstants.bgversions[bibleId];
    }
    return verse.version || '';
}

function printCardsImageSrc(verse) {
    var shown = printCardState.cardImage;
    if (printCardState.source === 'card' && shown && shown.id === parseInt(verse.id)) {
        return shown.src;
    }
    var pictureId = parseInt(verse.picture_id);
    if (verse.secondImage && verse.secondImage !== '0') {
        pictureId = parseInt(verse.secondImage);
    }
    if (!pictureId) {
        pictureId = 1000;
    }
    if (pictureId >= mlConstants.userImagesStartingIndex) {
        if (!app.userImages || !app.userImages[pictureId]) {
            return null;
        }
        if (pictureId < mlConstants.userImagesStartingIndexWebp) {
            return 'data:image/png;base64,' + app.userImages[pictureId];
        }
        return 'data:image/webp;base64,' + app.userImages[pictureId];
    }
    return 'img/' + pictureId + '.webp';
}

// User pictures not yet downloaded are fetched one at a time before printing.
function printCardsFetchUserImages(verses, done) {
    var missing = _.uniq(verses.map(function (verse) {
        return parseInt(verse.picture_id);
    }).filter(function (pictureId) {
        return pictureId >= mlConstants.userImagesStartingIndex && (!app.userImages || !app.userImages[pictureId]);
    }));

    function next() {
        // getImage calls neither callback when offline or signed out, so stop here then.
        if (missing.length === 0 || app.online !== true || !app.userPreferences.userId) {
            done();
            return;
        }
        var pictureId = missing.shift();
        memlokServer.getImage(pictureId, next, next);
    }

    next();
}

function printCardsLoadImage(src) {
    return new Promise(function (resolve) {
        if (!src) {
            resolve(null);
            return;
        }
        var image = new Image();
        image.onload = function () {
            resolve(image);
        };
        image.onerror = function () {
            resolve(null);
        };
        image.src = src;
    });
}

function printCardsWrapLines(ctx, text, maxWidth) {
    var lines = [];
    String(text).split(/\r?\n/).forEach(function (paragraph) {
        var words = paragraph.split(/\s+/).filter(function (word) {
            return word.length > 0;
        });
        var line = '';
        words.forEach(function (word) {
            var test = line ? line + ' ' + word : word;
            if (line && ctx.measureText(test).width > maxWidth) {
                lines.push(line);
                line = word;
            } else {
                line = test;
            }
        });
        lines.push(line);
    });
    return lines;
}

// Draws the verse side in a box of w x h px with its top-left at (0, 0).
// Returns false when the verse had to be cut short. maxFontPt (optional) is the size to start shrinking from.
function printCardsDrawText(ctx, verse, w, h, inset, maxFontPt) {
    var pxPerPt = printCardConst.dpi / 72;
    var reference = generateReference(verse);
    var version = printCardsVerseVersion(verse);
    var heading = version ? reference + ' (' + version + ')' : reference;
    var scripture = _.trim(verse.scripture || '');
    var topic = _.trim(verse.topic || '');
    var boxW = w - 2 * inset;
    var boxH = h - 2 * inset;
    var fontPt = maxFontPt || Math.min(16, Math.max(9, h / printCardConst.dpi * 5));
    var fits = false;
    var lines, lineH, headH, topicH, total;
    var family = 'Georgia, "Times New Roman", serif';

    for (; fontPt >= printCardConst.minFontPt; fontPt -= 0.5) {
        var px = fontPt * pxPerPt;
        ctx.font = px + 'px ' + family;
        lines = printCardsWrapLines(ctx, scripture, boxW);
        lineH = px * 1.25;
        headH = px * 1.6;
        topicH = topic ? px * 1.4 : 0;
        total = headH + lines.length * lineH + topicH;
        if (total <= boxH) {
            fits = true;
            break;
        }
    }
    if (!fits) {
        fontPt = printCardConst.minFontPt;
        var minPx = fontPt * pxPerPt;
        ctx.font = minPx + 'px ' + family;
        lines = printCardsWrapLines(ctx, scripture, boxW);
        lineH = minPx * 1.25;
        headH = minPx * 1.6;
        topicH = topic ? minPx * 1.4 : 0;
        var maxLines = Math.max(1, Math.floor((boxH - headH - topicH) / lineH));
        lines = lines.slice(0, maxLines);
        lines[lines.length - 1] = lines[lines.length - 1] + ' …';
        total = headH + lines.length * lineH + topicH;
    }

    var fontPx = fontPt * pxPerPt;
    var y = inset + (boxH - total) / 2;
    ctx.fillStyle = '#000000';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';

    ctx.font = 'bold ' + fontPx + 'px ' + family;
    ctx.fillText(heading, w / 2, y, boxW);
    y += headH;

    ctx.font = fontPx + 'px ' + family;
    lines.forEach(function (line) {
        ctx.fillText(line, w / 2, y, boxW);
        y += lineH;
    });

    if (topic) {
        ctx.font = 'italic ' + (fontPx * 0.85) + 'px ' + family;
        ctx.fillStyle = '#555555';
        ctx.fillText(topic, w / 2, y + fontPx * 0.4, boxW);
    }
    return fits;
}

// Draws the picture side, scaled to fit, in a box of w x h px.
function printCardsDrawPicture(ctx, image, w, h, inset) {
    var boxW = w - 2 * inset;
    var boxH = h - 2 * inset;
    if (!image) {
        ctx.fillStyle = '#888888';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = (10 * printCardConst.dpi / 72) + 'px sans-serif';
        ctx.fillText(printCardProperties.pictureMissing, w / 2, h / 2, boxW);
        return;
    }
    var scale = Math.min(boxW / image.naturalWidth, boxH / image.naturalHeight);
    var drawW = image.naturalWidth * scale;
    var drawH = image.naturalHeight * scale;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(image, (w - drawW) / 2, (h - drawH) / 2, drawW, drawH);
}

/**
 * Draws one card side into slot (inches). Card content is laid out in the
 * card's own landscape frame and turned into the slot when the layout is
 * rotated: +90 degrees on the front, -90 on the back, so both sides read
 * upright when the cut card is turned over left to right.
 */
function printCardsDrawSlot(ctx, slot, layout, isBack, drawContent) {
    var dpi = printCardConst.dpi;
    var cardW = layout.size.w * dpi;
    var cardH = layout.size.h * dpi;
    var inset = (layout.tiled ? printCardConst.tiledInset : printCardConst.contentInset) * dpi;
    ctx.save();
    ctx.translate((slot.x + slot.w / 2) * dpi, (slot.y + slot.h / 2) * dpi);
    if (layout.rotated) {
        ctx.rotate((isBack ? -1 : 1) * Math.PI / 2);
    }
    ctx.translate(-cardW / 2, -cardH / 2);
    var result = drawContent(cardW, cardH, inset);
    ctx.restore();
    return result;
}

// Crop marks sit outside the card grid, on the cut lines, so they don't print on cards.
function printCardsDrawCropMarks(ctx, layout) {
    var dpi = printCardConst.dpi;
    var cutsX = [], cutsY = [], i;
    for (i = 0; i <= layout.cols; i++) {
        cutsX.push(layout.x0 + i * layout.slotW);
    }
    for (i = 0; i <= layout.rows; i++) {
        cutsY.push(layout.y0 + i * layout.slotH);
    }
    var gridRight = layout.x0 + layout.cols * layout.slotW;
    var gridBottom = layout.y0 + layout.rows * layout.slotH;
    var gap = 0.06, len = 0.2;

    ctx.strokeStyle = '#777777';
    ctx.lineWidth = 0.5 * dpi / 72;
    ctx.beginPath();

    function line(x1, y1, x2, y2) {
        ctx.moveTo(x1 * dpi, y1 * dpi);
        ctx.lineTo(x2 * dpi, y2 * dpi);
    }

    if (layout.tiled) {
        // Cards meet the sheet edge: mark only the inner cut lines, at the edges.
        cutsX.slice(1, -1).forEach(function (x) {
            line(x, 0.12, x, 0.3);
            line(x, layout.pageH - 0.3, x, layout.pageH - 0.12);
        });
        cutsY.slice(1, -1).forEach(function (y) {
            line(0.12, y, 0.3, y);
            line(layout.pageW - 0.3, y, layout.pageW - 0.12, y);
        });
    } else {
        var topLen = Math.min(len, layout.y0 - gap - 0.05);
        var sideLen = Math.min(len, layout.x0 - gap - 0.05);
        if (topLen > 0.03) {
            cutsX.forEach(function (x) {
                line(x, layout.y0 - gap - topLen, x, layout.y0 - gap);
                line(x, gridBottom + gap, x, gridBottom + gap + topLen);
            });
        }
        if (sideLen > 0.03) {
            cutsY.forEach(function (y) {
                line(layout.x0 - gap - sideLen, y, layout.x0 - gap, y);
                line(gridRight + gap, y, gridRight + gap + sideLen, y);
            });
        }
    }
    ctx.stroke();
}

function printCardsDataUrlToBytes(dataUrl) {
    var binary = atob(dataUrl.substring(dataUrl.indexOf(',') + 1));
    var bytes = new Uint8Array(binary.length);
    for (var i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
}

/**
 * Minimal PDF writer: one full-page JPEG per page.
 * pages: [{jpeg: Uint8Array, pxW, pxH}], page size in inches.
 */
function printCardsBuildPdf(pages, pageWIn, pageHIn) {
    var chunks = [];
    var offsets = [];
    var length = 0;
    var ptW = (pageWIn * 72).toFixed(2);
    var ptH = (pageHIn * 72).toFixed(2);

    function ascii(text) {
        var bytes = new Uint8Array(text.length);
        for (var i = 0; i < text.length; i++) {
            bytes[i] = text.charCodeAt(i) & 0xff;
        }
        return bytes;
    }

    function add(part) {
        var bytes = typeof part === 'string' ? ascii(part) : part;
        chunks.push(bytes);
        length += bytes.length;
    }

    function startObject(num) {
        offsets[num] = length;
        add(num + ' 0 obj\n');
    }

    // Objects: 1 catalog, 2 pages, then 3 per page (page, content, image).
    var kids = pages.map(function (page, i) {
        return (3 + i * 3) + ' 0 R';
    });
    add('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
    startObject(1);
    add('<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
    startObject(2);
    add('<< /Type /Pages /Kids [' + kids.join(' ') + '] /Count ' + pages.length + ' >>\nendobj\n');

    pages.forEach(function (page, i) {
        var pageNum = 3 + i * 3;
        var contentNum = pageNum + 1;
        var imageNum = pageNum + 2;
        var content = 'q ' + ptW + ' 0 0 ' + ptH + ' 0 0 cm /Im0 Do Q\n';

        startObject(pageNum);
        add('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + ptW + ' ' + ptH + '] ' +
            '/Resources << /XObject << /Im0 ' + imageNum + ' 0 R >> >> /Contents ' + contentNum + ' 0 R >>\nendobj\n');

        startObject(contentNum);
        add('<< /Length ' + content.length + ' >>\nstream\n' + content + 'endstream\nendobj\n');

        startObject(imageNum);
        add('<< /Type /XObject /Subtype /Image /Width ' + page.pxW + ' /Height ' + page.pxH +
            ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + page.jpeg.length + ' >>\nstream\n');
        add(page.jpeg);
        add('\nendstream\nendobj\n');
    });

    var objectCount = 3 + pages.length * 3;
    var xrefAt = length;
    var xref = 'xref\n0 ' + objectCount + '\n0000000000 65535 f \n';
    for (var n = 1; n < objectCount; n++) {
        xref += ('0000000000' + offsets[n]).slice(-10) + ' 00000 n \n';
    }
    add(xref);
    add('trailer\n<< /Size ' + objectCount + ' /Root 1 0 R >>\nstartxref\n' + xrefAt + '\n%%EOF\n');

    var pdf = new Uint8Array(length);
    var at = 0;
    chunks.forEach(function (bytes) {
        pdf.set(bytes, at);
        at += bytes.length;
    });
    return pdf;
}

/**
 * Builds the PDF for the given verse ids. Resolves with
 * {pdf: Uint8Array, sheets, pages, overflow: [references cut short]}.
 */
function printCardsCreatePdf(verseIds, settings) {
    var layout = printCardsLayout(settings.size, settings.paper);
    var dpi = printCardConst.dpi;
    var verses = verseIds.map(printCardsVerse).filter(function (verse) {
        return !!verse;
    });
    var canvas = document.createElement('canvas');
    canvas.width = Math.round(layout.pageW * dpi);
    canvas.height = Math.round(layout.pageH * dpi);
    var ctx = canvas.getContext('2d');
    var pages = [];
    var overflow = [];
    var sheets = _.chunk(verses, layout.count);

    function finishPage() {
        if (settings.cropMarks) {
            printCardsDrawCropMarks(ctx, layout);
        }
        pages.push({
            jpeg: printCardsDataUrlToBytes(canvas.toDataURL('image/jpeg', 0.9)),
            pxW: canvas.width,
            pxH: canvas.height
        });
    }

    function clearPage() {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    return sheets.reduce(function (previous, sheetVerses) {
        return previous.then(function () {
            return Promise.all(sheetVerses.map(function (verse) {
                return printCardsLoadImage(printCardsImageSrc(verse));
            }));
        }).then(function (images) {
            // Front: pictures.
            clearPage();
            sheetVerses.forEach(function (verse, i) {
                printCardsDrawSlot(ctx, layout.slots[i], layout, false, function (w, h, inset) {
                    printCardsDrawPicture(ctx, images[i], w, h, inset);
                });
            });
            finishPage();

            // Back: verses, mirrored.
            clearPage();
            sheetVerses.forEach(function (verse, i) {
                var slot = printCardsMirrorSlot(layout.slots[i], layout);
                var fits = printCardsDrawSlot(ctx, slot, layout, true, function (w, h, inset) {
                    return printCardsDrawText(ctx, verse, w, h, inset);
                });
                if (fits === false) {
                    overflow.push(generateReference(verse));
                }
            });
            finishPage();
        });
    }, Promise.resolve()).then(function () {
        return {
            pdf: printCardsBuildPdf(pages, layout.pageW, layout.pageH),
            sheets: sheets.length,
            pages: pages.length,
            overflow: overflow
        };
    });
}

/* ---------- Coloring pages ---------- */

/**
 * Turns a color picture into black outlines on white, drawWPx x drawHPx.
 * The picture is enlarged and softened first so the lines come out smooth,
 * then edges (Sobel) and very dark areas become black.
 */
function printCardsColoringOutline(image, drawWPx, drawHPx) {
    var w = Math.max(1, Math.round(drawWPx));
    var h = Math.max(1, Math.round(drawHPx));
    var scale = Math.max(1, w / image.naturalWidth);
    var canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    var ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.filter = 'blur(' + (scale * 0.6).toFixed(1) + 'px)';
    ctx.drawImage(image, 0, 0, w, h);
    ctx.filter = 'none';

    var imageData = ctx.getImageData(0, 0, w, h);
    var px = imageData.data;
    var gray = new Float32Array(w * h);
    var i, x, y;
    for (i = 0; i < w * h; i++) {
        gray[i] = 0.299 * px[i * 4] + 0.587 * px[i * 4 + 1] + 0.114 * px[i * 4 + 2];
    }
    for (y = 0; y < h; y++) {
        for (x = 0; x < w; x++) {
            var k = y * w + x;
            var value = 255;
            if (x > 0 && y > 0 && x < w - 1 && y < h - 1) {
                var gx = -gray[k - w - 1] - 2 * gray[k - 1] - gray[k + w - 1] +
                    gray[k - w + 1] + 2 * gray[k + 1] + gray[k + w + 1];
                var gy = -gray[k - w - 1] - 2 * gray[k - w] - gray[k - w + 1] +
                    gray[k + w - 1] + 2 * gray[k + w] + gray[k + w + 1];
                if (Math.sqrt(gx * gx + gy * gy) / scale > 70 || gray[k] < 60) {
                    value = 0;
                }
            }
            px[k * 4] = px[k * 4 + 1] = px[k * 4 + 2] = value;
            px[k * 4 + 3] = 255;
        }
    }
    ctx.putImageData(imageData, 0, 0);
    return canvas;
}

/**
 * Builds one landscape page per verse: the picture as an outline to color,
 * with the verse and reference below. Resolves like printCardsCreatePdf.
 */
function printCardsCreateColoringPdf(verseIds, settings) {
    var paper = printCardPapers[settings.paper];
    var pageW = paper.h;
    var pageH = paper.w;
    var dpi = printCardConst.dpi;
    var margin = printCardConst.coloringMargin;
    var verses = verseIds.map(printCardsVerse).filter(function (verse) {
        return !!verse;
    });
    var canvas = document.createElement('canvas');
    canvas.width = Math.round(pageW * dpi);
    canvas.height = Math.round(pageH * dpi);
    var ctx = canvas.getContext('2d');
    var pages = [];
    var overflow = [];
    var boxW = (pageW - 2 * margin) * dpi;
    var boxH = (pageH - 2 * margin) * dpi;
    var pictureH = boxH * printCardConst.coloringPicture;

    return verses.reduce(function (previous, verse) {
        return previous.then(function () {
            return printCardsLoadImage(printCardsImageSrc(verse));
        }).then(function (image) {
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.translate(margin * dpi, margin * dpi);

            if (image) {
                var scale = Math.min(boxW / image.naturalWidth, pictureH / image.naturalHeight);
                var drawW = image.naturalWidth * scale;
                var drawH = image.naturalHeight * scale;
                ctx.drawImage(printCardsColoringOutline(image, drawW, drawH),
                    (boxW - drawW) / 2, (pictureH - drawH) / 2);
            } else {
                printCardsDrawPicture(ctx, null, boxW, pictureH, 0);
            }

            ctx.translate(0, pictureH);
            if (printCardsDrawText(ctx, verse, boxW, boxH - pictureH, 0, 24) === false) {
                overflow.push(generateReference(verse));
            }
            pages.push({
                jpeg: printCardsDataUrlToBytes(canvas.toDataURL('image/jpeg', 0.9)),
                pxW: canvas.width,
                pxH: canvas.height
            });
        });
    }, Promise.resolve()).then(function () {
        return {
            pdf: printCardsBuildPdf(pages, pageW, pageH),
            sheets: pages.length,
            pages: pages.length,
            overflow: overflow
        };
    });
}

function printCardsIsDesktop() {
    return (typeof buildConfig !== 'undefined' && buildConfig.desktop === true) || app.desktop === true;
}

// Writes bytes to cordova.file.cacheDirectory in 512 KB pieces, so no single
// message across the Cordova bridge is large. Calls done(err, nativeFileUrl).
function printCardsWriteCacheFile(bytes, fileName, done) {
    var chunkSize = 512 * 1024;
    window.resolveLocalFileSystemURL(cordova.file.cacheDirectory, function (dirEntry) {
        dirEntry.getFile(fileName, {create: true, exclusive: false}, function (fileEntry) {
            fileEntry.createWriter(function (writer) {
                var offset = 0;
                writer.onerror = function (e) {
                    done(e && e.target && e.target.error ? e.target.error : e);
                };
                writer.onwriteend = function () {
                    if (offset >= bytes.length) {
                        done(null, fileEntry.nativeURL || fileEntry.toURL());
                        return;
                    }
                    writeNext();
                };

                function writeNext() {
                    var end = Math.min(offset + chunkSize, bytes.length);
                    var piece = new Blob([bytes.subarray(offset, end)], {type: 'application/pdf'});
                    offset = end;
                    writer.write(piece);
                }

                writeNext();
            }, done);
        }, done);
    }, done);
}

function printCardsErrorText(err) {
    if (!err) {
        return '';
    }
    if (typeof err === 'string') {
        return err;
    }
    if (err.message) {
        return err.message;
    }
    if (err.code !== undefined) {
        return 'File error ' + err.code;
    }
    try {
        return JSON.stringify(err);
    } catch (e) {
        return String(err);
    }
}

// Hands the PDF to the platform: share sheet on iOS, PDF viewer on Android, save and open on desktop.
function printCardsDeliver(pdfBytes, fileName, done) {
    if (printCardsIsDesktop() && typeof require === 'function') {
        var fs = require('fs');
        var os = require('os');
        var path = require('path');
        var folder = path.join(os.homedir(), 'Downloads');
        if (!fs.existsSync(folder)) {
            folder = os.tmpdir();
        }
        var filePath = path.join(folder, fileName);
        fs.writeFile(filePath, Buffer.from(pdfBytes), function (err) {
            if (err) {
                done(err);
                return;
            }
            nw.Shell.openItem(filePath);
            done(null, filePath);
        });
        return;
    }
    if (window.plugins && window.plugins.socialsharing && window.resolveLocalFileSystemURL) {
        // Write the PDF to the app's cache folder first and share the file's path:
        // passing a multi-megabyte base64 string to the sharing plugin can fail on Android.
        printCardsWriteCacheFile(pdfBytes, fileName, function (err, fileUrl) {
            if (err) {
                done(err);
                return;
            }
            var share = function () {
                window.plugins.socialsharing.shareWithOptions({
                    files: [fileUrl],
                    chooserTitle: printCardsSettings().kind === 'coloring' ?
                        printCardProperties.coloringShareTitle : printCardProperties.shareTitle
                }, function () {
                    done(null, fileUrl);
                }, function (shareErr) {
                    done(shareErr || 'share failed');
                });
            };
            // Android's share sheet cannot display a PDF, so open it in the
            // phone's PDF viewer (which can print or share it). Fall back to
            // the share sheet when no viewer is installed.
            if (window.cordova && cordova.platformId === 'android' &&
                cordova.plugins && cordova.plugins.fileOpener2) {
                cordova.plugins.fileOpener2.open(fileUrl, 'application/pdf', {
                    success: function () {
                        done(null, fileUrl);
                    },
                    error: function (openErr) {
                        console.log('fileOpener2: ' + printCardsErrorText(openErr));
                        share();
                    }
                });
                return;
            }
            share();
        });
        return;
    }
    // Plain browser fallback (development only).
    var blob = new Blob([pdfBytes], {type: 'application/pdf'});
    window.open(URL.createObjectURL(blob), '_blank');
    done(null, fileName);
}

/* ---------- Screen ---------- */

// The picture on screen for a verse. Verse lists: tapping it swaps between img1 and img2.
// Image review (review is true): the hints swap between verseImage1 and verseImage2.
function printCardsShownImage(cardId, review) {
    var src = review ?
        $('#verseImage1, #verseImage2').not('.ml-hidden').first().attr('src') :
        $('#' + cardId + 'img1, #' + cardId + 'img2').not('.d-none').first().attr('src');
    return src ? {id: parseInt(cardId), src: src} : null;
}

function showPrintCards(cardId, cardImage) {
    printCardState.cardId = cardId ? parseInt(cardId) : null;
    printCardState.cardImage = printCardState.cardId && cardImage ? cardImage : null;
    printCardState.topic = null;
    printCardState.source = printCardState.cardId ? 'card' : 'all';
    printCardState.selected = {};
    renderPrintCards();
    mlShowPage('printCards');
}

// Opens the print page for every verse in the topic list on screen, in the version shown.
function showPrintTopic() {
    var verses = _.cloneDeep(app.chooseVerseList || []);
    _.forEach(verses, function (verse) {
        setSecondImage(verse);
    });
    printCardState.cardId = null;
    printCardState.cardImage = null;
    printCardState.topic = {
        name: (app.currentSelection && app.currentSelection.list) || '',
        verses: verses
    };
    printCardState.source = 'topic';
    printCardState.selected = {};
    renderPrintCards();
    mlShowPage('printCards');
}

function printCardsSourceList() {
    var sources = [];
    if (printCardState.topic) {
        sources.push({key: 'topic', label: printCardProperties.sourceTopic.replace('{topic}', printCardState.topic.name)});
    }
    if (printCardState.cardId) {
        sources.push({key: 'card', label: printCardProperties.sourceCard});
    }
    sources.push({key: 'all', label: printCardProperties.sourceAll});
    ['daily', 'frequent', 'occasional', 'seldom'].forEach(function (key) {
        sources.push({key: key, label: property[key]});
    });
    return sources.map(function (source) {
        source.selected = source.key === printCardState.source;
        return source;
    });
}

function printCardsSizeList(settings) {
    return printCardSizes.map(function (size) {
        var layout = printCardsLayout(size.key, settings.paper);
        return {
            key: size.key,
            label: printCardProperties['size_' + size.key] + ' — ' + layout.count + ' ' + printCardProperties.perSheet,
            selected: size.key === settings.size
        };
    });
}

function renderPrintCards() {
    setupUpSearchArray();
    var settings = printCardsSettings();
    var ids = printCardsBucketIds(printCardState.source);
    var cards = ids.map(function (id) {
        var verse = printCardsVerse(id);
        if (printCardState.selected[id] === undefined) {
            printCardState.selected[id] = true;
        }
        return {id: id, reference: generateReference(verse), checked: printCardState.selected[id]};
    });

    var header = {
        title: printCardProperties.title,
        back: 'back',
        template: '#nav-header-template',
        location: '#printCards-header'
    };
    renderNavHeader(header);

    var data = {
        text: printCardProperties,
        sources: printCardsSourceList(),
        sizes: printCardsSizeList(settings),
        letter: settings.paper === 'letter',
        a4: settings.paper === 'a4',
        cropMarks: settings.cropMarks,
        coloring: settings.kind === 'coloring',
        cards: cards,
        noCards: cards.length === 0
    };
    var template = Handlebars.compile($('#print-cards-template').html());
    $('.template-printCards').empty().html(template(data));
    setFontSizeInHTML();
    printCardsUpdateSummary();
    printCardsBindEvents();
}

function printCardsSelectedIds() {
    return printCardsBucketIds(printCardState.source).filter(function (id) {
        return printCardState.selected[id] === true;
    });
}

function printCardsUpdateSummary() {
    var settings = printCardsSettings();
    var layout = printCardsLayout(settings.size, settings.paper);
    var count = printCardsSelectedIds().length;
    var sheets = Math.ceil(count / layout.count);
    var summary = settings.kind === 'coloring' ? printCardProperties.coloringSummary : printCardProperties.summary;
    $('.jsElPrintCardsSummary').text(summary
        .replace('{cards}', count)
        .replace('{sheets}', sheets));
    $('.jsPrintCardsCreate').prop('disabled', count === 0);
}

function printCardsReadSettings() {
    // Size and crop marks are hidden for coloring pages: keep their saved values then.
    var saved = printCardsSettings();
    var settings = {
        size: $('.jsPrintCardsSize').length ? $('.jsPrintCardsSize').val() : saved.size,
        paper: $('.jsPrintCardsPaper').val(),
        cropMarks: $('.jsPrintCardsCropMarks').length ? $('.jsPrintCardsCropMarks').is(':checked') : saved.cropMarks,
        kind: $('.jsPrintCardsKind').val()
    };
    printCardsSaveSettings(settings);
    return printCardsSettings();
}

function printCardsBindEvents() {
    $('.jsPrintCardsSource').unbind().bind('change', function () {
        printCardState.source = $(this).val();
        renderPrintCards();
    });
    $('.jsPrintCardsPaper, .jsPrintCardsKind').unbind().bind('change', function () {
        printCardsReadSettings();
        renderPrintCards();
    });
    $('.jsPrintCardsSize, .jsPrintCardsCropMarks').unbind().bind('change', function () {
        printCardsReadSettings();
        printCardsUpdateSummary();
    });
    $('.jsPrintCardsCheck').unbind().bind('change', function () {
        printCardState.selected[parseInt($(this).val())] = $(this).is(':checked');
        printCardsUpdateSummary();
    });
    $('.jsPrintCardsAll, .jsPrintCardsNone').unbind().bind('click', function () {
        var checked = $(this).hasClass('jsPrintCardsAll');
        $('.jsPrintCardsCheck').each(function () {
            $(this).prop('checked', checked);
            printCardState.selected[parseInt($(this).val())] = checked;
        });
        printCardsUpdateSummary();
    });
    $('.jsPrintCardsCreate').unbind().bind('click', function () {
        printCardsRun();
    });
}

function printCardsMessage(title, message) {
    BootstrapDialog.show({
        title: title,
        message: message,
        buttons: [{
            label: 'OK',
            action: function (dialogItself) {
                dialogItself.close();
            },
            cssClass: 'ui-btn-dialog-small btn-outline-memlok aleft'
        }]
    });
}

function printCardsFailed(err) {
    console.log('printCards failed', err);
    printCardsMessage(printCardProperties.title,
        printCardProperties.failed + '<br><br>' + _.escape(printCardsErrorText(err)));
}

function printCardsBusy(busy) {
    $('.jsPrintCardsCreate').prop('disabled', busy)
        .text(busy ? printCardProperties.creating : printCardProperties.create);
}

function printCardsRun() {
    var settings = printCardsReadSettings();
    var ids = printCardsSelectedIds();
    if (ids.length === 0) {
        return;
    }
    var verses = ids.map(printCardsVerse);
    printCardsBusy(true);

    printCardsFetchUserImages(verses, function () {
        // Let the spinner paint before the canvas work blocks the thread.
        setTimeout(function () {
            var coloring = settings.kind === 'coloring';
            var create = coloring ? printCardsCreateColoringPdf : printCardsCreatePdf;
            create(ids, settings).then(function (result) {
                var fileName = 'memlok-' + (coloring ? 'coloring' : 'cards-' + settings.size) + '-' +
                    moment().format('YYYYMMDD-HHmmss') + '.pdf';
                printCardsDeliver(result.pdf, fileName, function (err) {
                    printCardsBusy(false);
                    if (err) {
                        printCardsFailed(err);
                        return;
                    }
                    if (result.overflow.length > 0) {
                        printCardsMessage(printCardProperties.title,
                            printCardProperties.overflow + '<br><br>' + _.escape(result.overflow.join(', ')));
                    }
                });
            }).catch(function (err) {
                console.log(err);
                printCardsBusy(false);
                printCardsFailed(err);
            });
        }, 50);
    });
}
