/**
 * Created with JetBrains WebStorm.
 * User: delmarhager
 * Date: 12/14/13
 * Time: 4:15 PM
 * To change this template use File | Settings | File Templates.
 */
//uncomment for testing
//var _ = require('lodash');
var DragDropTouch;

function latestBuild(features) {
    var lastBuild, currentBuild;
    currentBuild = buildConfig.version;
    lastBuild = _.result(_.find(features, function (feature) {
        return feature.name === app.os+"-premium"
    }), 'build');

    if (lastBuild !== currentBuild && currentBuild !== '10.0.test' ) {
        BootstrapDialog.show({
            title: "NOT THE CURRENT VERSION",
            message: "You do not have the latest version of MemLok, " + lastBuild +
                ". Please update the app by going to your app store.\n" +
                "Sometimes the stores may take several hours to update after a release.",
            draggable: true,
            closable: false,
            buttons: [{
                label: 'OK',
                cssClass: 'ui-btn-dialog-small btn-outline-memlok',
                action: function (dialogItself) {
                    dialogItself.close();
                }
            }]
        });
    }

}

function showReviewList(verseList) {
    setupReviewFlow(verseList);
    if (mldisplay.reviewVerseFlow.length > 0) {
        app.verse = getVerseById(mldisplay.reviewVerseFlow[0].id);
        setupVersePagesExt(app.verse, true);
        resetCardDisplay();
        addReviewDate();
        app.createdNewUser = false;
        firstVerse();
        mlShowPage('review');
        //              startUser(event); //make no difference
    }
}

function setupFirstLetter() {
    app.firstLetter = false;
    if (!app.verse.scriptureOrig) {
        app.verse.scriptureOrig = app.verse.scripture;
        app.verse.scriptureBlank = blankWords(app.verse.scripture);
    }
}
function blankWords(text) {
    return text.replace(/\b([a-zA-Z])([a-zA-Z]*)\b/g,
        (_, first, rest) => first + "_".repeat(rest.length));
}
function renderCardFirstLetter() {
    app.firstLetter = app.firstLetter || false;
    if (app.firstLetter === true ) {
        app.verse.scripture = app.verse.scriptureOrig;
    } else {
        app.verse.scripture = app.verse.scriptureBlank;
    }
    app.firstLetter = !app.firstLetter;
    showVerse(app.verse.scripture,'First Letter');
}
function createTodayRotations() {
    var cardDeck = 'Normal';
    if (app.showSeldom === true) {
        cardDeck = 'Seldom';
    }
    if (app.online === false) {
        app.userPreferences.todayRotation = {};
        app.userPreferences.todayRotation.date = getMemLokDate();
        app.userPreferences.todayRotation.verses = getTodayVerses(app.userPreferences, cardDeck);
        showReviewList(app.userPreferences.todayRotation.verses);
    } else {
        if (app.showSeldom) {
            memlokServer.seldomVerses(app.userPreferences, showReviewList);

        } else {
 //           if (getMemLokDate() !== app.currentReviewDate) {
            if (true) {
                app.currentReviewDate = getMemLokDate();
                memlokServer.todayVerses(app.userPreferences, app.forceReviewUpdate, function (verseList) {
                    if (!verseList || verseList.length === 0) {
                        verseList = getTodayVerses(app.userPreferences, cardDeck);
                    }
                    setupReviewFlow(verseList);
                    if (mldisplay.reviewVerseFlow.length > 0) {
                        app.userPreferences.todayRotation.verses = verseList;
                        app.userPreferences.todayRotation.date = getMemLokDate();
                        app.verse = getVerseById(mldisplay.reviewVerseFlow[0].id);
                        setupVersePagesExt(app.verse, true);
                        resetCardDisplay();
                        addReviewDate();
                        app.createdNewUser = false;
                        if (app.userPreferences.setPos && (app.userPreferences.setPos === true || app.userPreferences.setPos === 'true')) {
                            setReviewCardPos(app.reviewPos)
                        }
                        if (("setPos" in app.userPreferences) === false) {
                            app.userPreferences.setPos = true;
                            setReviewCardPos(0)
                        }
                        firstVerse();
                        mlShowPage('review');
                        //              startUser(event); //make no difference
                    }
                });
         } else {
                let verses = [];
                if (!app.userPreferences.todayRotation || !app.userPreferences.todayRotation.verses) {
                    verses = getTodayVerses(app.userPreferences, cardDeck);
                    app.userPreferences.todayRotation = {};
                    app.userPreferences.todayRotation.date = getMemLokDate();
                    app.userPreferences.todayRotation.verses = verses;
                } else {
                    verses = app.userPreferences.todayRotation.verses;
                }
                setupReviewFlow(verses);
                if (mldisplay.reviewVerseFlow.length > 0) {
                    app.verse = getVerseById(mldisplay.reviewVerseFlow[0].id);
                    setupVersePagesExt(app.verse, true);
                    resetCardDisplay();
                    addReviewDate();
                    app.createdNewUser = false;
                    firstVerse();
                    mlShowPage('review');
                    //              startUser(event); //make no difference
                }

            }
        }
    }
}

function setDateProto() {
    Date.prototype.julianDate = function () {
        var dayCount, julianDate, i;
        dayCount = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];    //convert passed string to date object
        //initialize date variable
        julianDate = 0;
        //add days for previous months`
        for (i = 0; i < this.getMonth(); i += 1) {
            julianDate += dayCount[i];
        }
        //add days of the current month
        julianDate += this.getDate();
        //check for leap year
        if (this.getFullYear() % 4 === 0 && this.getFullYear() % 100 !== 0 && this.getMonth() > 1) {
            julianDate += 1;
        }
        return julianDate;
    };
}

function rotateCanvas(canvas, img, degree) {
    var cContext = canvas.getContext('2d');

    var cw = img.width, ch = img.height, cx = 0, cy = 0;

//   Calculate new canvas size and x/y coorditates for image
    switch (degree) {
        case 90:
            cw = img.height;
            ch = img.width;
            cy = img.height * (-1);
            break;
        case 180:
            cx = img.width * (-1);
            cy = img.height * (-1);
            break;
        case 270:
            cw = img.height;
            ch = img.width;
            cx = img.width * (-1);
            break;
    }

//  Rotate image
    canvas.setAttribute('width', cw);
    canvas.setAttribute('height', ch);
    cContext.rotate(degree * Math.PI / 180);
    cContext.drawImage(img, cx, cy);
}

// Keeps the first item for each value of key (Lodash 3's _.uniq(list, key)).
function mlUniqBy(list, key) {
    var seen = new Set();
    return _.filter(list, function (item) {
        var value = item == null ? undefined : item[key];
        if (seen.has(value)) {
            return false;
        }
        seen.add(value);
        return true;
    });
}

// Splits like Lodash 3's _.words, which breaks at apostrophes (Lodash 4 doesn't).
// Expects lower-case text.
function mlWords(text) {
    return String(text == null ? '' : text).match(/[a-zß-öø-ÿ]+|[0-9]+/g) || [];
}

function verseFilter(verseList) { //array of numbers we have to get the verse
    var tempVerse;
    if (app.intro === false && app.online === true) {
        if (!app.license || app.license.expired === true) {
            verseList = _.filter(verseList, function (verse) {
                if (verse) {
                    tempVerse = getVerseById(verse);
                    if (tempVerse) {
                        return tempVerse.bible_id === 1;
                    } else {
                        return false;
                    }
                } else {
                    return false;

                }
            });
        }
    }
    _.pull(verseList, '');
    return verseList;
}

function verseFilterObject(verseList) { //array of verse objects we have to filder

    if (!app.license || app.license.expired === true) {
        verseList = _.filter(verseList, function (verse) {
            return verse.bible_id === 1;
        });
    }
    return verseList;
}


function setupUpSearchArray() {
    allVerses = _.cloneDeep(allVersesOrig);
    allVerses = allVerses.concat(userVerses);
    allVerses.forEach(function (verse, verseIndex) {
        sortedVerses[parseInt(verse.id)] = verseIndex;
    });
    //console.log('verses sorted');
}

function setupUpSearchArrayBook(book, bible_id) {
    allVerses = _.cloneDeep(allVersesOrig);
    //   allVerses = allVerses.concat(userVerses);
    let bibleVerses = [];
    let userBibleVerses = [];
    userVerses.forEach(function (verse, index) {
        if (verse.book === book && verse.bible_id === bible_id) {
            userBibleVerses.push(verse);
        }
    })
    allVerses.forEach(function (verse, verseIndex) {
        if (verse.book === book && verse.bible_id === bible_id) {
            bibleVerses.push(verse);
        }
    });
    userBibleVerses.forEach(function (verse, index) {
        let verseIndex = _.findIndex(bibleVerses, function (bVerse) {
            return (verse.id === bVerse.id && verse.userModified);
        })
        if (verseIndex >= 0) {
            _.pullAt(bibleVerses, verseIndex);
            bibleVerses.push(verse);
        } else {
            bibleVerses.push(verse);
        }
    })
    return (bibleVerses)
    //console.log('verses sorted');
}

function getTranslationDisplayName(myThis) {
    if (myThis.bible_id) {
        var trans = _.find(bibleTranslations, function (o) {
            return o._id === parseInt(myThis.bible_id);
        });
        return trans.vname;
    } else {
        return "nada";
    }
}


function mlTruthy(value) {
    return (value && (value === true || value === 'true'));
}

function scaleToSize(height, width, maxPixels) {
    var pixels, ratio, scale, height2, width2;

    pixels = width * height;
    if (pixels <= maxPixels) {
        return {width: width, height: height};
    }

    ratio = width / height;
    scale = Math.sqrt(pixels / maxPixels);
    height2 = parseInt(height / scale);
    width2 = parseInt(ratio * height / scale);
    return {width: width2, height: height2};
}

function getMeta(url) {
    var r = $.Deferred();

    $('<img/>').attr('src', url).load(function () {
        var s = {w: this.width, h: this.height};
        r.resolve(s);
    });
    return r;
}

function getBase64ImageDimensions(base64String, callback) {
    let img = new Image();
    img.onload = function () {
        callback({width: img.width, height: img.height});
    };
    img.src = base64String;
}

// Example usage:

function prepareImportedImage(imageUri) {
    //   mlLoading('show');
    var imageWidth, imageHeight, imageWidthOrig, imageHeightOrg;
    var scale;
    var imageSrc = '<img id="importedImage" class="d-none" src="' + imageUri + '"/>';
    getMeta(imageUri).done(function (dimensions) {
//		alert(dimensions.w + ' ' + dimensions.h);
        $('#newImageContent').html(imageSrc);
        var imgElement = document.getElementById('importedImage');
        if (app.os === 'iosa') {
            imageWidth = dimensions.h;
            imageHeight = dimensions.w;
        } else {
            imageWidth = dimensions.w;
            imageHeight = dimensions.h;
        }

        imageWidthOrig = imageWidth;
        imageHeightOrg = imageHeight;

        scale = scaleToSize(imageHeight, imageWidth, mlConstants.maxImageSizeTransform);
        imageWidth = 300;
        imageHeight = 200;


        $('#canvasContainer').html('<canvas id="myCanvas" width="' + imageWidth + '" height="' + imageHeight + '" ></canvas>');
        var canvas = new fabric.Canvas('myCanvas');
        var imgInstance = new fabric.Image(imgElement, {
            fill: '#FFFFFF',
        });
        canvas.add(imgInstance);

        imgInstance.filters.push(new fabric.Image.filters.Resize({
            scaleY: imageWidth / imageWidthOrig,
            scaleX: imageHeight / imageHeightOrg
        }));
        imgInstance.applyFilters();


        canvas.add(imgInstance);

        canvas.deactivateAll();
        canvas.renderAll();
        canvas.forEachObject(function (object) {
            object.selectable = false;
        });
        //    mlLoading('hide');
    });

}

function processCardPicture() {
    $('#savePicture').removeAttr('disabled');
    var imageUri;
    var fileObject = document.getElementById('cardPicture');
    var selectedFile = document.getElementById('cardPicture').files[0];
    if (selectedFile) {
        var reader = new FileReader();
        mlConsoleLog('selectedFile = ' + selectedFile.name + ' : length = ' + selectedFile.size);


        reader.onload = function (e) {
            imageUri = e.target.result;
            prepareImportedImage(imageUri);

        };

        reader.readAsDataURL(selectedFile);
    }
}

function renderFooters() {
    /*
        var template = Handlebars.compile($("#normal-footer-template").html());

        $("body").find('.Template-Normal-Footer').html(template);


        localizeHTMLReplace(HTMLFooterProperties);
        updateAppCSS();*/

}

function renderPracticeFooter() {

    /*	var template = Handlebars.compile($("#Normal-footer-practice-template").html());

        $("body").find('.Template-normal-practice-footer').html(template);


        localizeHTMLReplace(HTMLFooterProperties);
        updateAppCSS();*/

}

function mlConsoleLog(message) {
//    console.log(message);
}

function renderReviewFooters() {

    var template = Handlebars.compile($("#review-footer-template").html());

    $("body").find('.Template-Review-Footer').html(template);

    localizeHTMLReplace(HTMLFooterProperties);
    updateAppCSS();

    template = Handlebars.compile($("#preview-footer-template").html());

    $("body").find('.Template-Preview-Footer').html(template);

    localizeHTMLReplace(HTMLFooterProperties);
    updateAppCSS();

}

function renderStartupFooters() {

    var template = Handlebars.compile($("#startup-footer-template").html());

    $("body").find('.Template-Startup-Footer').html(template);

    updateAppCSS();

}

function renderTextFooters() {
    var template = Handlebars.compile($("#text-footer-template").html());

    $("body").find('.Template-Text-Footer').html(template);

    localizeHTMLReplace(HTMLFooterProperties);
    updateAppCSS();

}

function getFontSize(where) {
    var size = 0;
    if (where === 'content') {
        size = app.userSession.fontSize;
    } else if (where === 'header') {
        size = app.userSession.headerFontSize;
    }
    return parseFloat(size);

}

function getHeaderFontSize() {
    var size = app.userSession.fixedFontSize;
    return parseFloat(size);

}

function setFixedFontSizes() {
    if (app.userSession.headerFontSize) {
        $('.memlok-practice .ui-btn-text').css("font-size", app.userSession.fixedFontSize);
        $('.memlok-topic .ui-btn-text').css("font-size", app.userSession.fixedFontSize);
        $('.memlok-main .ui-btn-text').css("font-size", app.userSession.fixedFontSize);
        $('.memlok-review .ui-btn-text').css("font-size", app.userSession.fixedFontSize);
        $('.memlok-delete .ui-btn-text').css("font-size", app.userSession.fixedFontSize);
        $('.ui-link .ui-btn').css("font-size", app.userSession.fixedFontSize);
        $('.ui-header .ui-btn').css("font-size", app.userSession.fixedFontSize);
        $('.headerFontSize').css("font-size", app.userSession.fixedHeaderFontSize);
//		$('.userEditFontSize').css("font-size", app.userSession.fixedUserEditFontSize);
//		$('.createVerseInputForm').css("font-size", app.userSession.fixedUserEditFontSize);
        $('.ml-nav-header').css("font-size", app.userSession.fixedHeaderFontSize);
        $('.ml-nav-header-games').css("font-size", app.userSession.fixedHeaderFontSize);
        $('label').css("font-size", app.userSession.fixedFontSize);
        $('.header-zoom').css("font-size", app.userSession.fixedHeaderZoom);
        $('.popupFont').css("font-size", app.userSession.fixedLargeFontSize);
        $('.ui-controlgroup-controls ').css("font-size", app.userSession.fixedHeaderButtonZoom);
        $('header p').css("font-size", app.userSession.fixedSmallFont);
        $('.createUserInputForm').css("font-size", app.userSession.fixedFontSize);
        $('.fix-btn-size').css("font-size", app.userSession.fixedFontSize);
        $('.mainContent').css("font-size", app.userSession.fixedFontSize);
        $('legend').css("font-size", app.userSession.fixedFontSize);
        $('.createVerseInputForm').css("font-size", app.userSession.fixedSmallFont);
        $('.search-button-style').css("font-size", app.userSession.fixedSmallFont);
        $('.icon-navigation-font').css("font-size", app.userSession.fixedLargeFontSize);
        $('.icon-navigation').css("font-size", app.userSession.fixedLargeFontSize);
        $('.ui-btn-type-text').css("font-size", app.userSession.fixedLargeFontSize);

    }
}

function setSmallHeaderFont() {
    $('.radio-bar-style').css("font-size", app.userSession.fixedSmallFont);
    $('.ui-radio').css("font-size", app.userSession.fixedSmallFont);
    $('.ui-radio.ui-btn').css("font-size", app.userSession.fixedSmallFont);


}

function setSelectedFontSizes() {
    var tempFont;

    if (app.userSession.smallFontPlus) {
        $('.reviewPopup').css("font-size", app.userSession.smallFontPlus);

    }
    if (app.userSession.smallFont) {


        $('.iconmoonFont.ui-btn').css("font-size", app.userSession.smallFont);
        $('.smallFont').css("font-size", app.userSession.smallFont);
        $('.gameButtons').css("font-size", app.userSession.smallFont);
        $('.jsTable-review').css("font-size", app.userSession.smallFont);


    }


    if (app.userSession.largeFontSize) {
        $('ul.ml-navigation li a').css("font-size", app.userSession.largeFontSize);
        $('.social-font').css("font-size", app.userSession.largeFontSize);
        $('.selectStyleLeft').css("font-size", app.userSession.largeFontSize);


    }

    if (app.userSession.fontSize) {
        var floatFontSize = parseFloat(app.userSession.fontSize);

//		$('.popup-style').css("font-size", app.userSession.fontSize);
        $('.selectImageChooseHeight').css("height", "20rem !important;");
        $('.selectStyleRight').css("font-size", app.userSession.fontSize);
//		$('.formLabel').css("font-size", app.userSession.fontSize);$('.userFontSize').css("font-size", app.userSession.fontSize);
        $('.userFontSize').css("font-size", app.userSession.fontSize);
        $('.userFontSizeList').css("font-size", (parseInt(app.userSession.fontSize)) + "rem !important;");
//		app.btnSize = parseFloat((app.iPadScale * 0.9 * parseFloat(app.userSession.fontSize)).toFixed(2));
//		$('.btnFontSize').css("font-size", (2.75 * parseInt(app.userSession.fontSize)) + "rem !important;");


        $('.userBtnFontSize').css("font-size", (0.9 * floatFontSize).toString() + "rem");
//		$('.btnFontSize').css("font-size", (2.75 * parseFloat(app.userSession.fontSize)) + "px !important;");
//		$('.mainContent').css("font-size", app.userSession.fontSize);
        $('.verse').css("font-size", app.userSession.fontSize);
        $('.onlinePrefDiv').css("font-size", app.userSession.fontSize);
        $('.selectImageChoose').css("height", app.userSession.boxSize || (6.0 * parseInt(app.userSession.fontSize)) + "rem;");
    }
}

function setFixedFontSize(size) {
    var iPadScale = app.iPadScale || 1;
    app.userSession.fixedLargeFontSize = (size * 2 * iPadScale).toString() + 'rem';
    app.userSession.fixedSmallFont = (size * 0.75 * iPadScale).toString() + 'rem';
    app.userSession.fixedSmallFontPlus = (size * 0.9 * iPadScale).toString() + 'rem';
    app.userSession.fixedFontSize = (size * iPadScale) + 'rem';
    app.userSession.fixedHeaderFontSize = (size * 1.5 * iPadScale).toString() + 'rem';
    app.userSession.fixedUserEditFontSize = (size * 3.5 * iPadScale).toString() + 'rem';
    app.userSession.fixedHeaderZoom = (size * 1.5 * iPadScale).toString() + 'rem';
    app.userSession.fixedHeaderButtonZoom = (size * 2 * iPadScale).toString() + 'rem';
//	app.userSession.headerButtonSize = (size * 2).toString() + 'rem';


}

function setHeaderFontSize() {
    setSmallHeaderFont();
    setFixedFontSizes();
}

function setFontSizeHTML() {
    setSelectedFontSizes();
}


function setFontsSizesInDoc(size) {
    size = size * app.iPadScale;
    var newSize = size.toString() + 'rem';
    window.localStorage.setItem('userFont', newSize);
    app.userSession.largeFontSize = (size * 2.0).toString() + 'rem';
    app.userSession.smallFont = (size * 0.75).toString() + 'rem';
    app.userSession.smallFontPlus = (size * 0.9).toString() + 'rem';
    app.userSession.fontSize = (size) + 'rem';
    app.userSession.boxSize = (6.0 * size).toString() + 'rem';
    $('.gameButtons').css("font-size", newSize);
    $('.selectImageChoose').css("height", app.userSession.boxSize);
    $('.ui-btn-type-text').css("font-size", newSize);

}


function setHeaderFont(size) {
    size = size * app.iPadScale;
    var newSize = size.toString() + 'rem';
    app.userSession.headerFontSize = newSize;
    window.localStorage.setItem('headerFontSize', newSize);
    $('.headerFontSize').css("font-size", newSize);
    //$('.ml-nav-header-single').css("font-size", (size * 1.5) + "rem");
    $('.header-zoom-in').css("font-size", (size * 1.5) + "rem");
    $('.header-zoom-out').css("font-size", newSize);
    $('.header-btn-font').css("font-size", newSize);
    $('.ui-btn-text').css("font-size", newSize);
    $('.purchase-text').css("font-size", newSize);
    $('.purchase-text-btn').css("font-size", newSize * 0.75);
    $('.resize-margin').css("margin-top", "-" + (size / 20) + "rem");
    $('.radio-bar-style').css("font-size", newSize);
    $('.ui-radio').css("font-size", newSize);
    $('.ui-radio.ui-btn').css("font-size", newSize);
    $('.header-btn').css("font-size", newSize);
}

function getNewFeaturesState() {
    return window.localStorage.getItem('showNewFeatures' + buildConfig.version);
}


function setFixedFontSize(size) {
    if (size < 0.5) {
        size = 0.5;
    }
    if (size > 3) {
        size = 3;
    }
    setFontsSizesInDoc(size);
    setFontSizeHTML();
}

function setFontSize(size, where) {
    if (size < 0.5) {
        size = 0.5;
    }
    if (size > 3) {
        size = 3;
    }
    if (where === 'content') {
        setFontsSizesInDoc(size);
        setFontSizeHTML();
    } else if (where === 'header') {
        setHeaderFont(size);
    }
}


function increaseFont(changeSize, where) {

    setFontSize(getFontSize(where) + changeSize, where);
    return false;
}

function setFontSizeInHTML() {
    //alert("font size = " + app.userSession.fontSize);
    setSelectedFontSizes();
}

// Decrease Font Size
function decreaseFont(changeSize, where) {
    setFontSize(getFontSize(where) - changeSize, where);
    return false;
}


// userPreferences

function setPref(pref, value) {
    app.userPreferences[pref] = value;
}

function getPref(pref) {
    return app.userPreferences[pref];
}


function setSessionProp(prop, value) {
    app.userSession[prop] = value;
}

function getSessionProp(prop) {
    return app.userSession[prop];
}

function deepCopyMatchingFields(source, target) {
    for (let key in target) {
        if (key in source) {
            if (
                typeof source[key] === 'object' &&
                source[key] !== null &&
                typeof target[key] === 'object' &&
                target[key] !== null &&
                !Array.isArray(source[key])
            ) {
                // Recursively copy nested fields
                deepCopyMatchingFields(source[key], target[key]);
            } else {
                target[key] = source[key];
            }
        }
    }
}

function setUserProfile(objectIn) {
    deepCopyMatchingFields(objectIn, app.userPreferences);
//	setupReviewFlow(setupVerseListForReview(verseFilter(object.reviewVerses), true));

}

function writeUserProfile() {
    if (app.userPreferences.rotation === undefined) {
        app.userPreferences.rotation = true;
    }
    window.localStorage.removeItem('userPrefs');
    window.localStorage.setItem('userPrefs', JSON.stringify(app.userPreferences));

}

// reset app.userPreferences
function resetGlobals() {
    app.userId = null;
    app.userEmail = null;
    app.userPreferences = {};
    app.expirationEmail = false;
    window.localStorage.removeItem('userPrefs');
    window.localStorage.removeItem('userId');
    window.localStorage.removeItem('password');

}

function resetProfile(writeProfile) {
    app.userPreferences.version = '1';
    app.userPreferences.allReviewDays = [];
    app.userPreferences.manSaysShow = true;
    app.userPreferences.dailyCardsPD = mlConstants.dailyCardsPD;
    app.userPreferences.numberOfReviewDays = mlConstants.numberOfReviewDays;
    app.userPreferences.maximumCardsPD = mlConstants.maximumCardsPD;
    app.userPreferences.reviewVerses = [];
    app.userPreferences.waitingVerses = [];
    app.userPreferences.rotation = true;
    app.userPreferences.prompt = false;
    app.userPreferences.userId = null;
    app.userPreferences.password = null;
    app.userPreferences.verseBucket = {};
    setSessionProp('storeLog', false);
//	setSessionProp('versesSelectFunc', "");
//	setSessionProp('versesSelectFuncArg', "");
    setSessionProp('transition', 'none');
    setSessionProp('transitionType', '');
    mldisplay.reviewListPos = 0;
    mldisplay.reviewVerseFlowPos = 0;
    mldisplay.reviewVerseFlow = [];
    app.userId = null;
    if (writeProfile) {
        writeUserProfile();
    }
}


function fixUserProfile() {

    app.userPreferences.manSaysShow = app.userPreferences.manSaysShow || true;
    if (!app.userPreferences.rotation) {
        app.userPreferences.rotation = true;
    } else if (app.userPreferences.rotation === 'true') {
        app.userPreferences.rotation = true;
    }
    if (!app.userPreferences.prompt) {
        app.userPreferences.prompt = false;
    }
}

function abLog(message) {
    var key = 'log_' + app.now.toString().replace(/ /g, '_').replace(/:/g, '_') + app.now.toTimeString().replace(/ /g, '_').replace(/:/g, '_') + '-' + app.logInc.toString().lpad("0", 8);

    app.logInc++;

    if (getSessionProp('storeLog')) {
        window.sessionStorage.setItem(key, message);
    }
    mlConsoleLog(key + ':' + message);
}

function updateReviewVerseBucket(verseList) {
    if (verseList) {

        var verseBucket = app.userPreferences.verseBucket;
        verseBucket.daily = verseBucket.daily || [];
        verseBucket.frequent = verseBucket.frequent || [];
        verseBucket.occasional = verseBucket.occasional || [];
        verseBucket.frequentRandom = verseBucket.frequentRandom || [];
        verseBucket.occasionalRandom = verseBucket.occasionalRandom || [];

        verseList.forEach(function (verseNumber) {
            let pos = _.indexOf(verseBucket.frequentRandom, verseNumber);
            if (pos >= 0) {
                _.pullAt(verseBucket.frequentRandom, pos);
            }
            pos = _.indexOf(verseBucket.occasionalRandom, verseNumber);
            if (pos >= 0) {
                _.pullAt(verseBucket.occasionalRandom, pos);
            }
        })
        verseBucket.frequentRandom = _.uniq(verseBucket.frequentRandom);
        verseBucket.occasionalRandom = _.uniq(verseBucket.occasionalRandom);
        app.userPreferences.syncToken = moment().format();
    }
}

function getVerseImages(verseList) {
    _.each(verseList, function (verseNumber) {
        let verse = getVerseById(parseInt(verseNumber));
        if (verse) {
            if (verse.picture_id && parseInt(verse.picture_id) > mlConstants.userImagesStartingIndex) {
                memlokServer.getImage(parseInt(verse.picture_id));
            }
            if (verse.secondImage && parseInt(verse.secondImage) > mlConstants.userImagesStartingIndex) {
                memlokServer.getImage(parseInt(verse.secondImage));
            }
        } else {
            mlConsoleLog('getVerseImages: verse not found = ' + verseNumber);
        }
    })

}

function setupReviewFlow(inVerseList) {
    var verseList = verseFilter(inVerseList);
    //   updateReviewVerseBucket(verseList);
    mlConsoleLog('verseList = ' + verseList);
    mldisplay.reviewVerseFlow = [];
    mldisplay.reviewVerseFlowVerses = [];
    _.each(verseList, function (verseNumber, index) {
        mldisplay.reviewVerseFlowVerses.push(verseNumber);
        mldisplay.reviewVerseFlow.push({id: verseNumber, index: index * 2, last: false, flow: displayVersePicture});
        mldisplay.reviewVerseFlow.push({
            id: verseNumber,
            index: index * 2 + 1,
            last: false,
            flow: displayVerseText
        });
    });
    if (mldisplay.reviewVerseFlow.length > 0) {
        mldisplay.reviewVerseFlow[mldisplay.reviewVerseFlow.length - 1].last = true;
        mldisplay.reviewVerseFlow[mldisplay.reviewVerseFlow.length - 2].last = true;
    }
    getVerseImages(inVerseList)
    mlConsoleLog('mldisplay.reviewVerseFlow =' + JSON.stringify(mldisplay.reviewVerseFlow));
}


function getMemLokDate(now) {
    var julianDate;
    if (!now) {
        now = new Date();
    }
    if (app.testAddToDate !== '') {
        app.userPreferences.todayRotation.date = '';
        app.testAddToDate = '';
    }
    julianDate = now.julianDate().toString();
    while (julianDate.length < 3) {
        julianDate = '0' + julianDate;
    }
    return now.getFullYear() + julianDate;
}

function setupVerseListForReview() {

    var reviewVerses = getReviewVerses(app.userPreferences);
    return reviewVerses;
}

Array.prototype.rotate = function (n) {
    var len = this.length;
    return this.slice(len - n).concat(this.slice(0, len - n));
};

function getReviewVerses(prefs) {
    var todayDate = getMemLokDate();
    var todayReviewVerses,
        cardDeck = 'Normal';

    if (app.online === false) {
        //alert('stop')
        updateProfileDates();
        if (app.showSeldom === true) {
            cardDeck = 'Seldom';
            todayReviewVerses = getSeldomVerseList(app.userPreferences.verseBucket.seldom, app.userPreferences.verseBucket, app.userPreferences.seldomCards);
            return todayReviewVerses;
        }
        prefs.todayRotation = prefs.todayRotation;
        prefs.todayRotation.verses = prefs.todayRotation.verses || [];
        if (prefs.todayRotation.verses.length > 0 && prefs.todayRotation.date && prefs.todayRotation.date === todayDate) {
            todayReviewVerses = _.cloneDeep(prefs.todayRotation.verses);
        } else {
            prefs.todayRotation.date = getMemLokDate();
            todayReviewVerses = getTodayVerses(prefs, cardDeck);
            prefs.todayRotation.verses = _.cloneDeep(todayReviewVerses);
            writeUserProfile();
            memlokServer.syncToServer(prefs, syncFromServerCB);

        }
        return verseFilter(todayReviewVerses);
    } else {
        if (getMemLokDate() !== app.currentReviewDate) {
            memlokServer.todayVerses(app.userPreferences, app.forceReviewUpdate, function (verseList) {
                setupReviewFlow(verseList);
                app.userPreferences.todayRotation.verses = verseList;
                app.userPreferences.todayRotation.date = getMemLokDate();
                if (mldisplay.reviewVerseFlow.length > 0) {
                    app.verse = getVerseById(mldisplay.reviewVerseFlow[0].id);
                    setupVersePagesExt(app.verse, true);
                    if (app.userPreferences.rotation && (app.userPreferences.rotation === true || app.userPreferences.setPos === 'true')) {
                        setReviewCardPos(0)
                    }
                    if (("rotation" in app.userPreferences) === false) {
                        app.userPreferences.rotation = true;
                        setReviewCardPos(0)
                    }

                    app.currentReviewDate = getMemLokDate();
                    firstVerse();
                    //              startUser(event); //make no difference
                }

            });
        } else {
            let verses = [];
            if (!prefs.todayRotation || !prefs.todayRotation.verses) {
                verses = getTodayVerses(prefs, cardDeck);
                prefs.todayRotation = {};
                prefs.todayRotation.verses = verses;
                prefs.todayRotation.date = getMemLokDate();
            } else {
                verses = prefs.todayRotation.verses;
            }
            setupReviewFlow(verses);
            if (mldisplay.reviewVerseFlow.length > 0) {
                let versePos = 0;
                let verseId = parseInt(mldisplay.reviewVerseFlow[versePos].id);
                app.verse = getVerseById(verseId);
                while (versePos < mldisplay.reviewVerseFlow.length && !app.verse) {
                    // skip a card that is not on this device; it stays in the review buckets
                    versePos = versePos + 2;
                    verseId = parseInt(mldisplay.reviewVerseFlow[versePos].id);
                    app.verse = getVerseById(parseInt(mldisplay.reviewVerseFlow[versePos].id));
                }
                setupVersePagesExt(app.verse, true);
                firstVerse();
                //              startUser(event); //make no difference
            }
        }
    }
}

function setupNewVerseBucket(data) {
    if (!data.verseBucket) {
        data.verseBucket = {};
        data.verseBucket.daily = [];
        data.verseBucket.frequent = [];
        data.verseBucket.occasional = [];
        data.verseBucket.seldom = [];
    }
    return data.verseBucket
}

function fillOutVerseBucket(prefs) {
    if (!prefs.verseBucket) {
        setupVerseBucket(prefs);
    } else {
        prefs.verseBucket.daily = prefs.verseBucket.daily || [];
        prefs.verseBucket.frequent = prefs.verseBucket.frequent || [];
        prefs.verseBucket.occasional = prefs.verseBucket.occasional || [];
        prefs.verseBucket.seldom = prefs.verseBucket.seldom || [];

    }
    return prefs.verseBucket;
}

function numberOfFrequent(rotatedCards, numCardsReviewedPerDay) {
    return rotatedCards * numCardsReviewedPerDay / 1.3;
}

function usableVerses() {
    var verseBucket = app.userPreferences.verseBucket;
    var verses = [];
    verses = verses.concat(verseBucket.daily, verseBucket.occasional, verseBucket.frequent);
    verses = verseFilter(verses);
    return verses;
}

function setupVerseBucket(prefs) {

    var verses, rotatedCards, numCardsReviewedPerDay, dailyCardsPerDay, numFrequent;


    if (prefs) {
        if (!prefs.verseBucket) {
            prefs.maximumCardsPerDay = prefs.maximumCardsPerDay || mlConstants.maximumCardsPD;
            prefs.numberOfReviewDays = prefs.numberOfReviewDays || prefs.dailyCardsPD || mlConstants.dailyCardsPD;
            prefs.dailyCardsPerDay = prefs.dailyCardsPD || mlConstants.dailyCardsPD;
            numCardsReviewedPerDay = prefs.maximumCardsPerDay;
            dailyCardsPerDay = getInt(prefs.dailyCardsPD || mlConstants.dailyCardsPD);
            rotatedCards = numCardsReviewedPerDay - dailyCardsPerDay;

            prefs.verseBucket = prefs.verseBucket || {};
            prefs.verseBucket.daily = [];
            prefs.verseBucket.frequent = [];
            prefs.verseBucket.occasional = [];
            prefs.verseBucket.seldom = [];
            prefs.verseBucket.occasionalRandom = [];
            prefs.verseBucket.occasionalFrequent = [];
            verses = _.uniq(prefs.reviewVerses); //This array is not use in 8.x so it works for
            //for doing the conversion
            //           verses = [];
            numFrequent = numberOfFrequent(rotatedCards, numCardsReviewedPerDay);

            prefs.verseBucket.daily = verses.slice(0, dailyCardsPerDay) || [];
            prefs.verseBucket.frequent = verses.slice(dailyCardsPerDay, numFrequent + dailyCardsPerDay) || [];
            prefs.verseBucket.occasional = verses.slice(dailyCardsPerDay + numFrequent) || [];
        }

    }

}

function filterVerses(myVerses) {
    if (app.online === true) {
        if (app.license.expired === true) {
            myVerses = _.filter(myVerses, function (id) {
                if (id) {
                    var verse = getVerseById(id);
                    var bibleVersion = parseInt(verse.bible_id);
                    return bibleVersion === 1;
                }
                return false;

            });
            if (myVerses.length === 0) {
                BootstrapDialog.show({
                    title: "TRIAL LICENSE HAS EXPIRED",
                    message: "The trial license has expired. The verses that you were reviewing cannot be reviewed. They can be access again if you purchase a license. \n \n You can use the free KJV version. ",
                    buttons: [{
                        label: 'Close',
                        action: function (dialogItself) {
                            dialogItself.close();
                            showStartPage();
                        },
                        cssClass: 'ui-btn-dialog-small btn-outline-memlok'
                    }],
                    closable: false, // <-- Default value is false
                    draggable: true // <-- Default value is false
                });
            }

        }
    }
    return myVerses;
}

function getFrequentVerses(frequentCardList, bucket, cards) {
    let frequentVerses, returnFrequent, frequentRandom;
    bucket.frequentRandom = bucket.frequentRandom || [];
    frequentVerses = _.difference(_.clone(frequentCardList), bucket.frequentRandom);
    if (frequentVerses.length < cards) {
        frequentRandom = _.clone(bucket.frequentRandom);
        bucket.frequentRandom = [];
        while (frequentVerses.length < cards && frequentRandom.length > 0) {
            frequentVerses.push(frequentRandom.shift());
        }
    }
    frequentVerses = _.shuffle(frequentVerses);
    returnFrequent = frequentVerses.slice(0, cards);
    bucket.frequentRandom = bucket.frequentRandom.concat(returnFrequent);
    console.log('frequentRandom: ' + bucket.frequentRandom.length);
    return returnFrequent;

}

function getOccasionalVerses(occasionalCardList, bucket, cards) {
    var occasionalVerses, returnOccasional, occasionalRandom;
    occasionalVerses = _.difference(_.clone(occasionalCardList), bucket.occasionalRandom);
    if (occasionalCardList.length > 0 && occasionalVerses.length < cards) {
        occasionalRandom = _.clone(bucket.occasionalRandom);
        bucket.occasionalRandom = [];
        while (occasionalVerses.length < cards && occasionalRandom.length > 0) {
            occasionalVerses.push(occasionalRandom.shift());
        }
    }
    occasionalVerses = _.shuffle(occasionalVerses);
    returnOccasional = occasionalVerses.slice(0, cards);
    if (occasionalCardList.length === 0) {
        bucket.occasionalRandom = [];
    } else {
        bucket.occasionalRandom = bucket.occasionalRandom.concat(returnOccasional);
    }
    return returnOccasional;
}

function getTodayVerses(prefs, cardDeck) {
    "use strict";
    var returnVerses, numOccasionalCards, totalReviewDays;

    var maximumCardsPerDay = getInt(prefs.maximumCardsPD || prefs.maximumCardsPerDay),
        rotationVerses,
        frequentCardList, occasionalCardList, frequentCardListReview, occasionalCardListReview;
    var bucket;
    if (!prefs.verseBucket) {
        setupVerseBucket(prefs);
    }
    app.userPreferences.allReviewDays = app.userPreferences.allReviewDays || [];

    totalReviewDays = app.userPreferences.allReviewDays.length;
    prefs.seldomCards = parseInt(prefs.seldomCards) || mlConstants.seldomCards;
    prefs.occasionalCards = parseInt(prefs.occasionalCards) || mlConstants.occasionalCards;
    prefs.occasionalDays = prefs.occasionalDays || mlConstants.numOccasionalDays;
    if (totalReviewDays % parseInt(prefs.occasionalDays) === 0) {
        numOccasionalCards = parseInt(prefs.occasionalCards);
    } else {
        numOccasionalCards = 0;
    }

    bucket = prefs.verseBucket;
    bucket.seldomRandom = bucket.seldomRandom || [];
    bucket.frequentRandom = bucket.frequentRandom || [];
    bucket.occasionalRandom = bucket.occasionalRandom || [];
    bucket.seldomRandom = bucket.seldomRandom || [];
    bucket.daily = bucket.daily || [];
    bucket.frequent = bucket.frequent || [];
    bucket.occasional = bucket.occasional || [];
    bucket.seldom = bucket.seldom || [];
    var listOfMemorizeVerses = [];
    listOfMemorizeVerses = listOfMemorizeVerses.concat(bucket.daily, bucket.frequent, bucket.occasional);
    if (app.userPreferences.rotation === undefined) {
        app.userPreferences.rotation = true;
    }
    if (cardDeck === 'Seldom') {
        returnVerses = getSeldomVerseList(bucket.seldomCards, bucket, prefs.seldomCards);
    } else if (mlTruthy(app.userPreferences.rotation) === true) {
        if ((listOfMemorizeVerses.length) <= maximumCardsPerDay) {
            returnVerses = _.clone(listOfMemorizeVerses);
        } else {
            rotationVerses = _.clone(bucket.daily);
            frequentCardList = _.clone(bucket.frequent);
            frequentCardListReview = getFrequentVerses(frequentCardList, bucket, maximumCardsPerDay - rotationVerses.length - numOccasionalCards);
            occasionalCardList = _.clone(bucket.occasional);
            occasionalCardListReview = getOccasionalVerses(occasionalCardList, bucket, numOccasionalCards)
            rotationVerses = rotationVerses.concat(frequentCardListReview);
            rotationVerses = rotationVerses.concat(occasionalCardListReview);
            if (rotationVerses.length < maximumCardsPerDay) {
                frequentCardListReview = getFrequentVerses(frequentCardList, bucket, maximumCardsPerDay - rotationVerses.length);
                rotationVerses = rotationVerses.concat(frequentCardListReview);
            }
            if (rotationVerses.length < maximumCardsPerDay) {
                occasionalCardListReview = getOccasionalVerses(occasionalCardList, bucket, numOccasionalCards)
                rotationVerses = rotationVerses.concat(occasionalCardListReview);
            }
            while (rotationVerses.length > maximumCardsPerDay) {
                rotationVerses.pop();
            }
            returnVerses = _.cloneDeep(rotationVerses);
            returnVerses = _.uniq(returnVerses)
            if (returnVerses.length < maximumCardsPerDay) {
                occasionalCardListReview = getOccasionalVerses(occasionalCardList, bucket,
                    maximumCardsPerDay - returnVerses.length)
                returnVerses = returnVerses.concat(occasionalCardListReview);
            }
        }
    } else {
        returnVerses = _.cloneDeep(listOfMemorizeVerses);
    }
    return verseFilter(returnVerses); // if the license has expired filter out verses the user has no access to
}

function refreshScreen() {
    userHasLicense(setLicenseTitle);
}

function memLokErrAlert(message, title) {
    BootstrapDialog.show({
        title: title || property.alert,
        message: message,
        buttons: [{
            label: 'Close',
            action: function (dialogItself) {
                dialogItself.close();
            },
            cssClass: 'ui-btn-dialog-small btn-outline-memlok'
        }],
        closable: false, // <-- Default value is false
        draggable: true // <-- Default value is false
    });
}

function showVerse(message, title) {
    BootstrapDialog.show({
        title: title || property.alert,
        message: message,
        buttons: [{
            label: 'Close',
            action: function (dialogItself) {
                app.verse.scripture = app.verse.scriptureOrig;
                dialogItself.close();
            },
            cssClass: ' ui-btn-dialog-small btn-outline-memlok'
        }],
        closable: false, // <-- Default value is false
        draggable: true, // <-- Default value is false
        cssClass: 'position-dialog'
    });
}

function getPassword() {
    BootstrapDialog.show({
        title: 'ENTER ACCOUNT PASSWORD',
        closable: false,
        message: $('<input id="mydeletepassword", type="password">'),
        buttons: [{
            label: 'CANCEL',
            action: function (dialogItself) {
                dialogItself.close();

            }
        },
            {
                label: 'DELETE',
                action: function (dialogItself) {
                    memlokServer.deleteAccount(app.userPreferences.userId, $('#mydeletepassword').val());
                    dialogItself.close();
                }
            },
        ],
        cssClass: 'ui-btn-dialog-small btn-outline-memlok aleft'

    });
}

function subscribeAlert(message) {
    BootstrapDialog.show({
        title: 'UPGRADE REQUIRED',
        message: message,
        buttons: [{
            label: 'OK',
            action: function (dialogItself) {

                dialogItself.close();
            },
            cssClass: 'ui-btn-dialog-small btn-outline-memlok aleft'
        }],
        closable: false, // <-- Default value is false
        draggable: true // <-- Default value is false
    });
}

function subscribeExpiredAlert(message) {
    BootstrapDialog.show({
        title: 'UPGRADE REQUIRED',
        message: message,
        buttons: [{
            label: 'OK',
            action: function (dialogItself) {

                dialogItself.close();
            },
            cssClass: 'ui-btn-dialog-small btn-outline-memlok aleft'
        }],
        closable: false, // <-- Default value is false
        draggable: true // <-- Default value is false
    });
}


function resetAllVerses() {
    allVerses = _.filter(allVerses, function (verse) {
        if (verse.id < mlConstants.userVersesStartingIndex) {
            return verse;
        }
    });
}


function resetVerses(verses) {
    return _.filter(verses, function (verse) {
        if (verse.id < mlConstants.userVersesStartingIndex) {
            return verse;
        }
    });
}

function bibleVersionParen(bible_id) {
    return ' (' + mlConstants.verseVersions[bible_id] + ')';
}

function appDisplayHints(event, showHint) {
    var verse = app.verse,
        hints = app.hints;
    if (showHint && hints <= 1) {
        hints = showHint;
    } else if (showHint) {
        hints--;
    }
    event.stopPropagation();
    app.hints = jsDisplayHints(verse, hints);

}

function appDisplayHintsBack(event) {
    var verse = app.verse,
        hints = app.hints - 2;
    event.stopPropagation();
    app.hints = jsDisplayHints(verse, hints);

}

// Prepare the text for review by adding classes and anchors
function prepareReviewText(inText, classString, display) {
    var re = /([\x00-\x7F]|[\xC0-\xDF][\x80-\xBF]|[\xE0-\xEF][\x80-\xBF]{2}|[\xF0-\xF7][\x80-\xBF]{3})|./g,
        outText,
        changedText,
        classInsertString;


    outText = "<span>" + inText + "</span>";
    if (display === 'screenCapture') {
        return outText;
    }
    outText = outText.replace(re, "$1");
    changedText = outText.replace(":", ":</span><span>");
    outText = changedText;
    changedText = outText.replace(/\,/g, ",</span><span>");
    outText = changedText;
    if (display === 'words') {
        changedText = outText.replace(/ /g, " </span><span>");
    }
    outText = changedText;
    changedText = outText.replace(/\;/g, ";</span><span>");
    outText = changedText;
    changedText = outText.replace(/\?/g, "?</span><span>");
    outText = changedText;
    changedText = outText.replace(/\!/g, "!</span><span>");
    outText = changedText;
    changedText = outText.replace(/\.\ /g, ". </span><span>");
    outText = changedText;
    changedText = outText.replace(/\"\ /g, "\" </span><span>");
    outText = changedText;
    changedText = outText.replace(/\-\-/g, "--</span><span>");
    outText = changedText;
    classInsertString = "<span " + "class='" + classString + "'>";
    changedText = outText.replace(/<span>/gi, classInsertString);
    outText = changedText;

    if (display === 'review') {
        changedText = outText.replace(/<\/span>/g, "%");
        outText = changedText;
        changedText = outText.replace(/<span class=\'\'\>/g, "");
        outText = changedText;
    }
    return outText;
}

function resetCardDisplay() {
    $('#stopSpeaking').hide();
    $('#singleHint').removeClass('ml-hidden');
    $('.elHideArrows').removeClass('ml-show');
    $('.elHideArrows').addClass('ml-hidden');
    $('#multiHint').hide();
    $(".elImage1").addClass('ml-show');
    $(".elImage1").removeClass('ml-hidden');
    $(".elImage2").removeClass('ml-show');
    $(".elImage2").addClass('ml-hidden');
    $('.elManSays').html('');
    $('#personalNote').html("");
    app.hints = 1;
    app.hintsIncrement = 1;

}

function hasSecondImageTest(verse) {
    var hasSecondImage = (verse.secondImage && (verse.secondImage !== '0' && verse.secondImage !== 0));
    if (hasSecondImage && parseInt (verse.secondImage)  > mlConstants.userVersesStartingIndex) {
        let image = app.userImages[parseInt(verse.secondImage)];
        if (!image) {
            verse.secondImage = 0;
            hasSecondImage = false;
        }
    }
    return hasSecondImage;
}

function jsDisplayHints(verse, hints) {
    var prompt;
    var verseArray;
    var nonVerseHints = 4;
    var length = 100;
    var classString = "";
    var verseString = '';
    var hasSecondImage = hasSecondImageTest(verse);
     if (!hasSecondImage ) {
        nonVerseHints = 3;
    }
//    $('#singleHint').addClass('ml-hidden');
    $('.elHideArrows').addClass('ml-show');
    $('.elHideArrows').removeClass('ml-hidden');
    if (hints < 0) {
        hints = 0;
    }

    if (hints === 0) {

        $(".elImage1").addClass('ml-show');
        $(".elImage1").removeClass('ml-hidden');
        $(".elImage2").removeClass('ml-show');
        $(".elImage2").addClass('ml-hidden');
    }
    if (hints === 1) {
        if (hasSecondImage) {
            $(".elImage1").addClass('ml-hidden');
            $(".elImage1").removeClass('ml-show');
            $(".elImage2").removeClass('ml-hidden');
            $(".elImage2").addClass('ml-show');

        } else {
            hints = hints + 1;
        }
    }

    if (hints < 2) {
        $('.elManSays').html('');
    }

    if (hints === 2) {
        if (verse) {
            if (parseInt(verse.ID) > 1000000) {
                $('#manSays').addClass('custom-card-reference-text');
            } else {
                $('#manSays').removeClass('custom-card-reference-text');
            }
            prompt = generateReference(verse);
            $('.elManSays').html(prompt);
        }
    }

    if (hints === 3) {
        $('#manSays').removeClass('custom-card-reference-text');
        if (app.verse) {
            prompt = verse.scripture.split(' ').slice(0, 3).toString().replace(/,/ig, " ");
            $('.elManSays').html(prompt);
        }
    }

    if (hints >= nonVerseHints) {
        $('#manSays').removeClass('custom-card-reference-text');
        if (verse) {
            verseString = prepareReviewText(_.trim(verse.scripture), classString, "review");
            verseArray = verseString.split('%');
            length = verseArray.length;
            prompt = verseArray.slice(hints - nonVerseHints, hints - nonVerseHints + 1).toString().replace(/,/ig, " ");
            if (prompt === '') {
                if (parseInt(verse.ID) > mlConstants.userVersesStartingIndex) {
                    $('#manSays').addClass('custom-card-reference-text');
                } else {
                    $('#manSays').removeClass('custom-card-reference-text');
                }
                prompt = generateReference(verse);
            }
            $('.elManSays').html(prompt);
        }
    }

    if (hints >= length + nonVerseHints) {
        hints = 1;
        $('.elManSays').html('');
        $(".elImage1").removeClass('ml-hidden');
        $(".elImage2").addClass('ml-hidden');
        $(".elImage2").removeClass('ml-show');
        $(".elImage1").addClass('ml-show');
    } else {
        hints++;
    }

    return hints;
}

function jsDisplayPreviewHints(event) {
    var verse = app.editVerse,
        hints = app.hints;
    event.stopPropagation();
    app.hints = jsDisplayHints(verse, hints);

}

function registerMySharedHandleBars() {


    Handlebars.registerHelper('parseHTML', function () {

        $('.gift-display-line').innerHTML(this.content);

    });


    Handlebars.registerHelper('addRemoveFont', function () {

        return app.userSession.fontSize;
    });


    Handlebars.registerHelper('addToWaiting', function () {
        return 'addToWaiting (' + this.id + ',' + this.bible_id + ');';
    });


    Handlebars.registerHelper('licenseExpirationDate', function () {
        var expires, dateString;
        expires = new Date(app.license.expiration);
        dateString = expires.toDateString();
        return dateString;
    });


    Handlebars.registerHelper('subscribedUser', function () {
        return (app.license.email);
    });


    Handlebars.registerHelper('bible', function () {
        return mlConstants.versions[this.bible_id];
    });


    Handlebars.registerHelper('bibleParen', function () {
        return bibleVersionParen(this.bible_id);
    });


    Handlebars.registerHelper('srcImage', function () {
        var urisrc = '<img src="' + app.shareVerse.base64Image + '" alt="Red dot" />';

        return urisrc;
    });


    Handlebars.registerHelper('myfb', function () {
        //https://www.facebook.com/sharer/sharer.php?u=www.memlok.com%2Fnone&picture=&title=John+3%3A16&caption=&quote=&description=For+God+so+loved+the+world
        //	var fb = 'https://www.facebook.com/sharer.php?s=100&p[title]=' + encodeURIComponent('this is a title') + '&p[summary]=' + encodeURIComponent('description here') + '&p[url]=' + encodeURIComponent('http://www.nufc.com') + '&p[images][0]=' + encodeURIComponent('http://www.somedomain.com/image.jpg');

        var fb = 'https://www.facebook.com/sharer/sharer.php?u=www.memlok.com%2Fnone&picture=&title=' + encodeURIComponent(generateReference(app.shareVerse)) + '&caption=&quote=&description=' + encodeURIComponent(app.shareVerse.scripture);
        return fb;
    });

    Handlebars.registerHelper('reference', function () {
        return generateReference(this);
    });

    Handlebars.registerHelper('reviewVerseId', function () {
        return this.id + 'verse';
    });

    Handlebars.registerHelper('reviewVersePara', function () {
        return this.id + 'para';
    });

    Handlebars.registerHelper('verseIdRow', function () {
        return this.id + 'verserow';
    });

    Handlebars.registerHelper('targetPage', function () {
        var appTarget = "_blank";
        if (app.os === 'mac os x') {
            appTarget = "_system";
        }
        return appTarget;
    });

    Handlebars.registerHelper('cardVerse', function () {
        var verseText = this.scripture,
            re = /([\x00-\x7F]|[\xC0-\xDF][\x80-\xBF]|[\xE0-\xEF][\x80-\xBF]{2}|[\xF0-\xF7][\x80-\xBF]{3})|./g;

        return verseText.replace(re, "$1").replace(/(\r\n|\n|\r)/gm, "</br>");
    });

    Handlebars.registerHelper('imageSrc', function () {
        app.hints = 1;
        app.hintsIncrement = 1;
        if (this.picture_id === 0) {
            app.imageSrc = imageSource(1000);
        } else if (this.picture_id) {
            app.imageSrc = imageSourceReview(this.picture_id, this.id);
        } else {
            app.imageSrc = imageSource(1000);
        }
        return app.imageSrc;
    });


    Handlebars.registerHelper('verseId', function () {
        return this.id;
    });

    Handlebars.registerHelper('imageSrc2', function () {
        if (this.secondImage) {
            app.imageSrc1 = imageSource(this.secondImage);
        } else if (this.picture_id === 0) {
            app.imageSrc1 = imageSource(1000);
        } else if (this.picture_id) {
            app.imageSrc1 = imageSourceReview2(this.picture_id, this.id);
        } else {
            app.imageSrc1 = imageSource(1000);
        }
        return app.imageSrc1;
    });

    Handlebars.registerHelper('imageSrc2', function () {
        if (this.secondImage && this.secondImage !== "0") {
            app.imageSrc1 = imageSource(this.secondImage);
        } else if (this.picture_id === 0 || this.picture_id === "0") {
            app.imageSrc1 = imageSourceReview2(this.picture_id, this.id);
        } else if (this.picture_id) {
            app.imageSrc1 = imageSourceReview2(this.picture_id, this.id);
        } else {
            app.imageSrc1 = imageSourceReview2(this.picture_id, this.id);
        }
        return app.imageSrc1;
    });

    Handlebars.registerHelper('imageScreen', function () {
        if (this.secondImage && this.secondImage !== "0") {
            app.imageSrc1 = imageSource(this.secondImage);
        } else if (this.picture_id === 0 || this.picture_id === "0") {
            app.imageSrc1 = imageSourceReview2(this.picture_id, this.id);
        } else if (this.picture_id) {
            app.imageSrc1 = imageSourceReview2(this.picture_id, this.id);
        } else {
            app.imageSrc1 = imageSourceReview2(this.picture_id, this.id);
        }
        return app.imageSrc1;
    });


    Handlebars.registerHelper('reviewImageSrc', function () {
        if (this.picture_id === 0) {
            return imageSource(1000);
        } else if (this.picture_id) {
            return imageSource(this.picture_id, this.id, true);
        } else {
            return imageSource(1000);
        }
    });

    Handlebars.registerHelper('reviewImageSrc2', function () {
        if (this.secondImage === undefined || this.multImage === 0) {
            return imageSource(1000);
        } else if (this.secondImage) {
            return imageSource(this.secondImage, this.id, true);
        } else {
            return imageSource(1000);
        }
    });
    Handlebars.registerHelper('reviewImageSrca', function () {
        if (this.picture_id === 0) {
            return imageSourcea(1000);
        } else if (this.picture_id) {
            return imageSourcea(this.picture_id, this.id, true);
        } else {
            return imageSourcea(1000);
        }
    });

    Handlebars.registerHelper('reviewImageSrc2a', function () {
        if (this.secondImage === undefined || this.multImage === 0) {
            return imageSourcea(1000);
        } else if (this.secondImage) {
            return imageSourcea(this.secondImage, this.id, true);
        } else {
            return imageSourcea(1000);
        }
    });


    Handlebars.registerHelper('firstImageSrc', function () {
        app.hints = 1;
        app.hintsIncrement = 1;
        if (app.editVerse.picture_id === 0) {
            app.imageSrc = imageSource(1000);
        } else if (app.editVerse.picture_id) {
            app.imageSrc = imageSourceReview(app.editVerse.picture_id, app.editVerse.id);
        } else {
            app.imageSrc = imageSource(1000);
        }
        return app.imageSrc;
    });


    Handlebars.registerHelper('secondImageSrc', function () {
        if (app.editVerse.secondImage === undefined || app.editVerse.secondImage === 0) {
            return imageSource(1000);
        } else {
            return imageSource(app.editVerse.secondImage);
        }
    });

    Handlebars.registerHelper('reviewPrompt', function () {
        if (this.scripture) {
            return this.scripture.split(' ').slice(0, 3).toString().replace(/,/ig, " ");
        }
        return "";

    });


    Handlebars.registerHelper('version', function () {
        return mlConstants.verseVersions[this.bible_id];
    });

    Handlebars.registerHelper('memlokVerseReference', function () {
        return generateReference(this);
    });

    Handlebars.registerHelper('formatGameDate', function () {
        return moment(this.reviewDate).format('MM/DD/YY');
    });

    Handlebars.registerHelper('formatGameTime', function () {
        return this.duration.toFixed(2) + ' secs';
    });

    Handlebars.registerHelper('topicsMenuTitle', function () {
        return property.topicsMenuTitle;
    });


    Handlebars.registerHelper('studentNotRegistered', function () {
        return property.studentNotRegistered;
    });

    Handlebars.registerHelper('finishedDailyReview', function () {
        var displayString = HTMLreview.HTMLfinishedReview;
        if (this.day > 2 && this.day < 5) {
            displayString = displayString.replace(/%days%/g, this.days);
            displayString = displayString.replace(/%day%/g, this.day);
        } else {
            displayString = HTMLreview.HTMLfinishedYourReview;
        }
        return displayString;
    });


    Handlebars.registerHelper('usersMenuTitle', function () {
        return property.usersMenuTitle;
    });

    Handlebars.registerHelper('formatGameReference', function () {
        var verse = getVerseById(this.verseId);
        var reference = generateReference(verse);
        reference += ' (' + getTranslationDisplayName(verse) + ') [' + this.verseId + ']';
        return reference;
    });


    Handlebars.registerHelper('formatGameName', function () {
        return property[this.gameName];
    });

    Handlebars.registerHelper('formatDuration', function () {
        return ' - ' + this.duration + ' ' + property.timeUnitSecs + ' ' + property.on + ' ' + moment(this.reviewDate).format('l');
    });

    Handlebars.registerHelper('formatLastUsed', function () {
        var lastUsed = "";
        if (this.registered === false) {
            lastUsed = "";
        } else {
            lastUsed = property.lastUsed + moment(this.syncToken).format('l');
        }
        return lastUsed;
    });

    Handlebars.registerHelper('formatCreated', function () {
        var createdString = "";
        if (this.registered === false) {
            createdString = property.studentNotRegistered;
        } else {
            createdString = property.accountCreated + moment(this.created).format('l');
        }
        return createdString;
    });

    Handlebars.registerHelper('showVerseId', function () {
        var verseString = '';
        if (parseInt(this.ID) > 99999) {
            verseString = ' [' + property.userVerse + ' ' + this.ID + ']';
        }
        return verseString;
    });

}

function getVerseById(id) {
    setupUpSearchArray();
    return allVerses [sortedVerses[parseInt(id)]];
}

function generateReferenceById(id) {
    return generateReference(getVerseById(parseInt(id)));
}

function setHomeHeading() {
    var name = app.userPreferences.userId || "";
    $('#welcometext').html(HTMLProperties.HTMLWelcomeBack);
    $('#welcometextName').html(name);
}

function updateAppCSS() {
    $('.topicFont').css('font-size', '1.3rem');
    $('html').css('font-size', app.fontSize);
    setFontSizeInHTML();
}

function isFreeApp() {
    app.license = app.license || app.userPreferences.license || null;
    if (!app.license) {
        app.free = true;
    } else {
        app.free = false;
    }
    if (app.free === true || app.free === 'true') {
        //	app.allowWaiting = false;
        return true;
    }
    app.allowWaiting = true;
    return false;
}

function offLineDialog() {
//todo: determine when to remove

    if (app.online === true) {  //called the first time when going offline
        offlineAlert(property.editVerseOffline);
    }
    app.online = false;

}

function offlineMessage() {


    offlineAlert(property.offlineStartup);

    app.online = false;

}

function slowNetworkCommunication(login) {

    if (app.online === true) {
        if (login) {
            memLokErrAlert(property.slowNetworkCommuncationLogin);
        } else {
            memLokErrAlert(property.slowNetworkCommuncation);
        }
    }
    app.online = false;

    prepareMainPage();
}

function setDisplayAddNewVerse() {
    if (app.userPreferences.allReviewDays && app.userPreferences.allReviewDays.length > app.userPreferences.reviewLength) {
        $('.addNewVerse').show();
    }
    mlShowPage('userVerses');
}

function offlineAlert(message) {
    BootstrapDialog.show({
        title: property.alert,
        message: message,
        buttons: [{
            label: 'Close',
            action: function (dialogItself) {
                dialogItself.close();
            },
            cssClass: 'ui-btn-dialog-small btn-outline-memlok'
        }], type: BootstrapDialog.TYPE_WARNING, // <-- Default value is BootstrapDialog.TYPE_PRIMARY
        closable: false, // <-- Default value is false
        draggable: true, // <-- Default value is false
    });

}

function getInt(value) {
    if (_.isNumber(value)) {
        return value;
    }
    return parseInt(value);
}

function getString(value) {
    if (_.isString(value)) {
        return value;
    }
    return value.toString();
}


function setConnectionValue(setValue) {
    if (setValue === true) {
        $('#offlineConfig').val('ONLINE');
    } else {
        $('#offlineConfig').val('OFFLINE');

    }
}

function setEditPrefRadio(setValue) {
    if (setValue === true) {
        $("#ml-edit-pref-1").prop("checked", true).checkboxradio("refresh");
        $("#ml-edit-pref-2").prop("checked", false).checkboxradio("refresh");
    } else {
        $("#ml-edit-pref-1").prop("checked", false).checkboxradio("refresh");
        $("#ml-edit-pref-2").prop("checked", true).checkboxradio("refresh");
    }
}

function displayHelp(textTag) {

}

function setOnlineDisplay(state) {
    app.online = state || false;
    try {
        setConnectionValue(state);
    } catch (e) {
    }
}

function checkOnlineStatus() {
    if (app.online === false) {
        return false;
    }
    if (app.editOffline && app.editOffline === true) {
        return false;
    }
    return true;
}


function licensed() {
    app.licensed = false;
    if (app.license && app.license !== null) {
        app.licensed = true;
    }
    if (!app.license) {
        app.license = false;
    }
    return app.licensed;
}

function freeVersion() {
    $('#upgrade').hide();
    $('#upgradeTrial').hide();
    $('#upgradeBasic').show();
    $('.jsElLicensed').hide();
    if (!app.license || app.license === null) {
        $('#upgradeBasic').show();
        $('.jsElLicensed').hide();
        $('.jsElGames').hide();
        return true;
    } else if (app.license.expired === true) {
        if (app.license.sku === 'evaluation') {
            $('#upgrade').show();
        } else {
            $('#upgrade').show();
        }
    } else {
        $('.jsElLicensed').show();
        $('.jsElGames').show();
    }
    $('.jsElGames').show();
    return false;
}

function addRemoveEvaluation() {
    if ((app.license && app.license.sku === 'evaluation')) {
        $('#upgrade').show();
        $('.jsElEvaluation').hide();
        return true;
    }

    return false;
}

function displayAddRemove() {
    if (app.license && app.license.owner === app.license.email && (app.license.sku != 'evaluation' && app.license.sku != '15120106')) {
        $('.jsElLicenseOwner').show();
    } else {
        $('.jsElLicenseOwner').hide();
    }

}


function hideLicensedMaterial(state) {
    if (state === true || state === 'true') {
        $('.jsElLicensed').hide();
        $('.jsFree').show();
        $('.jsRemoveItem').show();
    } else {
        $('.jsElLicensed').show();
        $('.jsFree').hide();
    }
    prepareMainPage();
}

function setupSettingsMenu() {
    if (app.license && app.license.liccount && parseInt(app.license.liccount) > 1 &&
        app.license.owner === app.license.email) {
        $('.jsElMultiUser').show();
        return true;
    } else {
        $('.jsElMultiUser').hide();
        return false;
    }
}

function shareWithFriends() {
    if (app.license && app.license.sku !== '') {
        $('.jsElShareWithFriends').show();
    }
}

function setAddUserItems() {
    var isBasic = freeVersion();
    var isExpired = false;
    if (app.license && app.license !== null) {
        isExpired = mlTruthy(app.license.expired);
    }
    $('#aeuNotLicensed').html('Feature available with paid version.');
    if (isBasic === false) {
        $('#aeuNoLicenses').hide();
        if (app.licenseUserList && parseInt(app.license.liccount) > 1 &&
            app.licenseUserList.length + 1 < parseInt(app.license.liccount) && app.license.owner === app.license.email) {
            $('#usersFirstName').prop("disabled", false);
            $('#addUserToLicense').prop("disabled", false);
            $('#aeuNotLicensed').hide();

        } else {
            $('#usersFirstName').prop("disabled", true);
            $('#addUserToLicense').prop("disabled", true);
            $('#aeuNotLicensed').html('Your have no more licenses to share.');
            if (app.license.owner !== app.license.email) {
                $('#aeuNotLicensed').html('Feature available with paid version.');
            }
            if (app.license.sku === 'evaluation') {
                $('#aeuNotLicensed').html('Feature available with paid version.');
            }
            $('.jsElLicenseCount').hide();
            $('#aeuNotLicensed').show();
            //$('.jsElLicenseCount').hide();
        }
    } else {
        $('#aeuNotLicensed').html('Feature available with paid version.');
        $('#aeuNoLicenses').hide();
        $('#aeuNotLicensed').show();
        $('.jsElLicenseCount').hide();
    }
    if (isExpired === true) {
        $('#aeuNotLicensed').html('Feature available with paid version.');
        $('.jsElLicenseCount').hide();
    }
}

function setCreateUser() {
    if (app.license && app.license.owner === app.license.email && app.licenseUserList.length < (parseInt(app.license.liccount - 1))) {
        $('.jsElCreateUser').show();
    } else {
        $('.jsElCreateUser').hide();
    }
}


function handleLicenseDisplay() {
    $('.jsElLicensed').hide();
    if (isFreeApp()) {
        hideLicensedMaterial(true);
        return false;
    } else {
        $('.jsElLicensed').show();
        return true;
    }
}


function setFullApp(state) {
    app.free = !state;
    app.licensed = state;
    if (state === true) {
        $('#upgrade').hide();
        $('#upgradeTrial').hide();
        $('#upgradeBasic').hide();
        $('.jsElLicensed').show();
        $('.jsElGames').show();
    }
    prepareDisplayFeatures();
}


function localizeHTML(properties) {
    _.forEach(Object.entries(properties || {}),function (languagePair) {
        $('.' + languagePair[0]).prepend(languagePair[1]);
    });
}


function localizeHTMLReplace(properties) {
    _.forEach(Object.entries(properties || {}),function (languagePair) {
        $('.' + languagePair[0]).html(languagePair[1]);
    });
}

//uncomment for testing
//exports.getTodayVerses = getTodayVerses;

function mlChangeValuesToNumber(list) {
    _.forEach(list, function (item, index) {
        list[index] = parseInt(item);
    });
}

function getAllVersions(allVersions) {
    bibleTranslations.forEach(function (version) {
        allVersions[version.bible_id] = version.name;
    });
}

function setPosition(divName, style) {
    style = style || 'content-position';
    $(divName).addClass(style);
}

function allMyReviewVerses() {
    var bucket = app.userPreferences.verseBucket || setupNewVerseBucket(app.userPreferences);
    var tempBucket = [];
    tempBucket = tempBucket.concat(bucket.daily, bucket.frequent, bucket.occasional, bucket.seldom);

    return (tempBucket);
}

function addNLTexplainations() {
    memlokServer.getNLTexplainations(function (explainations) {
        _.forEach(explainations, function (explaination) {
            let key = explaination.id.toString();
            let value = explaination.explaination;
            picture_explain[key] = value;
        })
    })
}

function createDictKey(id, picture_id) {
    let dict_key = '';
    let sliceValue = -4;
    if (id.toString().length < 5) {
        dict_key = ('0000' + id.toString()).slice(sliceValue) + ('0000' + picture_id.toString()).slice(sliceValue);
    } else {
        dict_key = id.toString() + picture_id.toString();
    }
    return dict_key;

}

function showPictureAssist(id, picture_id) {

    let dict_key = createDictKey(id, picture_id);
    let explaination = '';
    if (dict_key) {
        explaination = picture_explain[dict_key];
    }
    if (!explaination || explaination === '') {
        explaination = getVerseById(id).hint;
    }
    $('#' + dict_key + 'exp').html(explaination);

}
function showPictureAssistPreview(id, picture_id) {

    let dict_key = createDictKey(id, picture_id);
    let explaination = '';
    if (dict_key) {
        explaination = picture_explain[dict_key];
    }
    if (!explaination || explaination === '') {
        explaination = getVerseById(id).hint;
    }
    $('#' + dict_key + 'exp').html(explaination);

}

function getPictureAssist(id, picture_id) {

    let explaination = '';
    let verse = getVerseById(id);
    var dict_key = getPictureHint(id, picture_id);
    explaination = (verse.hint || picture_explain[dict_key]);
    return explaination;
}

function getPictureHint(id, picture_id) {
    var sliceValue = -4;
    var dict_key = ('0000' + id.toString()).slice(sliceValue) + ('0000' + picture_id.toString()).slice(sliceValue);
    return dict_key;
}

function showPictureAssistReview(id, picture_id, suffix) {
    $('.'+ id + 'exp'+ suffix).hide();
    let verse = getVerseById(id);
    if (suffix === '1a') {
        verse.hint = app.editVerse.hint;
    }
    var dict_key = getPictureHint(id, picture_id);
    let explaination = (verse.hint || picture_explain[dict_key] || "");
    $('#'+ id + 'assistShow' + suffix).html(explaination);
    $('.'+ id + 'verseAssist' + suffix).removeClass('d-none');
    $('.'+ id + 'verseAssist'+ suffix).show();
}



function getPictureAssistReview(id, picture_id) {
    $('#verseAssistIcon').hide();
    $('#verseAssist').show();
    let verse = getVerseById(id);
    var sliceValue = -4;
    var dict_key = ('0000' + id.toString()).slice(sliceValue) + ('0000' + picture_id.toString()).slice(sliceValue);
    return verse.hint || picture_explain[dict_key];
}

function hidePictureAssistReview(id, suffix) {
    $('.'+id+'exp'+ suffix).show();
    $('.'+id+'verseAssist'+ suffix).hide();

}
function hidePictureAssistPreview(id, suffix) {
    $('.'+id+'exp' + suffix).show();
    $('.'+id+'verseAssist' + suffix).hide();

}

function stopSpeaking() {
    TTS
        .speak({text: "", cancel: true}).then(function () {
        $('#startSpeaking').show();
        $('#stopSpeaking').hide();
        app.verseText = '';
    }, function (reason) {
        alert(reason);
    });

}

function getRateArray() {
    if (app.os === 'ios') {
        return {'slow': 0.4, 'normal': 0.5, 'fast': 0.6, 'veryfast': 0.7};
    } else {
        return {'slow': 0.5, 'normal': 1.5, 'fast': 2, 'veryfast': 3};
    }
}

function speakWord(word) {
    try {
        if (app.soundOn) {
            let speakRate = getRateArray();
            let speakRateText = getPref('speakRate');
            if (!speakRateText) {
                speakRateText = 'normal';
                setPref(speakRate, speakRateText);
            }
            var rate = speakRate[speakRateText];
            TTS
                .speak({
                    text: word,
                    locale: 'en-US',
                    rate: rate
                }).then(function () {
            }, function (reason) {
                alert(reason);
            });
        }
    } catch (err) {
        alert('no text to speech.')
    }

}

function speakVerse(id) {
    var reference = generateReferenceById(id);
    reference = reference.replace(':', '\n');
    var verse = getVerseById(id);

    $('#startSpeaking').hide();
    $('#stopSpeaking').show();
    let speakRate = getRateArray()
    var speakRateText = getPref('speakRate');
    if (!speakRateText) {
        speakRateText = 'normal';
        setPref(speakRate, speakRateText);
    }
    var rate = speakRate[speakRateText];
    reference = reference.replace('-', ' through ');
    reference = reference + ' .\n \n \n \n \n \n \n \n \n';
    verseText = verse.scripture;
    if (verseText !== app.verseText) {
        app.verseText = _.clone(verseText);
        TTS
            .speak({
                text: reference + " " + verseText + " " + reference,
                locale: 'en-US',
                rate: rate
            }).then(function () {
            app.verseText = '';
            $('#startSpeaking').show();
            $('#stopSpeaking').hide();

        }, function (reason) {
            alert(reason);
        });
    }
}

function positionInList(inList, element) {
    var list = inList || [];
    var intElement = parseInt(element);
    var pos = list.indexOf(intElement);
    if (pos < 0) {
        pos = list.indexOf(intElement.toString());
    }
    return pos;
}
